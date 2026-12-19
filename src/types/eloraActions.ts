import type {
  AvatarId,
  ChristmasEffectStyle,
  DiaryEntryType,
  FavoriteLocationCategory,
  MoodCategoryId,
  ScheduleCategory,
  ScreenId,
  StaffRole,
  TravelMode,
} from './lunea';
import type { MutableRefObject } from 'react';
import type { EloraVoiceFrame } from '../lib/eloraLipSync';
import type { SoundscapePresetId } from '../lib/soundscapeEngine';

export type EloraVoiceName = 'Zephyr' | 'Kore';

export type EloraFeatureCommandId =
  | 'open_global_settings'
  | 'open_bluetooth_settings'
  | 'activate_gps'
  | 'activate_compass'
  | 'toggle_wake_lock'
  | 'open_diary_tab'
  | 'open_diary_new'
  | 'open_diary_ide'
  | 'open_favorite_composer'
  | 'open_profile_calendar'
  | 'open_profile_music'
  | 'open_profile_account'
  | 'open_profile_notifications'
  | 'open_admin_map_settings'
  | 'open_beranda_post';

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
        globalWakeLock?: boolean;
        preferredTravelMode?: TravelMode;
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
      name: 'create_diary_entry';
      args: {
        title: string;
        content: string;
        entryType?: DiaryEntryType;
        visibility?: 'pribadi' | 'publik';
        mood?: MoodCategoryId;
      };
    }
  | {
      name: 'control_calm_tools';
      args: {
        action: 'open_calm_tools' | 'play_soundscape' | 'stop_soundscape' | 'open_breathing';
        soundscapePreset?: SoundscapePresetId;
      };
    }
  | {
      name: 'trigger_app_feature';
      args: {
        feature: EloraFeatureCommandId;
        subTab?: string;
        enable?: boolean;
        label?: string;
      };
    }
  | {
      name: 'map_navigate_or_save';
      args: {
        id?: string;
        title: string;
        address: string;
        lat: number;
        lng: number;
        travelMode?: TravelMode;
        startNavigation?: boolean;
        saveForOthers?: boolean;
        category?: FavoriteLocationCategory;
        description?: string;
      };
    }
  | {
      name: 'add_karaoke_playlist';
      args: {
        id?: string;
        name: string;
        songsCountLabel: string;
        visibility: 'saya' | 'publik';
        youtubeUrl: string;
        youtubeVideoId: string;
        imageKey?: 'stage' | 'sunset' | 'lake' | 'flowers';
        openKaraoke?: boolean;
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
  customKaraokePlaylists?: Array<{
    id: string;
    name: string;
    visibility: 'saya' | 'publik';
    youtubeVideoId?: string;
  }>;
  communityPeers?: Array<{
    displayName: string;
    roleHint: string;
    topicHint?: string;
    isOnline?: boolean;
  }>;
}

export interface EloraAppContextPayload {
  userId?: string;
  currentScreen?: ScreenId;
  isDark?: boolean;
  userRole?: 'user' | 'admin';
  staffRole?: StaffRole;
  voiceName?: EloraVoiceName;
  patientListeningMode?: boolean;
  notifDaily?: boolean;
  notifCommunity?: boolean;
  globalWakeLock?: boolean;
  preferredTravelMode?: TravelMode;
  bluetoothDeviceName?: string | null;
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
  voiceFrameRef?: MutableRefObject<EloraVoiceFrame>;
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
