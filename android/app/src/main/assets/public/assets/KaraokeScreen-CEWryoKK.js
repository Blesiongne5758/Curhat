import { r as require_react, t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
import { i as CompactAudioStatusBar, n as DigitalSoundMixerPanel, r as AudioSoundSystemPanel, t as useAudioSystem } from "./useAudioSystem-BkYe8ybF.js";
import { a as AvatarBadge, o as ResilientImage, p as getKaraokeImage } from "./index-RE72Vaql.js";
import { a as filterPlaylists, i as PlaylistSearchFilterBar, n as getYouTubeThumbnailUrl, o as getPlaylistCounts, r as parseYouTubeLink, t as getYouTubeEmbedUrl } from "./youtube-vdzLcwYH.js";
import { n as SOUNDSCAPE_PRESETS, t as CalmingSoundscapeEngine } from "./soundscapeEngine-dmsUQ5Wv.js";
// src/lib/useWebRtcDuet.ts
var import_react = require_react();
var RTC_CONFIG = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] };
function computeRemoteRms(analyser, buffer) {
	analyser.getByteTimeDomainData(buffer);
	let sum = 0;
	for (let i = 0; i < buffer.length; i++) {
		const v = (buffer[i] - 128) / 128;
		sum += v * v;
	}
	return Math.min(100, Math.round(Math.sqrt(sum / buffer.length) * 260));
}
function useWebRtcDuet(options) {
	const { enabled, roomId, peerId, displayName, role, partnerId, speakerEnabled, speakerVolume, getLocalStream, onRemoteTrackSync } = options;
	const [connectionState, setConnectionState] = (0, import_react.useState)("idle");
	const [peerConnected, setPeerConnected] = (0, import_react.useState)(false);
	const [peerName, setPeerName] = (0, import_react.useState)(null);
	const [remoteAudioLevel, setRemoteAudioLevel] = (0, import_react.useState)(0);
	const [isRemoteMuted, setIsRemoteMuted] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [needsAudioUnlock, setNeedsAudioUnlock] = (0, import_react.useState)(false);
	const [reconnectNonce, setReconnectNonce] = (0, import_react.useState)(0);
	const wsRef = (0, import_react.useRef)(null);
	const pcRef = (0, import_react.useRef)(null);
	const dataChannelRef = (0, import_react.useRef)(null);
	const remoteAudioRef = (0, import_react.useRef)(null);
	const remoteStreamRef = (0, import_react.useRef)(null);
	const remoteAudioCtxRef = (0, import_react.useRef)(null);
	const remoteAnalyserRef = (0, import_react.useRef)(null);
	const meterRafRef = (0, import_react.useRef)(null);
	const pendingIceRef = (0, import_react.useRef)([]);
	const remotePeerIdRef = (0, import_react.useRef)(null);
	const speakerEnabledRef = (0, import_react.useRef)(speakerEnabled);
	const speakerVolumeRef = (0, import_react.useRef)(speakerVolume);
	const isRemoteMutedRef = (0, import_react.useRef)(isRemoteMuted);
	const getLocalStreamRef = (0, import_react.useRef)(getLocalStream);
	const onRemoteTrackSyncRef = (0, import_react.useRef)(onRemoteTrackSync);
	speakerEnabledRef.current = speakerEnabled;
	speakerVolumeRef.current = speakerVolume;
	isRemoteMutedRef.current = isRemoteMuted;
	getLocalStreamRef.current = getLocalStream;
	onRemoteTrackSyncRef.current = onRemoteTrackSync;
	const syncRemoteAudioVolume = (0, import_react.useCallback)(() => {
		if (!remoteAudioRef.current) return;
		const muted = isRemoteMutedRef.current || !speakerEnabledRef.current;
		remoteAudioRef.current.muted = muted;
		remoteAudioRef.current.volume = muted ? 0 : Math.max(0, Math.min(1, speakerVolumeRef.current / 100));
	}, []);
	(0, import_react.useEffect)(() => {
		syncRemoteAudioVolume();
	}, [
		speakerEnabled,
		speakerVolume,
		isRemoteMuted,
		syncRemoteAudioVolume
	]);
	(0, import_react.useEffect)(() => {
		let buffer = null;
		const tick = () => {
			if (remoteAnalyserRef.current && peerConnected && !isRemoteMutedRef.current) {
				if (!buffer || buffer.length !== remoteAnalyserRef.current.frequencyBinCount) buffer = new Uint8Array(new ArrayBuffer(remoteAnalyserRef.current.frequencyBinCount));
				setRemoteAudioLevel(computeRemoteRms(remoteAnalyserRef.current, buffer));
			} else setRemoteAudioLevel(0);
			meterRafRef.current = window.requestAnimationFrame(tick);
		};
		meterRafRef.current = window.requestAnimationFrame(tick);
		return () => {
			if (meterRafRef.current !== null) window.cancelAnimationFrame(meterRafRef.current);
		};
	}, [peerConnected]);
	const teardownPeerConnection = (0, import_react.useCallback)(() => {
		pendingIceRef.current = [];
		if (dataChannelRef.current) {
			try {
				dataChannelRef.current.close();
			} catch {}
			dataChannelRef.current = null;
		}
		if (pcRef.current) {
			try {
				pcRef.current.ontrack = null;
				pcRef.current.onicecandidate = null;
				pcRef.current.onconnectionstatechange = null;
				pcRef.current.ondatachannel = null;
				pcRef.current.close();
			} catch {}
			pcRef.current = null;
		}
		if (remoteAudioRef.current) {
			try {
				remoteAudioRef.current.pause();
				remoteAudioRef.current.srcObject = null;
			} catch {}
			remoteAudioRef.current = null;
		}
		remoteStreamRef.current = null;
		remoteAnalyserRef.current = null;
		if (remoteAudioCtxRef.current && remoteAudioCtxRef.current.state !== "closed") remoteAudioCtxRef.current.close().catch(() => void 0);
		remoteAudioCtxRef.current = null;
		setPeerConnected(false);
		setRemoteAudioLevel(0);
		setNeedsAudioUnlock(false);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!enabled || !roomId || !peerId) {
			teardownPeerConnection();
			setConnectionState("idle");
			setPeerName(null);
			setError(null);
			return;
		}
		let disposed = false;
		setError(null);
		setConnectionState("connecting");
		const attachDataChannel = (channel) => {
			dataChannelRef.current = channel;
			channel.onmessage = (event) => {
				try {
					const parsed = JSON.parse(String(event.data));
					if (parsed && parsed.type === "track-sync") onRemoteTrackSyncRef.current?.(parsed);
				} catch {}
			};
		};
		const attachRemoteStream = async (stream) => {
			remoteStreamRef.current = stream;
			const audioEl = remoteAudioRef.current || new Audio();
			audioEl.autoplay = true;
			audioEl.setAttribute("playsinline", "true");
			audioEl.srcObject = stream;
			remoteAudioRef.current = audioEl;
			syncRemoteAudioVolume();
			try {
				await audioEl.play();
				if (!disposed) setNeedsAudioUnlock(false);
			} catch {
				if (!disposed) setNeedsAudioUnlock(true);
			}
			try {
				const AudioCtx = window.AudioContext || window.webkitAudioContext;
				if (AudioCtx) {
					if (remoteAudioCtxRef.current && remoteAudioCtxRef.current.state !== "closed") await remoteAudioCtxRef.current.close().catch(() => void 0);
					const ctx = new AudioCtx();
					const source = ctx.createMediaStreamSource(stream);
					const analyser = ctx.createAnalyser();
					analyser.fftSize = 256;
					analyser.smoothingTimeConstant = .65;
					source.connect(analyser);
					remoteAudioCtxRef.current = ctx;
					remoteAnalyserRef.current = analyser;
				}
			} catch {}
		};
		const sendSignal = (payload) => {
			if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(payload));
		};
		const createPeerConnection = async (targetPeerId) => {
			teardownPeerConnection();
			remotePeerIdRef.current = targetPeerId;
			const pc = new RTCPeerConnection(RTC_CONFIG);
			pcRef.current = pc;
			try {
				const localStream = await getLocalStreamRef.current();
				if (localStream) localStream.getAudioTracks().forEach((track) => {
					pc.addTrack(track, localStream);
				});
			} catch {
				if (!disposed) setError("Aktifkan mikrofon agar partner duet bisa mendengar suaramu.");
			}
			if (pc.getTransceivers().length === 0) pc.addTransceiver("audio", { direction: "sendrecv" });
			pc.onicecandidate = (event) => {
				if (event.candidate) sendSignal({
					type: "ice-candidate",
					targetPeerId,
					candidate: event.candidate.toJSON()
				});
			};
			pc.ontrack = (event) => {
				const stream = event.streams[0] || new MediaStream([event.track]);
				attachRemoteStream(stream);
				if (!disposed) {
					setPeerConnected(true);
					setConnectionState("connected");
				}
			};
			pc.ondatachannel = (event) => {
				attachDataChannel(event.channel);
			};
			pc.onconnectionstatechange = () => {
				if (disposed) return;
				const state = pc.connectionState;
				if (state === "connected") {
					setPeerConnected(true);
					setConnectionState("connected");
					setError(null);
				} else if (state === "connecting") setConnectionState("connecting");
				else if (state === "disconnected") {
					setPeerConnected(false);
					setConnectionState("reconnecting");
				} else if (state === "failed") {
					setPeerConnected(false);
					setConnectionState("error");
					setError("Koneksi WebRTC P2P terputus. Tekan Hubungkan Ulang.");
				} else if (state === "closed") setPeerConnected(false);
			};
			if (role === "host") {
				const dc = pc.createDataChannel("duet-sync");
				attachDataChannel(dc);
			}
			return pc;
		};
		const flushPendingIce = async (pc) => {
			const queued = [...pendingIceRef.current];
			pendingIceRef.current = [];
			for (const candidateInit of queued) try {
				await pc.addIceCandidate(new RTCIceCandidate(candidateInit));
			} catch {}
		};
		const initiateOfferTo = async (targetPeerId) => {
			try {
				const pc = await createPeerConnection(targetPeerId);
				const offer = await pc.createOffer({ offerToReceiveAudio: true });
				await pc.setLocalDescription(offer);
				sendSignal({
					type: "offer",
					targetPeerId,
					sdp: pc.localDescription
				});
				if (!disposed) setConnectionState("connecting");
			} catch {
				if (!disposed) {
					setError("Gagal memulai sesi suara P2P duet.");
					setConnectionState("error");
				}
			}
		};
		const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/karaoke-duet?roomId=${encodeURIComponent(roomId)}&peerId=${encodeURIComponent(peerId)}&displayName=${encodeURIComponent(displayName)}&role=${encodeURIComponent(role)}`;
		const ws = new WebSocket(wsUrl);
		wsRef.current = ws;
		ws.onopen = () => {
			if (disposed) return;
			setConnectionState("waiting-peer");
			if (role === "guest") sendSignal({
				type: "peer-ready",
				targetPeerId: partnerId
			});
		};
		ws.onmessage = async (event) => {
			if (disposed) return;
			try {
				const msg = JSON.parse(String(event.data));
				if (msg.type === "room-peers" && Array.isArray(msg.peers)) {
					const remote = msg.peers.find((p) => p.peerId !== peerId);
					if (remote) {
						setPeerName(remote.displayName);
						remotePeerIdRef.current = remote.peerId;
						if (role === "host") await initiateOfferTo(remote.peerId);
					} else setConnectionState("waiting-peer");
				} else if (msg.type === "peer-joined" && msg.peer && msg.peer.peerId !== peerId) {
					setPeerName(msg.peer.displayName);
					remotePeerIdRef.current = msg.peer.peerId;
					if (role === "host") await initiateOfferTo(msg.peer.peerId);
				} else if (msg.type === "peer-ready" && msg.fromPeerId) {
					if (msg.fromName) setPeerName(msg.fromName);
					remotePeerIdRef.current = msg.fromPeerId;
					if (role === "host") await initiateOfferTo(msg.fromPeerId);
				} else if (msg.type === "offer" && msg.sdp && msg.fromPeerId) {
					if (msg.fromName) setPeerName(msg.fromName);
					const pc = await createPeerConnection(msg.fromPeerId);
					await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
					await flushPendingIce(pc);
					const answer = await pc.createAnswer();
					await pc.setLocalDescription(answer);
					sendSignal({
						type: "answer",
						targetPeerId: msg.fromPeerId,
						sdp: pc.localDescription
					});
				} else if (msg.type === "answer" && msg.sdp && pcRef.current) {
					if (msg.fromName) setPeerName(msg.fromName);
					if (pcRef.current.signalingState === "have-local-offer") {
						await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
						await flushPendingIce(pcRef.current);
					}
				} else if (msg.type === "ice-candidate" && msg.candidate) {
					const pc = pcRef.current;
					if (pc && pc.remoteDescription) try {
						await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
					} catch {}
					else pendingIceRef.current.push(msg.candidate);
				} else if (msg.type === "peer-left") {
					if (msg.peerId && msg.peerId === remotePeerIdRef.current) {
						teardownPeerConnection();
						setConnectionState("waiting-peer");
					}
				}
			} catch {}
		};
		ws.onerror = () => {
			if (!disposed) {
				setError("Koneksi signaling duet terganggu.");
				setConnectionState("error");
			}
		};
		ws.onclose = () => {
			if (!disposed) {
				setPeerConnected(false);
				setConnectionState((prev) => prev === "error" ? "error" : "waiting-peer");
			}
		};
		return () => {
			disposed = true;
			try {
				ws.close();
			} catch {}
			wsRef.current = null;
			teardownPeerConnection();
		};
	}, [
		enabled,
		roomId,
		peerId,
		displayName,
		role,
		partnerId,
		reconnectNonce,
		syncRemoteAudioVolume,
		teardownPeerConnection
	]);
	return {
		connectionState,
		peerConnected,
		peerName,
		remoteAudioLevel,
		isRemoteMuted,
		error,
		needsAudioUnlock,
		toggleRemoteMute: (0, import_react.useCallback)(() => {
			setIsRemoteMuted((prev) => !prev);
		}, []),
		unlockRemoteAudio: (0, import_react.useCallback)(async () => {
			if (!remoteAudioRef.current) return;
			try {
				await remoteAudioRef.current.play();
				setNeedsAudioUnlock(false);
			} catch {
				setNeedsAudioUnlock(true);
			}
		}, []),
		sendTrackSync: (0, import_react.useCallback)((payload) => {
			if (dataChannelRef.current && dataChannelRef.current.readyState === "open") try {
				dataChannelRef.current.send(JSON.stringify({
					type: "track-sync",
					...payload
				}));
			} catch {}
		}, []),
		reconnectDuet: (0, import_react.useCallback)(() => {
			setReconnectNonce((n) => n + 1);
		}, [])
	};
}
// src/screens/KaraokeScreen.tsx
var import_jsx_runtime = require_jsx_runtime();
function formatTime(sec) {
	return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}
function KaraokeScreen({ user, userUid, playlists, initialPlaylistId, karaokeRooms, activeRoomId, duetRequests, onSelectRoom, onSaveRoom, onDeleteRoom, onRequestDuet, onRespondDuetRequest, onCancelDuetRequest, onNavigate, onAddPlaylist, onTogglePlaylistVisibility, onDeletePlaylist }) {
	const karaokeDisplayName = user.karaokeAlias?.trim() || user.displayName;
	const [selectedPlaylist, setSelectedPlaylist] = (0, import_react.useState)(() => (initialPlaylistId ? playlists.find((p) => p.id === initialPlaylistId) : void 0) || playlists[0]);
	const activePlaylist = playlists.find((p) => p.id === selectedPlaylist?.id) || playlists[0];
	const [isPlayingStage, setIsPlayingStage] = (0, import_react.useState)(false);
	const [stageSeconds, setStageSeconds] = (0, import_react.useState)(84);
	const [playlistTab, setPlaylistTab] = (0, import_react.useState)("all");
	const [playlistSearchQuery, setPlaylistSearchQuery] = (0, import_react.useState)("");
	const myHostedRoom = (0, import_react.useMemo)(() => karaokeRooms.find((r) => r.hostId === userUid || r.isMine) || null, [karaokeRooms, userUid]);
	const activeRoom = (0, import_react.useMemo)(() => {
		if (activeRoomId) return karaokeRooms.find((r) => r.id === activeRoomId) || myHostedRoom;
		return myHostedRoom;
	}, [
		activeRoomId,
		karaokeRooms,
		myHostedRoom
	]);
	const isRoomHost = !activeRoom || activeRoom.hostId === userUid || Boolean(activeRoom.isMine);
	const [roomTitleInput, setRoomTitleInput] = (0, import_react.useState)(() => myHostedRoom?.title || `Room Duet ${karaokeDisplayName}`);
	const [privacyMode, setPrivacyMode] = (0, import_react.useState)(() => myHostedRoom?.privacyMode || "public");
	const [allowDuetRequests, setAllowDuetRequests] = (0, import_react.useState)(() => myHostedRoom?.allowDuetRequests ?? true);
	const [invitedPartnerInput, setInvitedPartnerInput] = (0, import_react.useState)(() => myHostedRoom?.invitedPartnerName || "");
	const [duetNoteInput, setDuetNoteInput] = (0, import_react.useState)("");
	const [roomSaving, setRoomSaving] = (0, import_react.useState)(false);
	const [roomFeedback, setRoomFeedback] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!myHostedRoom) return;
		setRoomTitleInput(myHostedRoom.title);
		setPrivacyMode(myHostedRoom.privacyMode);
		setAllowDuetRequests(myHostedRoom.allowDuetRequests);
		setInvitedPartnerInput(myHostedRoom.invitedPartnerName || "");
	}, [myHostedRoom?.id]);
	const [isRecording, setIsRecording] = (0, import_react.useState)(false);
	const [isPaused, setIsPaused] = (0, import_react.useState)(false);
	const [recSeconds, setRecSeconds] = (0, import_react.useState)(0);
	const [takes, setTakes] = (0, import_react.useState)([{
		id: "take-1",
		title: "Take #1 · Lagu Hits Indonesia",
		durationLabel: "01:24"
	}]);
	const [playingTakeId, setPlayingTakeId] = (0, import_react.useState)(null);
	const [downloadFeedback, setDownloadFeedback] = (0, import_react.useState)(null);
	const [activeMenuTab, setActiveMenuTab] = (0, import_react.useState)(null);
	const [closingMenuTab, setClosingMenuTab] = (0, import_react.useState)(null);
	const [menuExpanded, setMenuExpanded] = (0, import_react.useState)(false);
	const closeMenuTabTimerRef = (0, import_react.useRef)(null);
	const openMenuRafRef = (0, import_react.useRef)(null);
	const renderedMenuTab = activeMenuTab ?? closingMenuTab;
	const rightPanelRef = (0, import_react.useRef)(null);
	const [showAddModal, setShowAddModal] = (0, import_react.useState)(false);
	const [newPlaylistName, setNewPlaylistName] = (0, import_react.useState)("");
	const [newPlaylistCount, setNewPlaylistCount] = (0, import_react.useState)("");
	const [newPlaylistYtUrl, setNewPlaylistYtUrl] = (0, import_react.useState)("");
	const [newPlaylistVisibility, setNewPlaylistVisibility] = (0, import_react.useState)("saya");
	const [showLyrics, setShowLyrics] = (0, import_react.useState)(true);
	const selectMenuTab = (0, import_react.useCallback)((nextTab) => {
		if (closeMenuTabTimerRef.current !== null) {
			window.clearTimeout(closeMenuTabTimerRef.current);
			closeMenuTabTimerRef.current = null;
		}
		if (openMenuRafRef.current !== null) {
			window.cancelAnimationFrame(openMenuRafRef.current);
			openMenuRafRef.current = null;
		}
		if (nextTab === null) {
			if (activeMenuTab !== null) {
				setClosingMenuTab(activeMenuTab);
				setMenuExpanded(false);
				closeMenuTabTimerRef.current = window.setTimeout(() => {
					setClosingMenuTab(null);
					closeMenuTabTimerRef.current = null;
				}, 340);
			} else setMenuExpanded(false);
			setActiveMenuTab(null);
			return;
		}
		const wasClosed = activeMenuTab === null && closingMenuTab === null;
		setClosingMenuTab(null);
		setActiveMenuTab(nextTab);
		if (wasClosed) {
			setMenuExpanded(false);
			openMenuRafRef.current = window.requestAnimationFrame(() => {
				openMenuRafRef.current = window.requestAnimationFrame(() => {
					setMenuExpanded(true);
					openMenuRafRef.current = null;
				});
			});
		} else setMenuExpanded(true);
	}, [activeMenuTab, closingMenuTab]);
	(0, import_react.useEffect)(() => {
		if (!isRoomHost) {
			if (activeMenuTab === "pengaturan" || activeMenuTab === "musik") {
				setActiveMenuTab("room");
				setMenuExpanded(true);
			}
			if (closingMenuTab === "pengaturan" || closingMenuTab === "musik") setClosingMenuTab(null);
		}
	}, [
		isRoomHost,
		activeMenuTab,
		closingMenuTab
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (closeMenuTabTimerRef.current !== null) window.clearTimeout(closeMenuTabTimerRef.current);
			if (openMenuRafRef.current !== null) window.cancelAnimationFrame(openMenuRafRef.current);
		};
	}, []);
	const audio = useAudioSystem({
		mode: "karaoke",
		initialMicGain: 80,
		initialEchoLevel: 40,
		initialSpeakerVolume: 75
	});
	const mediaRecorderRef = (0, import_react.useRef)(null);
	const audioChunksRef = (0, import_react.useRef)([]);
	const audioPlayerRef = (0, import_react.useRef)(null);
	const ytIframeRef = (0, import_react.useRef)(null);
	const soundscapeRef = (0, import_react.useRef)(null);
	const [activeSoundscape, setActiveSoundscape] = (0, import_react.useState)(null);
	const roomRequests = (0, import_react.useMemo)(() => {
		if (!activeRoom) return [];
		return duetRequests.filter((r) => r.roomId === activeRoom.id);
	}, [activeRoom, duetRequests]);
	const pendingDuetRequests = (0, import_react.useMemo)(() => roomRequests.filter((r) => r.status === "Menunggu"), [roomRequests]);
	const approvedDuetRequest = (0, import_react.useMemo)(() => roomRequests.find((r) => r.status === "Disetujui") || null, [roomRequests]);
	const myDuetRequest = (0, import_react.useMemo)(() => roomRequests.find((r) => r.requesterId === userUid) || null, [roomRequests, userUid]);
	const activePartnerId = approvedDuetRequest?.requesterId || activeRoom?.activePartnerId;
	const activePartnerName = approvedDuetRequest?.requesterName || activeRoom?.activePartnerName;
	const hasActiveDuetPartner = Boolean(activePartnerId || activePartnerName);
	const amIApprovedPartner = !isRoomHost && Boolean(myDuetRequest && myDuetRequest.status === "Disetujui" || activeRoom?.activePartnerId && activeRoom.activePartnerId === userUid);
	const shouldEnableWebRtcDuet = Boolean(activeRoom && activeRoom.isActive && (isRoomHost && hasActiveDuetPartner || amIApprovedPartner));
	const handleRemoteTrackSync = (0, import_react.useCallback)((payload) => {
		if (isRoomHost) return;
		if (payload.playlistId) {
			const matched = playlists.find((p) => p.id === payload.playlistId);
			if (matched) setSelectedPlaylist(matched);
		}
		if (typeof payload.isPlaying === "boolean") setIsPlayingStage(payload.isPlaying);
		if (typeof payload.stageSeconds === "number") setStageSeconds(payload.stageSeconds);
	}, [isRoomHost, playlists]);
	const webrtc = useWebRtcDuet({
		enabled: shouldEnableWebRtcDuet,
		roomId: activeRoom?.id || null,
		peerId: userUid,
		displayName: karaokeDisplayName,
		role: isRoomHost ? "host" : "guest",
		partnerId: isRoomHost ? activePartnerId : activeRoom?.hostId,
		speakerEnabled: audio.speakerEnabled,
		speakerVolume: audio.speakerVolume,
		getLocalStream: audio.getCaptureStream,
		onRemoteTrackSync: handleRemoteTrackSync
	});
	(0, import_react.useEffect)(() => {
		if (!isRoomHost || !webrtc.peerConnected) return;
		webrtc.sendTrackSync({
			playlistId: activePlaylist?.id,
			songTitle: activePlaylist?.name,
			isPlaying: isPlayingStage,
			stageSeconds
		});
	}, [
		isRoomHost,
		webrtc.peerConnected,
		activePlaylist?.id,
		activePlaylist?.name,
		isPlayingStage
	]);
	const ytEmbedUrl = activePlaylist ? getYouTubeEmbedUrl(activePlaylist.youtubeVideoId, activePlaylist.youtubeUrl, typeof window !== "undefined" ? window.location.origin : void 0) : null;
	const isYouTubeTrack = Boolean(ytEmbedUrl);
	const sendYouTubeCommand = (0, import_react.useCallback)((func, args = []) => {
		const win = ytIframeRef.current?.contentWindow;
		if (!win) return;
		win.postMessage(JSON.stringify({
			event: "command",
			func,
			args
		}), "https://www.youtube.com");
	}, []);
	(0, import_react.useEffect)(() => {
		if (!initialPlaylistId) return;
		const found = playlists.find((p) => p.id === initialPlaylistId);
		if (found) {
			setSelectedPlaylist(found);
			setStageSeconds(0);
			setPlaylistTab(found.visibility);
		}
	}, [initialPlaylistId, playlists]);
	(0, import_react.useEffect)(() => {
		audio.setPlaybackActive(isPlayingStage && !isYouTubeTrack);
	}, [
		isPlayingStage,
		isYouTubeTrack,
		audio.setPlaybackActive
	]);
	const effectiveKaraokeMusicVolume = audio.speakerEnabled ? Math.round(audio.speakerVolume * Math.max(0, Math.min(1, audio.dsp.musicLevel / 100))) : 0;
	(0, import_react.useEffect)(() => {
		if (audioPlayerRef.current) audioPlayerRef.current.volume = audio.speakerEnabled ? audio.speakerVolume / 100 : 0;
		if (isYouTubeTrack) {
			sendYouTubeCommand(effectiveKaraokeMusicVolume > 0 ? "unMute" : "mute");
			sendYouTubeCommand("setVolume", [effectiveKaraokeMusicVolume]);
		}
		soundscapeRef.current?.setVolume(effectiveKaraokeMusicVolume);
	}, [
		audio.speakerEnabled,
		audio.speakerVolume,
		effectiveKaraokeMusicVolume,
		isYouTubeTrack,
		sendYouTubeCommand
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			soundscapeRef.current?.stop();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!isPlayingStage || isYouTubeTrack || !activePlaylist) return;
		const id = window.setInterval(() => {
			setStageSeconds((prev) => {
				if (prev + 1 >= activePlaylist.durationSec) return 0;
				return prev + 1;
			});
		}, 1e3);
		return () => window.clearInterval(id);
	}, [
		isPlayingStage,
		isYouTubeTrack,
		activePlaylist
	]);
	(0, import_react.useEffect)(() => {
		if (!isRecording || isPaused) return;
		const id = window.setInterval(() => {
			setRecSeconds((prev) => prev + 1);
		}, 1e3);
		return () => window.clearInterval(id);
	}, [isRecording, isPaused]);
	const startRecording = async () => {
		setRecSeconds(0);
		setIsPaused(false);
		setIsRecording(true);
		audioChunksRef.current = [];
		try {
			const stream = await audio.getCaptureStream();
			if (stream && typeof MediaRecorder !== "undefined") {
				const recorder = new MediaRecorder(stream);
				recorder.ondataavailable = (e) => {
					if (e.data.size > 0) audioChunksRef.current.push(e.data);
				};
				mediaRecorderRef.current = recorder;
				recorder.start();
			} else mediaRecorderRef.current = null;
		} catch {
			mediaRecorderRef.current = null;
		}
	};
	const stopRecording = () => {
		const duration = formatTime(Math.max(recSeconds, 5));
		const takeNum = takes.length + 1;
		const playlistName = activePlaylist?.name || "Karaoke";
		let audioUrl;
		if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
			const recorder = mediaRecorderRef.current;
			recorder.addEventListener("stop", () => {
				const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
				const url = blob.size > 0 ? URL.createObjectURL(blob) : void 0;
				setTakes((prev) => [{
					id: `take-${Date.now()}`,
					title: `Take #${takeNum} · ${playlistName}`,
					durationLabel: duration,
					audioUrl: url
				}, ...prev]);
			}, { once: true });
			recorder.stop();
		} else setTakes((prev) => [{
			id: `take-${Date.now()}`,
			title: `Take #${takeNum} · ${playlistName}`,
			durationLabel: duration,
			audioUrl
		}, ...prev]);
		setIsRecording(false);
		setIsPaused(false);
		setRecSeconds(0);
	};
	const togglePauseRecording = () => {
		setIsPaused((prev) => {
			const next = !prev;
			try {
				if (mediaRecorderRef.current) {
					if (next && mediaRecorderRef.current.state === "recording") mediaRecorderRef.current.pause();
					else if (!next && mediaRecorderRef.current.state === "paused") mediaRecorderRef.current.resume();
				}
			} catch {}
			return next;
		});
	};
	const togglePlayTake = (take) => {
		if (playingTakeId === take.id) {
			audioPlayerRef.current?.pause();
			setPlayingTakeId(null);
			return;
		}
		if (audioPlayerRef.current) audioPlayerRef.current.pause();
		setPlayingTakeId(take.id);
		if (take.audioUrl) {
			const audioEl = new Audio(take.audioUrl);
			audioEl.volume = audio.speakerEnabled ? audio.speakerVolume / 100 : 0;
			audioPlayerRef.current = audioEl;
			audioEl.onended = () => setPlayingTakeId(null);
			audioEl.play().catch(() => setPlayingTakeId(null));
		} else {
			audio.playTestSound();
			window.setTimeout(() => setPlayingTakeId(null), 900);
		}
	};
	const handleDownloadTake = (take) => {
		if (take.audioUrl) {
			const a = document.createElement("a");
			a.href = take.audioUrl;
			a.download = `${take.title.replace(/[^a-zA-Z0-9]/g, "_")}.webm`;
			a.click();
		}
		setDownloadFeedback(`Rekaman sementara "${take.title}" siap disimpan ke perangkatmu.`);
	};
	const handleSavePlaylist = async () => {
		const parsedYt = newPlaylistYtUrl.trim() ? parseYouTubeLink(newPlaylistYtUrl) : null;
		await onAddPlaylist(newPlaylistName.trim() || (parsedYt ? "Lagu YouTube Pilihan" : "Playlist Baru"), newPlaylistCount.trim() || (parsedYt ? "1 lagu · YouTube" : "10 lagu"), {
			visibility: newPlaylistVisibility,
			youtubeUrl: parsedYt?.canonicalUrl,
			youtubeVideoId: parsedYt?.id
		});
		setNewPlaylistName("");
		setNewPlaylistCount("");
		setNewPlaylistYtUrl("");
		setShowAddModal(false);
		setPlaylistTab(newPlaylistVisibility);
	};
	const handleSaveHostRoomSettings = async (overridePrivacy) => {
		const resolvedPrivacy = overridePrivacy ?? privacyMode;
		setRoomSaving(true);
		setRoomFeedback(null);
		try {
			onSelectRoom(await onSaveRoom({
				roomId: myHostedRoom?.id,
				title: roomTitleInput.trim() || `Room Duet ${karaokeDisplayName}`,
				songTitle: activePlaylist?.name || "Lagu Pilihan Lunea",
				playlistId: activePlaylist?.id,
				privacyMode: resolvedPrivacy,
				allowDuetRequests: resolvedPrivacy === "public" ? allowDuetRequests : false,
				invitedPartnerName: invitedPartnerInput.trim() || void 0
			}));
			setRoomFeedback(resolvedPrivacy === "public" ? "Room publik aktif! Kamu dapat menerima atau mengundang maksimal 1 teman untuk berduet." : "Room diatur Private. Hanya kamu yang berada di ruang karaoke ini.");
		} finally {
			setRoomSaving(false);
		}
	};
	const handleEndActiveDuet = async () => {
		if (!activeRoom) return;
		if (approvedDuetRequest) await onRespondDuetRequest(activeRoom.id, approvedDuetRequest.id, "Selesai");
		else if (myDuetRequest && myDuetRequest.status === "Disetujui") await onCancelDuetRequest(activeRoom.id, myDuetRequest.id);
	};
	const publicLiveRooms = (0, import_react.useMemo)(() => karaokeRooms.filter((r) => r.isActive && r.privacyMode === "public"), [karaokeRooms]);
	const playlistCounts = (0, import_react.useMemo)(() => getPlaylistCounts(playlists), [playlists]);
	const displayedPlaylists = (0, import_react.useMemo)(() => filterPlaylists(playlists, playlistSearchQuery, playlistTab), [
		playlists,
		playlistSearchQuery,
		playlistTab
	]);
	const hasPlaylistFilter = playlistTab !== "all" || playlistSearchQuery.trim().length > 0;
	const progressPct = activePlaylist ? Math.min(100, Math.round(stageSeconds / activePlaylist.durationSec * 100)) : 0;
	const lyricIndex = activePlaylist ? Math.floor(stageSeconds / 15 % activePlaylist.sampleLyrics.length) : 0;
	const hostSlotLevel = isRoomHost ? audio.micStatus === "active" ? audio.micLevel : 0 : webrtc.peerConnected ? webrtc.remoteAudioLevel : 0;
	const partnerSlotLevel = !isRoomHost ? audio.micStatus === "active" ? audio.micLevel : 0 : webrtc.peerConnected ? webrtc.remoteAudioLevel : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full flex flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center justify-between px-gutter-lg md:px-gutter-xl py-gutter-md",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-sm min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onNavigate("beranda"),
						"aria-label": "Kembali",
						className: "inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "material-symbols-outlined text-title-lg",
							"aria-hidden": "true",
							children: "arrow_back"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate",
							children: "Karaoke Room"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
							children: ["Alias panggungmu: ", karaokeDisplayName]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-gutter-sm shrink-0",
					children: [
						!isRoomHost && activeRoom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onSelectRoom(myHostedRoom?.id || null),
							className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-sm",
								"aria-hidden": "true",
								children: "home"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Room Saya" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Mixer & Pengubah Suara Digital",
							"aria-expanded": activeMenuTab === "mixer",
							title: "Mixer & Pengubah Suara Digital",
							onClick: () => {
								if (activeMenuTab === "mixer") selectMenuTab(null);
								else {
									selectMenuTab("mixer");
									rightPanelRef.current?.scrollIntoView({
										behavior: "smooth",
										block: "start"
									});
								}
							},
							className: `w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${activeMenuTab === "mixer" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "equalizer"
							})
						}),
						isRoomHost && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Pengaturan Karaoke",
							"aria-expanded": activeMenuTab === "pengaturan",
							title: "Pengaturan Karaoke",
							onClick: () => {
								if (activeMenuTab === "pengaturan") selectMenuTab(null);
								else {
									selectMenuTab("pengaturan");
									rightPanelRef.current?.scrollIntoView({
										behavior: "smooth",
										block: "start"
									});
								}
							},
							className: `w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${activeMenuTab === "pengaturan" ? "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "material-symbols-outlined text-title-lg",
								"aria-hidden": "true",
								children: "settings"
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: "flex-1 flex flex-col gap-gutter-lg px-gutter-lg md:px-gutter-xl pb-24 md:pb-gutter-xl max-w-6xl w-full",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-7 flex flex-col gap-gutter-lg",
						children: [activePlaylist && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-sm",
							children: [ytEmbedUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-gutter-md py-gutter-sm bg-light-inverse-surface text-light-inverse-on-surface flex flex-wrap items-center justify-between gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-xs min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `material-symbols-outlined text-title-sm shrink-0 ${isRecording && !isPaused ? "text-light-error" : "text-accent-container"}`,
											"aria-hidden": "true",
											children: isRecording && !isPaused ? "fiber_manual_record" : "music_note"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-label text-label-md truncate",
											children: [activePlaylist.name, " · YouTube"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-xs shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md px-gutter-sm py-0.5 rounded-full bg-light-surface-container-lowest/15",
											children: isRecording ? isPaused ? "Dijeda" : "Merekam" : "Siap Merekam"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-label text-label-md ${(activeRoom?.privacyMode || privacyMode) === "public" ? "bg-success-container text-on-success-container" : "bg-light-surface-container-lowest/15 text-light-inverse-on-surface"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined text-body-sm",
												"aria-hidden": "true",
												children: (activeRoom?.privacyMode || privacyMode) === "public" ? "public" : "lock"
											}), (activeRoom?.privacyMode || privacyMode) === "public" ? "Publik" : "Private"]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full aspect-video bg-black",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
										ref: ytIframeRef,
										src: ytEmbedUrl,
										title: `Pemutar YouTube Karaoke: ${activePlaylist.name}`,
										allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
										allowFullScreen: true,
										onLoad: () => {
											sendYouTubeCommand(audio.speakerEnabled ? "unMute" : "mute");
											sendYouTubeCommand("setVolume", [audio.speakerVolume]);
										},
										className: "w-full h-full border-0"
									})
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-inverse-surface",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
										src: getKaraokeImage(activePlaylist.imageKey),
										alt: "Panggung karaoke hangat dengan mikrofon dan cahaya keemasan",
										fallbackIcon: "mic",
										className: "w-full aspect-video object-cover opacity-90"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "absolute top-3 left-3 inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-light-inverse-surface/80 text-light-inverse-on-surface",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `material-symbols-outlined text-body-sm ${isRecording && !isPaused ? "text-light-error" : "text-light-outline-variant"}`,
											"aria-hidden": "true",
											children: isRecording && !isPaused ? "fiber_manual_record" : "mic"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: isRecording ? isPaused ? "Dijeda" : "Merekam" : "Siap Merekam"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `absolute top-3 right-3 inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full ${(activeRoom?.privacyMode || privacyMode) === "public" ? "bg-success-container text-on-success-container" : "bg-light-inverse-surface/80 text-light-inverse-on-surface"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-body-sm",
											"aria-hidden": "true",
											children: (activeRoom?.privacyMode || privacyMode) === "public" ? "public" : "lock"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md",
											children: (activeRoom?.privacyMode || privacyMode) === "public" ? "Publik" : "Private"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 bg-black/20",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Putar lagu karaoke",
											onClick: () => {
												const next = !isPlayingStage;
												setIsPlayingStage(next);
												audio.setPlaybackActive(next);
											},
											className: "w-14 h-14 rounded-full bg-light-primary text-light-on-primary shadow-md flex items-center justify-center hover:bg-light-primary-container",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "material-symbols-outlined material-symbols-filled text-headline-lg",
												"aria-hidden": "true",
												children: isPlayingStage ? "pause" : "play_arrow"
											})
										}), showLyrics && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "px-4 py-1.5 rounded-lg bg-black/60 text-white font-body text-body-sm text-center max-w-md",
											children: activePlaylist.sampleLyrics[lyricIndex]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "absolute bottom-0 left-0 right-0 bg-light-inverse-surface/85 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex-1 h-1.5 rounded-full bg-light-surface-container-highest overflow-hidden",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "h-full bg-accent-container rounded-full transition-all",
												style: { width: `${progressPct}%` }
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-mono-sm text-light-inverse-on-surface tabular-nums",
											children: [
												formatTime(stageSeconds),
												" / ",
												formatTime(activePlaylist.durationSec)
											]
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompactAudioStatusBar, { audio })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": "Display Duet Aktif",
							className: "rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-gutter-sm min-w-0",
										children: [(() => {
											const isStageLive = Boolean(activeRoom ? activeRoom.isActive : myHostedRoom?.isActive);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `relative w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isStageLive ? "bg-emerald-500/15 dark:bg-emerald-400/15 lunea-live-badge-glow" : "bg-light-primary-container/25"}`,
												children: [isStageLive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "lunea-live-aura absolute inset-0 rounded-full bg-emerald-400/40 blur-[2px]",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined text-title-md relative ${isStageLive ? "lunea-live-icon-glow text-emerald-600 dark:text-emerald-400" : "text-light-primary dark:text-dark-primary"}`,
													"aria-hidden": "true",
													children: isStageLive ? "sensors" : "group"
												})]
											});
										})(), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
												className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
												children: ["Panggung Duet Live · ", activeRoom?.title || roomTitleInput]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
												children: "Audio langsung WebRTC Peer-to-Peer (maks. 2 penyanyi bersamaan tanpa jeda)"
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full font-label text-label-md shrink-0 ${webrtc.peerConnected ? "bg-success-container text-on-success-container" : shouldEnableWebRtcDuet ? "bg-accent-container text-on-accent-container" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-body-sm",
											"aria-hidden": "true",
											children: webrtc.peerConnected ? "graphic_eq" : shouldEnableWebRtcDuet ? "sync" : "person_add"
										}), webrtc.peerConnected ? "P2P Aktif" : webrtc.connectionState === "connecting" ? "Menghubungkan P2P" : shouldEnableWebRtcDuet ? "Menunggu Partner" : hasActiveDuetPartner ? "2/2 Terisi" : "1/2 Menunggu Tamu"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-sm min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
												avatarId: activeRoom?.hostAvatarId || user.avatarId,
												alt: activeRoom?.hostName || karaokeDisplayName,
												sizeClass: "w-11 h-11"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
													children: [activeRoom?.hostName || karaokeDisplayName, isRoomHost ? " (Kamu)" : ""]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Host Room · Bernyanyi Langsung"
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-body-sm text-light-primary dark:text-dark-primary",
													"aria-hidden": "true",
													children: "mic"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex-1 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full bg-light-primary dark:bg-dark-primary rounded-full transition-all duration-75",
														style: { width: `${Math.max(4, hostSlotLevel)}%` }
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: [hostSlotLevel, "%"]
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `rounded-lg border p-gutter-md flex flex-col gap-gutter-sm ${hasActiveDuetPartner ? "bg-light-secondary-container/35 dark:bg-dark-secondary-container/35 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60 border-dashed border-light-outline-variant dark:border-dark-outline-variant"}`,
										children: hasActiveDuetPartner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-sm min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
												avatarId: approvedDuetRequest?.avatarId || (amIApprovedPartner ? user.avatarId : "calico"),
												alt: activePartnerName || "Partner Duet",
												sizeClass: "w-11 h-11"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0 flex-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
													children: [activePartnerName || webrtc.peerName || "Partner Duet", amIApprovedPartner ? " (Kamu)" : ""]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: webrtc.peerConnected ? "Partner Duet · Suara P2P Tersambung" : "Partner Duet Disetujui (1/1)"
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-gutter-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-body-sm text-light-primary dark:text-dark-primary",
													"aria-hidden": "true",
													children: "volume_up"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex-1 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container overflow-hidden",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "h-full bg-accent rounded-full transition-all duration-75",
														style: { width: `${Math.max(4, partnerSlotLevel)}%` }
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: [partnerSlotLevel, "%"]
												})
											]
										})] }) : !isRoomHost && activeRoom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-sm justify-between h-full",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-full bg-light-primary-container/25 flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary",
														"aria-hidden": "true",
														children: "mic"
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
														children: "Slot Partner Duet (0/1)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: myDuetRequest?.status === "Menunggu" ? `Menunggu persetujuan ${activeRoom.hostName}` : myDuetRequest?.status === "Ditolak" ? "Permintaan duet sebelumnya ditolak pemilik room" : activeRoom.privacyMode === "public" && activeRoom.allowDuetRequests ? "Ajukan diri untuk bernyanyi duet di room ini" : "Room ini belum membuka permintaan duet"
													})]
												})]
											}), activeRoom.privacyMode === "public" && activeRoom.allowDuetRequests && (myDuetRequest?.status === "Menunggu" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void onCancelDuetRequest(activeRoom.id, myDuetRequest.id),
												className: "w-full min-h-[44px] px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
												children: "Menunggu Persetujuan · Batalkan"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-col gap-gutter-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: duetNoteInput,
													onChange: (e) => setDuetNoteInput(e.target.value),
													placeholder: "Sapaan singkat untuk host (opsional)...",
													maxLength: 120,
													className: "w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => void onRequestDuet(activeRoom, duetNoteInput.trim() || void 0),
													className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "front_hand"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: myDuetRequest?.status === "Ditolak" ? "Ajukan Duet Lagi" : "Ajukan Duet Bersama" })]
												})]
											}))]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-sm justify-between h-full",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-10 h-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-md text-light-on-surface-variant",
														"aria-hidden": "true",
														children: "person_add"
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
														children: "Slot Partner Duet (0/1)"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: activeRoom?.invitedPartnerName || invitedPartnerInput.trim() ? `Undangan aktif: ${activeRoom?.invitedPartnerName || invitedPartnerInput.trim()}` : myHostedRoom ? "Menunggu 1 pendengar mengajukan duet" : "Buka room publikmu atau pilih room di sebelah untuk duet"
													})]
												})]
											}), !myHostedRoom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: roomSaving,
												onClick: () => void handleSaveHostRoomSettings("public"),
												className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "sensors"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Buka Room Publik untuk Duet" })]
											})]
										})
									})]
								}),
								isRoomHost && activeRoom && pendingDuetRequests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg bg-light-secondary-container/35 dark:bg-dark-secondary-container/35 border border-light-primary/40 dark:border-dark-primary/40 p-gutter-md flex flex-col gap-gutter-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-gutter-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
											children: [
												"Permintaan Duet Masuk (",
												pendingDuetRequests.length,
												")"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
											children: "Maks. 1 tamu"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-col gap-gutter-xs",
										children: pendingDuetRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-sm min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
													avatarId: req.avatarId,
													alt: req.requesterName,
													sizeClass: "w-9 h-9"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
														children: req.requesterName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
														children: [
															req.note || "Mengajukan duet bersama",
															" · ",
															req.createdAtLabel
														]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-gutter-xs shrink-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: hasActiveDuetPartner,
													onClick: () => void onRespondDuetRequest(activeRoom.id, req.id, "Disetujui"),
													className: "min-h-[44px] px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-45",
													children: hasActiveDuetPartner ? "Slot Penuh" : "Setujui Duet"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void onRespondDuetRequest(activeRoom.id, req.id, "Ditolak"),
													className: "min-h-[44px] px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
													children: "Tolak"
												})]
											})]
										}, `stage-req-${req.id}`))
									})]
								}),
								shouldEnableWebRtcDuet && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-gutter-xs",
										children: [
											audio.micStatus !== "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => void audio.enableMic(),
												className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "mic"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Aktifkan Mic Duet" })]
											}),
											webrtc.needsAudioUnlock && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => void webrtc.unlockRemoteAudio(),
												className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "volume_up"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Dengar Suara Partner" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: webrtc.toggleRemoteMute,
												className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: webrtc.isRemoteMuted ? "volume_off" : "hearing"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: webrtc.isRemoteMuted ? "Suara Partner Mati" : "Bisukan Partner" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: webrtc.reconnectDuet,
												className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "material-symbols-outlined text-title-sm",
													"aria-hidden": "true",
													children: "refresh"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sinkron P2P" })]
											})
										]
									}), (isRoomHost || amIApprovedPartner) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleEndActiveDuet(),
										className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "material-symbols-outlined text-title-sm",
											"aria-hidden": "true",
											children: "call_end"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isRoomHost ? "Akhiri Duet" : "Keluar Duet" })]
									})]
								}),
								webrtc.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-body text-body-sm text-light-error",
									role: "status",
									children: webrtc.error
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: rightPanelRef,
						className: "lg:col-span-5 flex flex-col",
						children: [(() => {
							const visibleTabs = isRoomHost ? [
								{
									id: "room",
									icon: "meeting_room",
									label: "Room",
									badge: pendingDuetRequests.length
								},
								{
									id: "mixer",
									icon: "equalizer",
									label: "Mixer",
									badge: 0
								},
								{
									id: "pengaturan",
									icon: "tune",
									label: "Atur",
									badge: 0
								},
								{
									id: "musik",
									icon: "library_music",
									label: "Musik",
									badge: 0
								},
								{
									id: "live",
									icon: "sensors",
									label: "Live",
									badge: publicLiveRooms.length,
									isLivePulse: publicLiveRooms.length > 0
								}
							] : [
								{
									id: "room",
									icon: "meeting_room",
									label: "Room",
									badge: 0
								},
								{
									id: "mixer",
									icon: "equalizer",
									label: "Mixer",
									badge: 0
								},
								{
									id: "live",
									icon: "sensors",
									label: "Live",
									badge: publicLiveRooms.length,
									isLivePulse: publicLiveRooms.length > 0
								}
							];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								role: "tablist",
								"aria-label": "Menu Karaoke Room",
								className: `grid ${visibleTabs.length === 3 ? "grid-cols-3" : "grid-cols-5"} gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container`,
								children: visibleTabs.map((tab) => {
									const selected = activeMenuTab === tab.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "tab",
										"aria-selected": selected,
										"aria-expanded": selected,
										"aria-label": tab.badge > 0 ? `${tab.label} (${tab.badge})` : tab.label,
										title: tab.badge > 0 ? `${tab.label} (${tab.badge})` : tab.label,
										onClick: () => selectMenuTab(activeMenuTab === tab.id ? null : tab.id),
										className: `relative min-h-[44px] py-gutter-xs px-gutter-xs rounded-full transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${selected ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
										children: [
											tab.isLivePulse ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "relative inline-flex items-center justify-center",
												"aria-hidden": "true",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `material-symbols-outlined ${tab.id === "live" ? "text-title-lg" : "text-title-md"} relative lunea-live-icon-glow ${selected ? "text-emerald-200 dark:text-emerald-800" : "text-emerald-600 dark:text-emerald-400"}`,
													children: tab.icon
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `material-symbols-outlined ${tab.id === "live" ? "text-title-lg" : "text-title-md"}`,
												"aria-hidden": "true",
												children: tab.icon
											}),
											tab.id !== "live" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-label text-label-sm sm:text-label-md whitespace-nowrap",
												children: tab.label
											}),
											tab.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `px-1.5 py-0.5 rounded-full font-label text-label-sm tabular-nums leading-none ${tab.id === "live" ? "absolute top-1.5 right-2.5" : ""} ${selected ? "bg-light-on-primary/20 text-light-on-primary dark:bg-dark-on-primary/20 dark:text-dark-on-primary" : "bg-accent-container text-on-accent-container"}`,
												children: tab.badge
											})
										]
									}, tab.id);
								})
							});
						})(), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": !menuExpanded,
							className: `grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuExpanded ? "grid-rows-[1fr] opacity-100 translate-y-0" : "grid-rows-[0fr] opacity-0 -translate-y-3 pointer-events-none"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-hidden",
								children: renderedMenuTab && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `pt-gutter-md flex flex-col gap-gutter-md transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${menuExpanded ? "translate-y-0" : "-translate-y-3"}`,
									children: [
										renderedMenuTab === "room" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
												"aria-label": "Informasi Room Karaoke Aktif",
												className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-gutter-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
															className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
															children: activeRoom?.title || roomTitleInput
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
															children: [
																"Host: ",
																activeRoom?.hostName || karaokeDisplayName,
																" · ",
																activePlaylist?.name || activeRoom?.songTitle || "Lagu Pilihan"
															]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-label text-label-md px-gutter-sm py-0.5 rounded-full shrink-0 ${(activeRoom?.privacyMode || privacyMode) === "public" ? "bg-success-container text-on-success-container" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
														children: (activeRoom?.privacyMode || privacyMode) === "public" ? "Publik" : "Private"
													})]
												}), isRoomHost ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-gutter-xs pt-gutter-xs",
													children: [!myHostedRoom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: roomSaving,
														onClick: () => void handleSaveHostRoomSettings("public"),
														className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-title-sm",
															"aria-hidden": "true",
															children: "sensors"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Buka Room Publik Saya" })]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => selectMenuTab("pengaturan"),
														className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "material-symbols-outlined text-title-sm",
															"aria-hidden": "true",
															children: "tune"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kelola Room" })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => selectMenuTab("live"),
														className: "min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "relative inline-flex items-center justify-center",
															"aria-hidden": "true",
															children: [publicLiveRooms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/40 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `material-symbols-outlined text-title-sm relative ${publicLiveRooms.length > 0 ? "lunea-live-icon-glow text-emerald-600 dark:text-emerald-400" : ""}`,
																children: "sensors"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															"Lihat Room Live (",
															publicLiveRooms.length,
															")"
														] })]
													})]
												}) : activeRoom ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-col gap-gutter-sm pt-gutter-xs",
													children: [amIApprovedPartner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-gutter-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container font-label text-label-md",
															children: "Kamu partner duet aktif di room ini"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => void handleEndActiveDuet(),
															className: "min-h-[44px] px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
															children: "Keluar Duet"
														})]
													}) : myDuetRequest?.status === "Menunggu" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => void onCancelDuetRequest(activeRoom.id, myDuetRequest.id),
														className: "w-full min-h-[44px] px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
														children: "Menunggu Persetujuan · Batalkan"
													}) : activeRoom.privacyMode === "public" && activeRoom.allowDuetRequests && !hasActiveDuetPartner ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-col gap-gutter-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: duetNoteInput,
															onChange: (e) => setDuetNoteInput(e.target.value),
															placeholder: "Sapaan singkat untuk host saat ajukan duet (opsional)...",
															maxLength: 120,
															className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => void onRequestDuet(activeRoom, duetNoteInput.trim() || void 0),
															className: "w-full min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-sm",
																"aria-hidden": "true",
																children: "front_hand"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: myDuetRequest?.status === "Ditolak" ? "Ajukan Duet Lagi" : "Ajukan Duet Bersama" })]
														})]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: hasActiveDuetPartner ? "Slot duet di room ini sudah terisi (1/1)." : "Room ini sedang tidak membuka permintaan duet."
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-gutter-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => onSelectRoom(myHostedRoom?.id || null),
															className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-sm",
																"aria-hidden": "true",
																children: "home"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kembali ke Room Saya" })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => selectMenuTab("live"),
															className: "min-h-[40px] inline-flex items-center gap-1.5 px-gutter-md rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "relative inline-flex items-center justify-center",
																"aria-hidden": "true",
																children: [publicLiveRooms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/40 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: `material-symbols-outlined text-title-sm relative ${publicLiveRooms.length > 0 ? "lunea-live-icon-glow text-emerald-600 dark:text-emerald-400" : ""}`,
																	children: "sensors"
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cari Room Live Lain" })]
														})]
													})]
												}) : null]
											}), isRoomHost && activeRoom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
												"aria-label": "Permintaan Duet Masuk",
												className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
															className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
															children: "Antrean Tamu Duet"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant",
															children: hasActiveDuetPartner ? "1/1 Slot Terisi" : "0/1 Slot Kosong"
														})]
													}),
													hasActiveDuetPartner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "rounded-md bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-body text-body-sm truncate",
															children: [
																"Sedang berduet dengan ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: activePartnerName }),
																" (maks. 1 tamu)."
															]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => void handleEndActiveDuet(),
															className: "px-gutter-sm py-1 rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-md shrink-0",
															children: "Akhiri"
														})]
													}),
													pendingDuetRequests.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: "Belum ada pendengar yang meminta naik ke panggung duet saat ini."
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "flex flex-col gap-gutter-xs",
														children: pendingDuetRequests.map((req) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center gap-gutter-sm min-w-0",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
																	avatarId: req.avatarId,
																	alt: req.requesterName,
																	sizeClass: "w-9 h-9"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0 flex-1",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
																		children: req.requesterName
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																		className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																		children: [
																			req.note || "Ingin bernyanyi duet bersamamu",
																			" · ",
																			req.createdAtLabel
																		]
																	})]
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center gap-gutter-xs",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	disabled: hasActiveDuetPartner,
																	onClick: () => void onRespondDuetRequest(activeRoom.id, req.id, "Disetujui"),
																	className: "flex-1 min-h-[44px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-45",
																	children: hasActiveDuetPartner ? "Slot Duet Penuh (1/1)" : "Setujui Duet"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => void onRespondDuetRequest(activeRoom.id, req.id, "Ditolak"),
																	className: "min-h-[44px] px-gutter-md rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
																	children: "Tolak"
																})]
															})]
														}, req.id))
													})
												]
											})]
										}),
										renderedMenuTab === "pengaturan" && isRoomHost && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
												"aria-label": "Pengaturan Room & Duet Karaoke",
												className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
																className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																children: "Pengaturan Room & Duet (Maks. 1 Tamu)"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																children: "Atur room publik untuk menerima permintaan duet atau mengundang 1 pengguna lainnya"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `font-label text-label-md px-gutter-sm py-0.5 rounded-full shrink-0 ${privacyMode === "public" ? "bg-success-container text-on-success-container" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`,
															children: privacyMode === "public" ? "Publik · Terbuka" : "Private"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-2 gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															"aria-pressed": privacyMode === "public",
															onClick: () => {
																setPrivacyMode("public");
																if (myHostedRoom) handleSaveHostRoomSettings("public");
															},
															className: `min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full transition-colors ${privacyMode === "public" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "public"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-label-lg",
																children: "Publik"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															"aria-pressed": privacyMode === "private",
															onClick: () => {
																setPrivacyMode("private");
																if (myHostedRoom) handleSaveHostRoomSettings("private");
															},
															className: `min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full transition-colors ${privacyMode === "private" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "lock"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-label-lg",
																children: "Private"
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex flex-col gap-gutter-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																children: "Judul Room Karaoke"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: roomTitleInput,
																onChange: (e) => setRoomTitleInput(e.target.value),
																placeholder: "Contoh: Karaoke Malam Santai",
																maxLength: 80,
																className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex flex-col gap-gutter-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
																children: "Undang 1 Pengguna Lainnya"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: invitedPartnerInput,
																onChange: (e) => setInvitedPartnerInput(e.target.value),
																placeholder: "Masukkan 1 nama / alias partner",
																maxLength: 40,
																className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
															})]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
																children: "Terima permintaan duet dari pendengar"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																children: "Dibatasi maksimal 1 pengguna duet aktif agar audio tetap sinkron"
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															disabled: privacyMode === "private",
															checked: privacyMode === "public" && allowDuetRequests,
															onChange: (e) => setAllowDuetRequests(e.target.checked),
															className: "w-5 h-5 rounded-sm border-light-outline text-light-primary focus:ring-light-primary disabled:opacity-40"
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-body text-body-md text-light-on-surface dark:text-dark-on-surface",
															children: "Tampilkan Lirik Otomatis di Panggung"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: showLyrics,
															onChange: (e) => setShowLyrics(e.target.checked),
															className: "w-5 h-5 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
														})]
													}),
													roomFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-body-sm text-on-success-container bg-success-container px-gutter-md py-gutter-sm rounded-md",
														role: "status",
														children: roomFeedback
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: roomSaving,
															onClick: () => void handleSaveHostRoomSettings(),
															className: "flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: myHostedRoom ? "save" : "sensors"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: roomSaving ? "Menyimpan..." : myHostedRoom ? "Perbarui Pengaturan Room" : "Buka Room Karaoke Duet" })]
														}), myHostedRoom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => void onDeleteRoom(myHostedRoom.id),
															className: "min-h-[44px] inline-flex items-center justify-center gap-1 px-gutter-md rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-sm",
																"aria-hidden": "true",
																children: "close"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tutup Room" })]
														})]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AudioSoundSystemPanel, {
												audio,
												mode: "karaoke"
											})]
										}),
										renderedMenuTab === "mixer" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DigitalSoundMixerPanel, {
											audio,
											mode: "karaoke",
											compact: true
										}),
										renderedMenuTab === "musik" && isRoomHost && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-gutter-md",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
													"aria-label": "Playlist Musik Karaoke",
													className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
																className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																children: "Playlist Musik"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
																children: [displayedPlaylists.length, " playlist"]
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlaylistSearchFilterBar, {
															searchQuery: playlistSearchQuery,
															onSearchChange: setPlaylistSearchQuery,
															visibilityFilter: playlistTab,
															onVisibilityChange: setPlaylistTab,
															counts: playlistCounts,
															placeholder: "Cari playlist musik, lagu, atau YouTube...",
															ariaLabel: "Filter pencarian playlist musik karaoke"
														}),
														displayedPlaylists.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-sm",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary",
																	"aria-hidden": "true",
																	children: "music_off"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																	children: "Tidak ada playlist musik yang cocok"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: "Ubah kata kunci pencarian atau pilih kategori Playlist Pribadi / Publik lainnya."
																}),
																hasPlaylistFilter && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => {
																		setPlaylistSearchQuery("");
																		setPlaylistTab("all");
																	},
																	className: "min-h-[40px] px-gutter-md py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md",
																	children: "Reset Filter"
																})
															]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "flex flex-col gap-gutter-sm",
															children: displayedPlaylists.map((pl) => {
																const isCurrent = activePlaylist?.id === pl.id;
																const isMine = pl.ownerId === userUid || pl.ownerId === "me";
																const ytThumb = getYouTubeThumbnailUrl(pl.youtubeVideoId, pl.youtubeUrl);
																return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: `w-full rounded-lg border p-gutter-md flex items-center justify-between gap-gutter-sm transition-colors ${isCurrent ? "bg-light-secondary-container/40 dark:bg-dark-secondary-container/40 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container"}`,
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => {
																			setSelectedPlaylist(pl);
																			setStageSeconds(0);
																			const hasYt = Boolean(pl.youtubeVideoId);
																			setIsPlayingStage(!hasYt);
																			audio.setPlaybackActive(!hasYt);
																		},
																		className: "flex-1 flex items-center gap-gutter-md min-w-0 text-left",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResilientImage, {
																			src: ytThumb || getKaraokeImage(pl.imageKey),
																			alt: pl.name,
																			fallbackIcon: "music_note",
																			className: "w-12 h-12 rounded-md object-cover shrink-0"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "min-w-0",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																				className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate",
																				children: pl.name
																			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																				className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																				children: [
																					pl.visibility === "publik" ? "Publik" : "Pribadi",
																					pl.visibility === "publik" && pl.ownerLabel ? ` · Oleh ${pl.ownerLabel}` : "",
																					pl.youtubeVideoId ? " · YouTube" : "",
																					" · ",
																					pl.songsCountLabel
																				]
																			})]
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "flex items-center gap-1 shrink-0",
																		children: [isMine && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			"aria-label": pl.visibility === "publik" ? "Ubah ke pribadi" : "Bagikan ke publik",
																			onClick: () => void onTogglePlaylistVisibility(pl.id, pl.visibility === "publik" ? "saya" : "publik"),
																			className: "w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined text-title-md",
																				"aria-hidden": "true",
																				children: pl.visibility === "publik" ? "public" : "lock"
																			})
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			"aria-label": `Hapus ${pl.name}`,
																			onClick: () => void onDeletePlaylist(pl.id),
																			className: "w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container/40",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined text-title-md",
																				"aria-hidden": "true",
																				children: "delete"
																			})
																		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																			type: "button",
																			"aria-label": `Putar ${pl.name}`,
																			onClick: () => {
																				const hasYt = Boolean(pl.youtubeVideoId);
																				const nextPlaying = isCurrent ? !isPlayingStage : true;
																				setSelectedPlaylist(pl);
																				setStageSeconds(0);
																				setIsPlayingStage(nextPlaying);
																				audio.setPlaybackActive(nextPlaying && !hasYt);
																				if (hasYt && isCurrent) sendYouTubeCommand(nextPlaying ? "playVideo" : "pauseVideo");
																			},
																			className: "w-9 h-9 rounded-full flex items-center justify-center text-light-primary dark:text-dark-primary",
																			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																				className: "material-symbols-outlined",
																				"aria-hidden": "true",
																				children: isCurrent && isPlayingStage ? "pause" : "play_arrow"
																			})
																		})]
																	})]
																}, pl.id);
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-col gap-gutter-sm pt-gutter-xs",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setShowAddModal(true),
																className: "w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "add"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-label text-label-lg",
																	children: "Tambah Playlist"
																})]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	setIsPlayingStage(true);
																	audio.setPlaybackActive(!isYouTubeTrack);
																	if (isYouTubeTrack) sendYouTubeCommand("playVideo");
																	if (!isRecording) startRecording();
																},
																className: "w-full min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: "mic"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-label text-label-lg",
																	children: "Mulai Karaoke"
																})]
															})]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
													"aria-label": "Musik Penenang Hati",
													className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-gutter-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container flex items-center justify-center shrink-0",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary",
																"aria-hidden": "true",
																children: "spa"
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
															className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
															children: "Musik Penenang Hati"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
															children: "Pilih suara alam & melodi lembut untuk menemani waktu tenangmu"
														})] })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs",
														children: SOUNDSCAPE_PRESETS.map((preset) => {
															const isActive = activeSoundscape === preset.id;
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	if (!soundscapeRef.current) soundscapeRef.current = new CalmingSoundscapeEngine();
																	soundscapeRef.current.setVolume(audio.speakerEnabled ? audio.speakerVolume : 0);
																	if (isActive) {
																		soundscapeRef.current.stop();
																		setActiveSoundscape(null);
																	} else {
																		soundscapeRef.current.start(preset.id);
																		setActiveSoundscape(preset.id);
																	}
																},
																className: `rounded-lg border p-gutter-sm flex items-center justify-between gap-gutter-sm text-left transition-colors ${isActive ? "bg-light-secondary-container/50 dark:bg-dark-secondary-container/50 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
																		children: preset.title
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																		className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																		children: preset.moodLabel
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary shrink-0",
																	"aria-hidden": "true",
																	children: isActive ? "pause_circle" : "play_circle"
																})]
															}, preset.id);
														})
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
													"aria-label": "Perekam Karaoke",
													className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-md shadow-sm",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center gap-gutter-sm",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																	className: "w-10 h-10 rounded-full bg-accent-container flex items-center justify-center shrink-0",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "material-symbols-outlined material-symbols-filled text-title-lg text-on-accent-container",
																		"aria-hidden": "true",
																		children: "mic"
																	})
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
																	className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
																	children: "Rekam Suara Karaoke"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																	className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																	children: "Tersimpan sementara selama di halaman ini"
																})] })]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums px-gutter-sm py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high",
																children: formatTime(recSeconds)
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	if (isRecording) stopRecording();
																	else startRecording();
																},
																className: `flex-1 min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full shadow-sm transition-colors ${isRecording ? "bg-light-error-container text-light-on-error-container" : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container"}`,
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-md",
																	"aria-hidden": "true",
																	children: isRecording ? "stop_circle" : "fiber_manual_record"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-label text-label-lg",
																	children: isRecording ? "Berhenti Rekam" : "Mulai Rekam"
																})]
															}), isRecording && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																"aria-label": "Jeda rekaman",
																onClick: togglePauseRecording,
																className: "w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface flex items-center justify-center",
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "material-symbols-outlined text-title-lg",
																	"aria-hidden": "true",
																	children: isPaused ? "play_arrow" : "pause"
																})
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface",
																children: "Rekaman Sementara"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
																children: [takes.length, " rekaman"]
															})]
														}),
														downloadFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "rounded-md bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex items-center gap-gutter-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "material-symbols-outlined text-title-md",
																"aria-hidden": "true",
																children: "check_circle"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-body text-body-sm",
																children: downloadFeedback
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "flex flex-col gap-gutter-sm",
															children: takes.map((take) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
																className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-sm min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		"aria-label": "Putar rekaman sementara",
																		onClick: () => togglePlayTake(take),
																		className: "w-10 h-10 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0 hover:bg-light-primary-container hover:text-light-on-primary transition-colors",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined material-symbols-filled text-title-lg",
																			"aria-hidden": "true",
																			children: playingTakeId === take.id ? "pause" : "play_arrow"
																		})
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
																			className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
																			children: take.title
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums",
																			children: [take.durationLabel, " · Sementara"]
																		})]
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-xs shrink-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => handleDownloadTake(take),
																		className: "inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors min-h-[36px]",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-title-md",
																			"aria-hidden": "true",
																			children: "download"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "font-label text-label-md",
																			children: "Unduh"
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		"aria-label": "Hapus rekaman sementara",
																		onClick: () => setTakes((prev) => prev.filter((t) => t.id !== take.id)),
																		className: "w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container flex items-center justify-center",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "material-symbols-outlined text-title-md",
																			"aria-hidden": "true",
																			children: "delete"
																		})
																	})]
																})]
															}, take.id))
														})
													]
												})
											]
										}),
										renderedMenuTab === "live" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
											"aria-label": "Room Karaoke Publik Live",
											className: "rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
														className: "font-title text-title-md text-light-on-surface dark:text-dark-on-surface",
														children: "Pengguna Sedang Live Karaoke"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
														children: "Pilih room karaoke publik yang sedang live untuk bergabung atau berduet"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/15 font-label text-label-md text-emerald-700 dark:text-emerald-300 shrink-0 ${publicLiveRooms.length > 0 ? "lunea-live-badge-glow" : ""}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "relative inline-flex items-center justify-center",
														"aria-hidden": "true",
														children: [publicLiveRooms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `material-symbols-outlined text-title-sm relative ${publicLiveRooms.length > 0 ? "lunea-live-icon-glow text-emerald-600 dark:text-emerald-300" : ""}`,
															children: "sensors"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [publicLiveRooms.length, " Live"] })]
												})]
											}), publicLiveRooms.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-center flex flex-col items-center gap-gutter-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
													children: "Belum ada pengguna yang sedang live membuka room karaoke publik saat ini."
												}), isRoomHost && !myHostedRoom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: roomSaving,
													onClick: () => void handleSaveHostRoomSettings("public"),
													className: "min-h-[40px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "material-symbols-outlined text-title-sm",
														"aria-hidden": "true",
														children: "sensors"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mulai Live Room Publik" })]
												})]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-col gap-gutter-sm",
												children: publicLiveRooms.map((room) => {
													const isMine = room.hostId === userUid || Boolean(room.isMine);
													const isSelected = activeRoom?.id === room.id;
													const reqForRoom = duetRequests.find((r) => r.roomId === room.id && r.requesterId === userUid);
													const slotOccupied = Boolean(room.activePartnerId && room.activePartnerId !== userUid);
													const isInvitedUser = Boolean(room.invitedPartnerName && (room.invitedPartnerName.toLowerCase() === karaokeDisplayName.toLowerCase() || room.invitedPartnerName.toLowerCase() === user.username.toLowerCase()));
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
														className: `rounded-lg border p-gutter-sm flex flex-col gap-gutter-sm transition-colors ${isSelected ? "bg-light-secondary-container/35 dark:bg-dark-secondary-container/35 border-light-primary dark:border-dark-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant"}`,
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-gutter-sm",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																	className: "flex items-center gap-gutter-sm min-w-0",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "relative shrink-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarBadge, {
																			avatarId: room.hostAvatarId,
																			alt: room.hostName,
																			sizeClass: "w-10 h-10"
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																			className: "absolute -top-0.5 -right-0.5 flex h-3 w-3",
																			"aria-hidden": "true",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-light-surface-container-lowest dark:border-dark-surface-container animate-pulse" })]
																		})]
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																		className: "min-w-0",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																			className: "flex items-center gap-gutter-xs flex-wrap",
																			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																				className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 dark:bg-emerald-400/20 font-label text-label-sm text-emerald-700 dark:text-emerald-300 lunea-live-badge-glow",
																				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																					className: "relative inline-flex items-center justify-center",
																					"aria-hidden": "true",
																					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "lunea-live-aura absolute -inset-1 rounded-full bg-emerald-400/45 blur-[2px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																						className: "material-symbols-outlined text-[14px] relative lunea-live-icon-glow text-emerald-600 dark:text-emerald-300",
																						children: "sensors"
																					})]
																				}), "LIVE"]
																			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
																				className: "font-title text-body-md text-light-on-surface dark:text-dark-on-surface truncate",
																				children: room.title
																			})]
																		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																			className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate",
																			children: [
																				"Host: ",
																				room.hostName,
																				isMine ? " (Kamu)" : "",
																				" · ",
																				room.songTitle,
																				" · ",
																				room.listenersCount,
																				" pendengar"
																			]
																		})]
																	})]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0",
																	children: room.activePartnerName ? "2/2 Duet" : "1/2 Terbuka"
																})]
															}),
															room.activePartnerName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-body text-label-sm text-on-success-container bg-success-container/70 px-gutter-sm py-1 rounded-md",
																children: ["Sedang duet bersama: ", room.activePartnerName]
															}),
															!isMine && isInvitedUser && !room.activePartnerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-body text-label-sm text-light-primary dark:text-dark-primary",
																children: "Kamu diundang khusus oleh host untuk berduet di room ini."
															}),
															!isMine && reqForRoom?.status === "Ditolak" && !room.activePartnerId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant",
																children: "Permintaan duet sebelumnya ditolak pemilik room."
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex flex-wrap items-center gap-gutter-xs",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => {
																		onSelectRoom(room.id);
																		if (room.playlistId) {
																			const matchedPl = playlists.find((p) => p.id === room.playlistId);
																			if (matchedPl) setSelectedPlaylist(matchedPl);
																		}
																	},
																	className: "min-h-[44px] px-gutter-md rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md",
																	children: isSelected ? "Sedang Masuk" : "Dengarkan Room"
																}), !isMine && room.allowDuetRequests && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: reqForRoom?.status === "Menunggu" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => void onCancelDuetRequest(room.id, reqForRoom.id),
																	className: "min-h-[44px] px-gutter-md rounded-full bg-accent-container text-on-accent-container font-label text-label-md",
																	children: "Menunggu · Batalkan"
																}) : reqForRoom?.status === "Disetujui" || room.activePartnerId === userUid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																	type: "button",
																	onClick: () => onSelectRoom(room.id),
																	className: "min-h-[44px] px-gutter-md rounded-full bg-success-container text-on-success-container font-label text-label-md",
																	children: "Disetujui · Duet P2P"
																}) : slotOccupied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-label text-label-md text-light-on-surface-variant px-gutter-sm",
																	children: "Slot Duet Terisi (1/1)"
																}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => {
																		onSelectRoom(room.id);
																		if (room.playlistId) {
																			const matchedPl = playlists.find((p) => p.id === room.playlistId);
																			if (matchedPl) setSelectedPlaylist(matchedPl);
																		}
																		onRequestDuet(room, duetNoteInput.trim() || void 0);
																	},
																	className: "min-h-[44px] inline-flex items-center gap-1 px-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																		className: "material-symbols-outlined text-title-sm",
																		"aria-hidden": "true",
																		children: "front_hand"
																	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reqForRoom?.status === "Ditolak" ? "Ajukan Duet Lagi" : "Ajukan Duet" })]
																}) })]
															})
														]
													}, room.id);
												})
											})]
										})
									]
								}, renderedMenuTab)
							})
						})]
					})]
				})
			}),
			showAddModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-40 bg-light-inverse-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface",
								children: "Tambah Playlist"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Tutup",
								onClick: () => setShowAddModal(false),
								className: "w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "material-symbols-outlined text-title-md",
									"aria-hidden": "true",
									children: "close"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
									children: "Link YouTube (Opsional)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: newPlaylistYtUrl,
									onChange: (e) => setNewPlaylistYtUrl(e.target.value),
									placeholder: "https://www.youtube.com/watch?v=...",
									className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
								}),
								newPlaylistYtUrl.trim() && !parseYouTubeLink(newPlaylistYtUrl) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-body text-body-sm text-light-error",
									children: "Tautan YouTube belum valid (gunakan youtube.com atau youtu.be)."
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Nama Playlist"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: newPlaylistName,
								onChange: (e) => setNewPlaylistName(e.target.value),
								placeholder: "Contoh: Lagu Akustik Favorit",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Jumlah Lagu / Keterangan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: newPlaylistCount,
								onChange: (e) => setNewPlaylistCount(e.target.value),
								placeholder: "Contoh: 15 lagu atau 1 lagu · YouTube",
								className: "w-full rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-gutter-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-label text-label-md text-light-on-surface dark:text-dark-on-surface",
								children: "Visibilitas Playlist"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-gutter-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setNewPlaylistVisibility("saya"),
									className: `min-h-[40px] rounded-full font-label text-label-md transition-colors ${newPlaylistVisibility === "saya" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
									children: "Playlist Pribadi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setNewPlaylistVisibility("publik"),
									className: `min-h-[40px] rounded-full font-label text-label-md transition-colors ${newPlaylistVisibility === "publik" ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"}`,
									children: "Playlist Publik"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: Boolean(newPlaylistYtUrl.trim() && !parseYouTubeLink(newPlaylistYtUrl)),
							onClick: () => void handleSavePlaylist(),
							className: "w-full min-h-[44px] py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50",
							children: "Simpan Playlist"
						})
					]
				})
			})
		]
	});
}
export { KaraokeScreen };
