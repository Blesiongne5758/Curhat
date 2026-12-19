export type ScreenId =
  | 'welcome'
  | 'register'
  | 'beranda'
  | 'elora'
  | 'diary'
  | 'tantangan'
  | 'karaoke'
  | 'podcast'
  | 'pets'
  | 'petshop'
  | 'vendor'
  | 'peta'
  | 'profil'
  | 'admin';

export type AvatarId = 'cat' | 'calico' | 'paw' | 'milo';

export type StaffRole = 'vendor_petshop' | 'marketing' | 'keuangan';

export interface StaffAccount {
  id: string;
  username: string;
  displayName: string;
  divisionName: string;
  role: StaffRole;
  isActive: boolean;
  createdAtLabel: string;
  lastLoginLabel?: string;
  notes?: string;
}

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarId: AvatarId;
  kindnessPoints: number;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  role: 'user' | 'admin';
  staffRole?: StaffRole;
  staffAccountId?: string;
  divisionName?: string;
  email?: string | null;
  birthDate?: string;
  isCloudSynced?: boolean;
  notifDaily?: boolean;
  notifCommunity?: boolean;
  podcastAlias?: string;
  karaokeAlias?: string;
  postAlias?: string;
}

export interface AdminUserEntry {
  uid: string;
  displayName: string;
  username: string;
  points: number;
  status: string;
  isOnline?: boolean;
  currentScreen?: string;
  lastSeenLabel?: string;
  podcastAlias?: string;
  karaokeAlias?: string;
  postAlias?: string;
}

export interface LiveVisitorEntry {
  visitorId: string;
  uid?: string;
  displayName: string;
  username: string;
  screen: string;
  isAuthenticated: boolean;
  lastSeenAgoSec: number;
}

export interface AdminAnalyticsSummary {
  totalVisits: number;
  todayVisits: number;
  uniqueVisitorsCount: number;
  onlineCount: number;
  activeVisitors: LiveVisitorEntry[];
  screenBreakdown: { screen: string; count: number }[];
}

export type RandomSpotlightTarget = 'tantangan' | 'polling';
export type RandomSpotlightStatus = 'pending' | 'accepted' | 'rejected';
export type MoodCategoryId = 'tenang' | 'bahagia' | 'syukur' | 'lelah' | 'cemas' | 'harapan';
export type DiaryEntryType = 'curhat' | 'ide';

export interface DiaryEntry {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  entryType?: DiaryEntryType;
  visibility: 'pribadi' | 'publik';
  mood?: MoodCategoryId;
  isFavorite: boolean;
  imageKey: 'sunset' | 'flowers' | 'lake' | 'none';
  imageDataUrl?: string;
  allowRandomSpotlight?: boolean;
  randomSpotlightStatus?: RandomSpotlightStatus;
  spotlightTarget?: RandomSpotlightTarget;
  dateLabel: string;
  createdAtMs: number;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorLabel: string;
  content: string;
  createdAtLabel: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorLabel: string;
  timeLabel: string;
  content: string;
  mood?: MoodCategoryId;
  imageKey: 'lake' | 'sunset' | 'none';
  imageDataUrl?: string;
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  isChallengeFeatured: boolean;
  pointsReward: number;
  allowRandomSpotlight?: boolean;
  randomSpotlightStatus?: RandomSpotlightStatus;
  spotlightTarget?: RandomSpotlightTarget;
  sourceDiaryId?: string;
  comments: PostComment[];
}

export interface CommunityPoll {
  id: string;
  authorId?: string;
  sourceLabel?: string;
  imageDataUrl?: string;
  question: string;
  options: { id: 'a' | 'b' | 'c'; label: string; votes: number }[];
  votedOptionId?: 'a' | 'b' | 'c' | null;
}

export interface RandomSpotlightOffer {
  sourceType: 'diary' | 'post';
  sourceId: string;
  title: string;
  content: string;
  imageDataUrl?: string;
  imageKey?: 'sunset' | 'flowers' | 'lake' | 'none';
  target: RandomSpotlightTarget;
  proposedPollQuestion?: string;
  proposedPollOptions?: [string, string, string];
}

export type PetCategory =
  | 'Kucing'
  | 'Anjing'
  | 'Kelinci'
  | 'Burung'
  | 'Hamster'
  | 'Ikan'
  | 'Kura-kura'
  | 'Reptil'
  | 'Lainnya';

export interface PetListing {
  id: string;
  ownerId: string;
  name: string;
  category?: PetCategory;
  gender: 'male' | 'female';
  meta: string;
  location: string;
  feeLabel: string;
  description: string;
  status: 'Tersedia' | 'Proses' | 'Diadopsi';
  imageKey:
    | 'milo'
    | 'cat'
    | 'calico'
    | 'dog'
    | 'rabbit'
    | 'bird'
    | 'hamster'
    | 'fish'
    | 'turtle';
  imageDataUrl?: string;
  isFavorited?: boolean;
  isMine?: boolean;
}

export interface AdoptionRequest {
  id: string;
  petId: string;
  petName: string;
  applicantId: string;
  applicantName: string;
  contact: string;
  status: 'Menunggu' | 'Disetujui' | 'Ditolak';
  qrisProofDataUrl?: string;
  paymentStatus?: 'Belum Bayar' | 'Menunggu Verifikasi' | 'Terverifikasi';
  createdAtLabel: string;
}

export interface PodcastBroadcast {
  id: string;
  hostId: string;
  hostName: string;
  title: string;
  theme?: string;
  category: string;
  durationLabel: string;
  scheduleLabel: string;
  listenersCount: number;
  isLive: boolean;
  isMine?: boolean;
  isReminded?: boolean;
  maxGuests?: number;
  allowGuestRequests?: boolean;
  invitedGuests?: string[];
  linkedPlaylistId?: string;
  imageKey: 'studio' | 'elora' | 'sunset';
  isEloraHost?: boolean;
  autoAcceptGuests?: boolean;
  durationMinutes?: number;
  startedAtMs?: number;
  endsAtMs?: number;
  slotId?: string;
}

export interface PodcastRoomConfig {
  title: string;
  theme: string;
  scheduleLabel: string;
  startLiveNow: boolean;
  maxGuests: number;
  allowGuestRequests: boolean;
  invitedGuests: string[];
  linkedPlaylistId?: string;
  imageKey: 'studio' | 'elora' | 'sunset';
}

export interface PodcastMessage {
  id: string;
  podcastId: string;
  authorId: string;
  authorName: string;
  avatarId: AvatarId;
  text: string;
  isHeart: boolean;
}

export type PodcastJoinRequestStatus = 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Selesai';

export interface PodcastJoinRequest {
  id: string;
  podcastId: string;
  hostId: string;
  requesterId: string;
  requesterName: string;
  avatarId: AvatarId;
  note?: string;
  status: PodcastJoinRequestStatus;
  createdAtLabel: string;
}

export interface KaraokePlaylist {
  id: string;
  ownerId: string;
  ownerLabel?: string;
  name: string;
  songsCountLabel: string;
  visibility: 'saya' | 'publik';
  imageKey: 'stage' | 'sunset' | 'lake' | 'flowers';
  youtubeUrl?: string;
  youtubeVideoId?: string;
  sampleLyrics: string[];
  durationSec: number;
}

export interface KaraokeTake {
  id: string;
  title: string;
  durationLabel: string;
  audioUrl?: string;
}

export interface KaraokeRoom {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatarId: AvatarId;
  title: string;
  songTitle: string;
  playlistId?: string;
  privacyMode: 'public' | 'private';
  allowDuetRequests: boolean;
  invitedPartnerName?: string;
  maxDuetGuests: 1;
  isActive: boolean;
  listenersCount: number;
  activePartnerId?: string;
  activePartnerName?: string;
  isMine?: boolean;
}

export type KaraokeDuetRequestStatus = 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Selesai';

export interface KaraokeDuetRequest {
  id: string;
  roomId: string;
  hostId: string;
  requesterId: string;
  requesterName: string;
  avatarId: AvatarId;
  note?: string;
  status: KaraokeDuetRequestStatus;
  createdAtLabel: string;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: string;
  reason: string;
  status: 'Menunggu' | 'Ditinjau' | 'Selesai';
  createdAtLabel: string;
}

export interface AdoptionSettings {
  adminFeeLabel: string;
  waiveDowry: boolean;
  adminQrisImageDataUrl?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  targetScreen?: ScreenId;
}

export interface EloraJournalSource {
  title: string;
  uri: string;
}

export interface EloraMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timeLabel: string;
  sources?: EloraJournalSource[];
  clinicalFocus?: string;
  isModerationNotice?: boolean;
}

export type PetshopProductCategory =
  | 'Makanan & Camilan'
  | 'Vitamin & Perawatan'
  | 'Mainan & Aksesori'
  | 'Kandang & Tempat Tidur'
  | 'Kebersihan';

export type PetshopProductImageKey = 'food' | 'care' | 'toy' | 'bed';

export interface PetshopProduct {
  id: string;
  name: string;
  category: PetshopProductCategory;
  petCategory: PetCategory | 'Semua Hewan';
  priceIdr: number;
  stock: number;
  unitLabel: string;
  description: string;
  status: 'Tersedia' | 'Habis';
  imageKey: PetshopProductImageKey;
  imageDataUrl?: string;
  isFeatured?: boolean;
}

export interface PetshopSettings {
  storeName: string;
  isOpen: boolean;
  promoBanner: string;
  shippingFeeIdr: number;
  freeShippingMinIdr: number;
  handlingFeeIdr: number;
  adminQrisImageDataUrl?: string;
  vendorQrisImageDataUrl?: string;
}

export type PetshopOrderStatus = 'Menunggu' | 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan';

export type PetshopPaymentMethod = 'QRIS Admin' | 'QRIS Vendor' | 'COD';

export interface PetshopOrder {
  id: string;
  buyerId: string;
  buyerName: string;
  contact: string;
  shippingAddress: string;
  note?: string;
  itemsSummary: string;
  totalItemsCount: number;
  subtotalIdr: number;
  shippingFeeIdr: number;
  handlingFeeIdr: number;
  totalIdr: number;
  status: PetshopOrderStatus;
  paymentMethod?: PetshopPaymentMethod;
  qrisProofDataUrl?: string;
  paymentStatus?: 'Menunggu Verifikasi' | 'Terverifikasi' | 'COD';
  sourceChannel?: 'Katalog' | 'Scan Kasir Vendor';
  createdAtLabel: string;
}

export interface SharedQrisConfig {
  adminPetshopQrisDataUrl?: string;
  vendorPetshopQrisDataUrl?: string;
  adminAdoptionQrisDataUrl?: string;
  updatedAtMs?: number;
}

export type ScheduleCategory = 'aktivitas' | 'kegiatan' | 'hari_penting' | 'kesehatan';

export interface PersonalScheduleItem {
  id: string;
  uid: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  category: ScheduleCategory;
  note?: string;
  eloraRemind: boolean;
  remindDaysBefore: 0 | 1 | 3;
  isCompleted: boolean;
  createdAtMs?: number;
}

export type ChristmasEffectStyle = 'snowfall' | 'twinkle_lights' | 'festive_complete';
export type ChristmasIntensity = 'subtle' | 'moderate' | 'merry';

export interface ChristmasThemeSettings {
  enabled: boolean;
  effectStyle: ChristmasEffectStyle;
  intensity: ChristmasIntensity;
  showFestiveBanner: boolean;
  headlineText: string;
  subtextText: string;
  showPineGarland: boolean;
  showSantaSleigh: boolean;
  startDate?: string;
  endDate?: string;
}

export type OpenSourceMapTileStyle =
  | 'osm'
  | 'carto_voyager'
  | 'carto_dark'
  | 'opentopo'
  | 'cyclosm';

export type TravelMode = 'car' | 'motorcycle' | 'bike' | 'foot';

export interface MapSettings {
  enabled: boolean;
  enableDrivingNavigation: boolean;
  allowPublicFavorites: boolean;
  tileStyle: OpenSourceMapTileStyle;
  defaultTravelMode?: TravelMode;
  defaultCenterLat: number;
  defaultCenterLng: number;
  defaultZoom: number;
  showSpeedometer: boolean;
  voiceGuidanceEnabled: boolean;
  moderationNotice: string;
}

export type FavoriteLocationCategory =
  | 'Tempat Tenang'
  | 'Kafe & Santai'
  | 'Taman & Alam'
  | 'Ramah Hewan'
  | 'Rute Favorit'
  | 'Lainnya';

export interface FavoriteLocationPost {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  category: FavoriteLocationCategory;
  description: string;
  address: string;
  lat: number;
  lng: number;
  imageDataUrl?: string;
  likesCount: number;
  isLiked?: boolean;
  isMine?: boolean;
  createdAtLabel: string;
}

export type RoomPresenceRole = 'host' | 'guest' | 'partner' | 'viewer';

export interface RoomPresenceMember {
  userId: string;
  displayName: string;
  avatarId: AvatarId;
  role: RoomPresenceRole;
  joinedAtMs: number;
}

export interface RoomPresenceSnapshot {
  totalActive: number;
  members: RoomPresenceMember[];
}

export type EloraPodcastTimeZone = 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';

export interface EloraPodcastScheduleSlot {
  id: string;
  title: string;
  theme: string;
  daysOfWeek: number[]; // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  startTime: string; // HH:MM (24h)
  durationMinutes: number; // 10..240
  maxGuests: number; // 0..5
  autoAcceptGuests: boolean;
  enabled: boolean;
  openingMessage?: string;
  imageKey: 'elora' | 'studio' | 'sunset';
}

export interface EloraPodcastSettings {
  enabled: boolean;
  hostDisplayName: string;
  timezone: EloraPodcastTimeZone;
  defaultDurationMinutes: number;
  defaultMaxGuests: number;
  autoAcceptGuests: boolean;
  autoReplyChat: boolean;
  autoSpeakVoice: boolean;
  voiceName: 'Zephyr' | 'Kore';
  welcomeGreeting: string;
  slots: EloraPodcastScheduleSlot[];
  manualOverrideLive?: boolean;
  manualOverrideStartedAtMs?: number;
  manualOverrideEndsAtMs?: number;
  activeManualTitle?: string;
  activeManualTheme?: string;
}

export interface EloraPodcastScheduleEvaluation {
  isLive: boolean;
  source: 'manual' | 'schedule' | 'none';
  activeSlotId?: string;
  activeTitle: string;
  activeTheme: string;
  durationMinutes: number;
  maxGuests: number;
  autoAcceptGuests: boolean;
  imageKey: 'elora' | 'studio' | 'sunset';
  openingMessage: string;
  startedAtMs: number;
  endsAtMs: number;
  remainingMs: number;
  nextSlot?: EloraPodcastScheduleSlot;
  nextStartMs?: number;
  statusLabel: string;
}


