import { useCallback, useEffect, useRef, useState } from 'react';
import type { KaraokeLiveScoreResult } from './karaokeScoring';

export type WebRtcDuetConnectionState =
  | 'idle'
  | 'connecting'
  | 'waiting-peer'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface DuetTrackSyncPayload {
  type: 'track-sync';
  playlistId?: string;
  songTitle?: string;
  isPlaying?: boolean;
  stageSeconds?: number;
  liveScore?: KaraokeLiveScoreResult;
}

export interface UseWebRtcDuetOptions {
  enabled: boolean;
  roomId: string | null;
  peerId: string;
  displayName: string;
  role: 'host' | 'guest';
  partnerId?: string;
  speakerEnabled: boolean;
  speakerVolume: number;
  getLocalStream: () => Promise<MediaStream | null>;
  onRemoteTrackSync?: (payload: DuetTrackSyncPayload) => void;
}

export interface WebRtcDuetState {
  connectionState: WebRtcDuetConnectionState;
  peerConnected: boolean;
  peerName: string | null;
  remoteAudioLevel: number;
  isRemoteMuted: boolean;
  error: string | null;
  needsAudioUnlock: boolean;
  toggleRemoteMute: () => void;
  unlockRemoteAudio: () => Promise<void>;
  sendTrackSync: (payload: Omit<DuetTrackSyncPayload, 'type'>) => void;
  reconnectDuet: () => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

function computeRemoteRms(analyser: AnalyserNode, buffer: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(buffer);
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = (buffer[i] - 128) / 128;
    sum += v * v;
  }
  return Math.min(100, Math.round(Math.sqrt(sum / buffer.length) * 260));
}

export function useWebRtcDuet(options: UseWebRtcDuetOptions): WebRtcDuetState {
  const {
    enabled,
    roomId,
    peerId,
    displayName,
    role,
    partnerId,
    speakerEnabled,
    speakerVolume,
    getLocalStream,
    onRemoteTrackSync,
  } = options;

  const [connectionState, setConnectionState] = useState<WebRtcDuetConnectionState>('idle');
  const [peerConnected, setPeerConnected] = useState(false);
  const [peerName, setPeerName] = useState<string | null>(null);
  const [remoteAudioLevel, setRemoteAudioLevel] = useState(0);
  const [isRemoteMuted, setIsRemoteMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioCtxRef = useRef<AudioContext | null>(null);
  const remoteAnalyserRef = useRef<AnalyserNode | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const remotePeerIdRef = useRef<string | null>(null);

  const speakerEnabledRef = useRef(speakerEnabled);
  const speakerVolumeRef = useRef(speakerVolume);
  const isRemoteMutedRef = useRef(isRemoteMuted);
  const getLocalStreamRef = useRef(getLocalStream);
  const onRemoteTrackSyncRef = useRef(onRemoteTrackSync);

  speakerEnabledRef.current = speakerEnabled;
  speakerVolumeRef.current = speakerVolume;
  isRemoteMutedRef.current = isRemoteMuted;
  getLocalStreamRef.current = getLocalStream;
  onRemoteTrackSyncRef.current = onRemoteTrackSync;

  const syncRemoteAudioVolume = useCallback(() => {
    if (!remoteAudioRef.current) return;
    const muted = isRemoteMutedRef.current || !speakerEnabledRef.current;
    remoteAudioRef.current.muted = muted;
    remoteAudioRef.current.volume = muted
      ? 0
      : Math.max(0, Math.min(1, speakerVolumeRef.current / 100));
  }, []);

  useEffect(() => {
    syncRemoteAudioVolume();
  }, [speakerEnabled, speakerVolume, isRemoteMuted, syncRemoteAudioVolume]);

  // Remote partner VU meter loop
  useEffect(() => {
    let buffer: Uint8Array<ArrayBuffer> | null = null;
    const tick = () => {
      if (remoteAnalyserRef.current && peerConnected && !isRemoteMutedRef.current) {
        if (!buffer || buffer.length !== remoteAnalyserRef.current.frequencyBinCount) {
          buffer = new Uint8Array(new ArrayBuffer(remoteAnalyserRef.current.frequencyBinCount));
        }
        setRemoteAudioLevel(computeRemoteRms(remoteAnalyserRef.current, buffer));
      } else {
        setRemoteAudioLevel(0);
      }
      meterRafRef.current = window.requestAnimationFrame(tick);
    };
    meterRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (meterRafRef.current !== null) {
        window.cancelAnimationFrame(meterRafRef.current);
      }
    };
  }, [peerConnected]);

  const teardownPeerConnection = useCallback(() => {
    pendingIceRef.current = [];
    if (dataChannelRef.current) {
      try {
        dataChannelRef.current.close();
      } catch {
        // Ignore close error
      }
      dataChannelRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.ontrack = null;
        pcRef.current.onicecandidate = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.ondatachannel = null;
        pcRef.current.close();
      } catch {
        // Ignore close error
      }
      pcRef.current = null;
    }
    if (remoteAudioRef.current) {
      try {
        remoteAudioRef.current.pause();
        remoteAudioRef.current.srcObject = null;
      } catch {
        // Ignore cleanup error
      }
      remoteAudioRef.current = null;
    }
    remoteStreamRef.current = null;
    remoteAnalyserRef.current = null;
    if (remoteAudioCtxRef.current && remoteAudioCtxRef.current.state !== 'closed') {
      void remoteAudioCtxRef.current.close().catch(() => undefined);
    }
    remoteAudioCtxRef.current = null;
    setPeerConnected(false);
    setRemoteAudioLevel(0);
    setNeedsAudioUnlock(false);
  }, []);

  useEffect(() => {
    if (!enabled || !roomId || !peerId) {
      teardownPeerConnection();
      setConnectionState('idle');
      setPeerName(null);
      setError(null);
      return;
    }

    let disposed = false;
    setError(null);
    setConnectionState('connecting');

    const attachDataChannel = (channel: RTCDataChannel) => {
      dataChannelRef.current = channel;
      channel.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as DuetTrackSyncPayload;
          if (parsed && parsed.type === 'track-sync') {
            onRemoteTrackSyncRef.current?.(parsed);
          }
        } catch {
          // Ignore malformed data channel packet
        }
      };
    };

    const attachRemoteStream = async (stream: MediaStream) => {
      remoteStreamRef.current = stream;
      const audioEl = remoteAudioRef.current || new Audio();
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', 'true');
      audioEl.srcObject = stream;
      remoteAudioRef.current = audioEl;
      syncRemoteAudioVolume();

      try {
        await audioEl.play();
        if (!disposed) setNeedsAudioUnlock(false);
      } catch {
        if (!disposed) setNeedsAudioUnlock(true);
      }

      // Tap remote stream into an AnalyserNode for live remote singer VU meter
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          if (remoteAudioCtxRef.current && remoteAudioCtxRef.current.state !== 'closed') {
            await remoteAudioCtxRef.current.close().catch(() => undefined);
          }
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.65;
          source.connect(analyser);
          remoteAudioCtxRef.current = ctx;
          remoteAnalyserRef.current = analyser;
        }
      } catch {
        // Non-fatal analyser failure; playback via <audio> still works
      }
    };

    const sendSignal = (payload: Record<string, unknown>) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(payload));
      }
    };

    const createPeerConnection = async (targetPeerId: string): Promise<RTCPeerConnection> => {
      teardownPeerConnection();
      remotePeerIdRef.current = targetPeerId;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      // Capture full-duplex local mic track so both singers sing without pauses
      try {
        const localStream = await getLocalStreamRef.current();
        if (localStream) {
          localStream.getAudioTracks().forEach((track) => {
            pc.addTrack(track, localStream);
          });
        }
      } catch {
        if (!disposed) {
          setError('Aktifkan mikrofon agar partner duet bisa mendengar suaramu.');
        }
      }

      // Ensure an audio transceiver exists even if mic permission is deferred
      if (pc.getTransceivers().length === 0) {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            type: 'ice-candidate',
            targetPeerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (event) => {
        const stream = event.streams[0] || new MediaStream([event.track]);
        void attachRemoteStream(stream);
        if (!disposed) {
          setPeerConnected(true);
          setConnectionState('connected');
        }
      };

      pc.ondatachannel = (event) => {
        attachDataChannel(event.channel);
      };

      pc.onconnectionstatechange = () => {
        if (disposed) return;
        const state = pc.connectionState;
        if (state === 'connected') {
          setPeerConnected(true);
          setConnectionState('connected');
          setError(null);
        } else if (state === 'connecting') {
          setConnectionState('connecting');
        } else if (state === 'disconnected') {
          setPeerConnected(false);
          setConnectionState('reconnecting');
        } else if (state === 'failed') {
          setPeerConnected(false);
          setConnectionState('error');
          setError('Koneksi WebRTC P2P terputus. Tekan Hubungkan Ulang.');
        } else if (state === 'closed') {
          setPeerConnected(false);
        }
      };

      if (role === 'host') {
        const dc = pc.createDataChannel('duet-sync');
        attachDataChannel(dc);
      }

      return pc;
    };

    const flushPendingIce = async (pc: RTCPeerConnection) => {
      const queued = [...pendingIceRef.current];
      pendingIceRef.current = [];
      for (const candidateInit of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidateInit));
        } catch {
          // Ignore stale ICE candidate
        }
      }
    };

    const initiateOfferTo = async (targetPeerId: string) => {
      try {
        const pc = await createPeerConnection(targetPeerId);
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(offer);
        sendSignal({
          type: 'offer',
          targetPeerId,
          sdp: pc.localDescription,
        });
        if (!disposed) {
          setConnectionState('connecting');
        }
      } catch {
        if (!disposed) {
          setError('Gagal memulai sesi suara P2P duet.');
          setConnectionState('error');
        }
      }
    };

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/karaoke-duet?roomId=${encodeURIComponent(
      roomId
    )}&peerId=${encodeURIComponent(peerId)}&displayName=${encodeURIComponent(
      displayName
    )}&role=${encodeURIComponent(role)}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (disposed) return;
      setConnectionState('waiting-peer');
      if (role === 'guest') {
        sendSignal({
          type: 'peer-ready',
          targetPeerId: partnerId,
        });
      }
    };

    ws.onmessage = async (event) => {
      if (disposed) return;
      try {
        const msg = JSON.parse(String(event.data)) as {
          type?: string;
          peers?: Array<{ peerId: string; displayName: string; role: 'host' | 'guest' }>;
          peer?: { peerId: string; displayName: string; role: 'host' | 'guest' };
          fromPeerId?: string;
          fromName?: string;
          sdp?: RTCSessionDescriptionInit;
          candidate?: RTCIceCandidateInit;
          peerId?: string;
        };

        if (msg.type === 'room-peers' && Array.isArray(msg.peers)) {
          const remote = msg.peers.find((p) => p.peerId !== peerId);
          if (remote) {
            setPeerName(remote.displayName);
            remotePeerIdRef.current = remote.peerId;
            if (role === 'host') {
              await initiateOfferTo(remote.peerId);
            }
          } else {
            setConnectionState('waiting-peer');
          }
        } else if (msg.type === 'peer-joined' && msg.peer && msg.peer.peerId !== peerId) {
          setPeerName(msg.peer.displayName);
          remotePeerIdRef.current = msg.peer.peerId;
          if (role === 'host') {
            await initiateOfferTo(msg.peer.peerId);
          }
        } else if (msg.type === 'peer-ready' && msg.fromPeerId) {
          if (msg.fromName) setPeerName(msg.fromName);
          remotePeerIdRef.current = msg.fromPeerId;
          if (role === 'host') {
            await initiateOfferTo(msg.fromPeerId);
          }
        } else if (msg.type === 'offer' && msg.sdp && msg.fromPeerId) {
          if (msg.fromName) setPeerName(msg.fromName);
          const pc = await createPeerConnection(msg.fromPeerId);
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          await flushPendingIce(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({
            type: 'answer',
            targetPeerId: msg.fromPeerId,
            sdp: pc.localDescription,
          });
        } else if (msg.type === 'answer' && msg.sdp && pcRef.current) {
          if (msg.fromName) setPeerName(msg.fromName);
          if (pcRef.current.signalingState === 'have-local-offer') {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            await flushPendingIce(pcRef.current);
          }
        } else if (msg.type === 'ice-candidate' && msg.candidate) {
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
            } catch {
              // Ignore invalid candidate
            }
          } else {
            pendingIceRef.current.push(msg.candidate);
          }
        } else if (msg.type === 'peer-left') {
          if (msg.peerId && msg.peerId === remotePeerIdRef.current) {
            teardownPeerConnection();
            setConnectionState('waiting-peer');
          }
        }
      } catch {
        // Ignore malformed WebRTC signaling payload
      }
    };

    ws.onerror = () => {
      if (!disposed) {
        setError('Koneksi signaling duet terganggu.');
        setConnectionState('error');
      }
    };

    ws.onclose = () => {
      if (!disposed) {
        setPeerConnected(false);
        setConnectionState((prev) => (prev === 'error' ? 'error' : 'waiting-peer'));
      }
    };

    return () => {
      disposed = true;
      try {
        ws.close();
      } catch {
        // Ignore WS close error
      }
      wsRef.current = null;
      teardownPeerConnection();
    };
  }, [enabled, roomId, peerId, displayName, role, partnerId, reconnectNonce, syncRemoteAudioVolume, teardownPeerConnection]);

  const toggleRemoteMute = useCallback(() => {
    setIsRemoteMuted((prev) => !prev);
  }, []);

  const unlockRemoteAudio = useCallback(async () => {
    if (!remoteAudioRef.current) return;
    try {
      await remoteAudioRef.current.play();
      setNeedsAudioUnlock(false);
    } catch {
      setNeedsAudioUnlock(true);
    }
  }, []);

  const sendTrackSync = useCallback((payload: Omit<DuetTrackSyncPayload, 'type'>) => {
    if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
      try {
        dataChannelRef.current.send(
          JSON.stringify({
            type: 'track-sync',
            ...payload,
          } satisfies DuetTrackSyncPayload)
        );
      } catch {
        // Ignore transient data channel write failure
      }
    }
  }, []);

  const reconnectDuet = useCallback(() => {
    setReconnectNonce((n) => n + 1);
  }, []);

  return {
    connectionState,
    peerConnected,
    peerName,
    remoteAudioLevel,
    isRemoteMuted,
    error,
    needsAudioUnlock,
    toggleRemoteMute,
    unlockRemoteAudio,
    sendTrackSync,
    reconnectDuet,
  };
}
