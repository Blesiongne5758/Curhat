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
  | 'profil'
  | 'admin';

export type AvatarId = 'cat' | 'calico' | 'paw' | 'milo';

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
  email?: string | null;
  isCloudSynced?: boolean;
  notifDaily?: boolean;
  notifCommunity?: boolean;
}

export interface AdminUserEntry {
  uid: string;
  displayName: string;
  username: string;
  points: number;
  status: string;
}

export interface DiaryEntry {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  visibility: 'pribadi' | 'publik';
  isFavorite: boolean;
  imageKey: 'sunset' | 'flowers' | 'lake' | 'none';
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
  imageKey: 'lake' | 'sunset' | 'none';
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  isChallengeFeatured: boolean;
  pointsReward: number;
  comments: PostComment[];
}

export interface CommunityPoll {
  id: string;
  question: string;
  options: { id: 'a' | 'b' | 'c'; label: string; votes: number }[];
  votedOptionId?: 'a' | 'b' | 'c' | null;
}

export interface PetListing {
  id: string;
  ownerId: string;
  name: string;
  gender: 'male' | 'female';
  meta: string;
  location: string;
  feeLabel: string;
  description: string;
  status: 'Tersedia' | 'Proses' | 'Diadopsi';
  imageKey: 'milo' | 'cat' | 'calico';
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
  createdAtLabel: string;
}

export interface PodcastBroadcast {
  id: string;
  hostId: string;
  hostName: string;
  title: string;
  category: string;
  durationLabel: string;
  scheduleLabel: string;
  listenersCount: number;
  isLive: boolean;
  isMine?: boolean;
  isReminded?: boolean;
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

export interface KaraokePlaylist {
  id: string;
  ownerId: string;
  name: string;
  songsCountLabel: string;
  visibility: 'saya' | 'publik';
  imageKey: 'stage' | 'sunset' | 'lake' | 'flowers';
  sampleLyrics: string[];
  durationSec: number;
}

export interface KaraokeTake {
  id: string;
  title: string;
  durationLabel: string;
  audioUrl?: string;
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
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  targetScreen?: ScreenId;
}

export interface EloraMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timeLabel: string;
}
