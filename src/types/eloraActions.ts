import type { AvatarId, ChristmasEffectStyle, ScheduleCategory, ScreenId, StaffRole } from './lunea';
import type { SoundscapePresetId } from '../lib/soundscapeEngine';

export type EloraVoiceName = 'Zephyr' | 'Kore';

export type EloraAppAction =
  | {
      name: 'navigate_to_screen';
      args: {
        screen: ScreenId;
        tantanganTab?: 'tantangan' | 'polling';
        reason?: string;
      };
    }
  | {
      name: 'customize_app_settings';
      args: {
        theme?: 'dark' | 'light' | 'toggle';
        notifDaily?: boolean;
        notifCommunity?: boolean;
        displayName?: string;
        bio?: string;
        avatarId?: AvatarId;
        birthDate?: string;
        postAlias?: string;
        podcastAlias?: string;
        karaokeAlias?: string;
        eloraVoice?: EloraVoiceName;
        patientListeningMode?: boolean;
        christmasEnabled?: boolean;
        christmasEffectStyle?: ChristmasEffectStyle;
      };
    }
  | {
      name: 'create_personal_schedule';
      args: {
        title: string;
        date: string;
        time?: string;
        category?: ScheduleCategory;
        note?: string;
        remindDaysBefore?: 0 | 1 | 3;
      };
    }
  | {
      name: 'control_calm_tools';
      args: {
        action: 'open_calm_tools' | 'play_soundscape' | 'stop_soundscape' | 'open_breathing';
        soundscapePreset?: SoundscapePresetId;
      };
    };

export interface EloraRichContextSnapshot {
  userBio?: string;
  recentDiaries?: Array<{ title: string; mood?: string }>;
  availablePets?: Array<{
    name: string;
    category?: string;
    meta: string;
    location: string;
    feeLabel: string;
    description: string;
  }>;
  petshopProducts?: Array<{
    name: string;
    category: string;
    petCategory: string;
    priceIdr: number;
    description: string;
  }>;
  livePodcasts?: Array<{
    title: string;
    hostName: string;
    category: string;
    isLive: boolean;
    listenersCount: number;
    allowGuestRequests?: boolean;
  }>;
  karaokeOptions?: Array<{
    name: string;
    songsCountLabel: string;
    isRoom?: boolean;
    hostName?: string;
  }>;
  communityPeers?: Array<{
    displayName: string;
    roleHint: string;
    topicHint?: string;
    isOnline?: boolean;
  }>;
}

export interface EloraAppContextPayload {
  currentScreen?: ScreenId;
  isDark?: boolean;
  userRole?: 'user' | 'admin';
  staffRole?: StaffRole;
  voiceName?: EloraVoiceName;
  patientListeningMode?: boolean;
  notifDaily?: boolean;
  notifCommunity?: boolean;
  todayDate?: string;
  richContext?: EloraRichContextSnapshot;
}

export interface EloraHomeChatTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface EloraCompanionController {
  sessionState: 'idle' | 'connecting' | 'active';
  isSpeaking: boolean;
  voiceLevel: number;
  micReady: boolean;
  micDeniedNotice: string | null;
  isMicMuted: boolean;
  micLevel: number;
  liveInputTranscript: string;
  liveOutputTranscript: string;
  turns: EloraHomeChatTurn[];
  voiceError: string | null;
  lastActionNotice: string | null;
  activeSoundscape: SoundscapePresetId | null;
  primeAudioFromGesture: () => void;
  activateFromHome: () => void;
  stop: () => void;
  toggleMicMute: () => void;
  sendText: (text: string) => void;
  stopSoundscape: () => void;
}
