import avatarCalicoCatImg from '../assets/images/avatar_calico_cat_1796998180936.jpg';
import avatarOrangeCatImg from '../assets/images/avatar_orange_cat_1796988753250.jpg';
import bgGinghamPastelImg from '../assets/images/bg_gingham_pastel_1796998182023.jpg';
import bgWelcomeCleanSkyImg from '../assets/images/bg_welcome_clean_sky_1797011033560.jpg';
import diaryChamomileImg from '../assets/images/diary_chamomile_morning_1796998182349.jpg';
import diarySunsetLakeImg from '../assets/images/diary_sunset_lake_1796988753931.jpg';
import eloraBannerWarmImg from '../assets/images/elora_anime_portrait_1796999756282.jpg';
import eloraCompanionCatImg from '../assets/images/elora_anime_companion_1796999756017.jpg';
import eloraLiveTalkSmallImg from '../assets/images/elora_live_talk_small_1797648433161.jpg';
import eloraLiveTalkMidImg from '../assets/images/elora_live_talk_mid_1797648433937.jpg';
import eloraLiveTalkOpenImg from '../assets/images/elora_live_talk_open_1797648433774.jpg';
import eloraLiveTalkRoundImg from '../assets/images/elora_live_talk_round_1797648434023.jpg';
import eloraLiveBlinkImg from '../assets/images/elora_live_blink_1797648434548.jpg';
import eloraLiveHappyImg from '../assets/images/elora_live_happy_1797648435867.jpg';
import luneaAudioStudioImg from '../assets/images/lunea_audio_studio_1796988754767.jpg';
import luneaCrestExactImg from '../assets/images/lunea_crest_lockup_exact.jpg';
import luneaHeartLogoExactImg from '../assets/images/lunea_heart_icon_final.jpg';
import luneaWelcomeHeroImg from '../assets/images/welcome_hero_lunea_exact.jpg';
import petBirdImg from '../assets/images/pet_bird_1796926196403.jpg';
import petDogImg from '../assets/images/pet_dog_1796926196473.jpg';
import petFishImg from '../assets/images/pet_fish_1796926214114.jpg';
import petHamsterImg from '../assets/images/pet_hamster_1796926197813.jpg';
import petMiloPersianImg from '../assets/images/pet_milo_persian_1796988755532.jpg';
import petRabbitImg from '../assets/images/pet_rabbit_1796926197352.jpg';
import petTurtleImg from '../assets/images/pet_turtle_1796926213811.jpg';
import petshopCozyToyImg from '../assets/images/petshop_cozy_toy_1796986691265.jpg';
import petshopFoodBagImg from '../assets/images/petshop_food_bag_1796986692707.jpg';
import petshopPlushBedImg from '../assets/images/petshop_plush_bed_1796986692048.jpg';
import petshopVitaminCareImg from '../assets/images/petshop_vitamin_care_1796986691934.jpg';
import type {
  AdoptionSettings,
  AppNotification,
  AvatarId,
  ChristmasThemeSettings,
  CommunityPoll,
  CommunityPost,
  DiaryEntry,
  FavoriteLocationCategory,
  FavoriteLocationPost,
  KaraokePlaylist,
  KaraokeRoom,
  MapSettings,
  ModerationReport,
  OpenSourceMapTileStyle,
  PetCategory,
  PetListing,
  PetshopProduct,
  PetshopProductCategory,
  PetshopProductImageKey,
  PetshopSettings,
  PodcastBroadcast,
  PodcastMessage,
  TravelMode,
} from '../types/lunea';
import { ADDITIONAL_PUBLIC_YOUTUBE_KARAOKE } from './karaokePublicLibrary';

export const INITIAL_CHRISTMAS_SETTINGS: ChristmasThemeSettings = {
  enabled: true,
  effectStyle: 'festive_complete',
  intensity: 'moderate',
  showFestiveBanner: true,
  headlineText: 'Damai & Hangatnya Natal Bersama Lunea',
  subtextText:
    'Semoga musim liburan ini membawa ketenangan, kehangatan, dan harapan baru untukmu.',
  showPineGarland: true,
  showSantaSleigh: true,
  startDate: '',
  endDate: '',
};

export interface MapTileProviderOption {
  id: OpenSourceMapTileStyle;
  label: string;
  description: string;
  urlTemplate: string;
  attribution: string;
  maxZoom: number;
}

export const MAP_TILE_PROVIDERS: Record<OpenSourceMapTileStyle, MapTileProviderOption> = {
  osm: {
    id: 'osm',
    label: 'OpenStreetMap Standar',
    description: 'Peta jalan lengkap komunitas OpenStreetMap gratis & terbaru.',
    urlTemplate: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  carto_voyager: {
    id: 'carto_voyager',
    label: 'CARTO Voyager (Lembut)',
    description: 'Tampilan bersih & hangat, nyaman dilihat saat berkendara siang hari.',
    urlTemplate: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 19,
  },
  carto_dark: {
    id: 'carto_dark',
    label: 'CARTO Dark Matter (Malam)',
    description: 'Kontras gelap ramah mata untuk navigasi berkendara malam hari.',
    urlTemplate: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 19,
  },
  opentopo: {
    id: 'opentopo',
    label: 'OpenTopoMap (Alam & Kontur)',
    description: 'Detail kontur taman, perbukitan, dan area hijau terbuka.',
    urlTemplate: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors, SRTM &copy; OpenTopoMap',
    maxZoom: 17,
  },
  cyclosm: {
    id: 'cyclosm',
    label: 'CyclOSM (Santai & Jalur Hijau)',
    description: 'Menonjolkan jalur jalan santai, sepeda, taman, dan fasilitas publik.',
    urlTemplate: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CyclOSM',
    maxZoom: 19,
  },
};

export interface TravelModeOption {
  id: TravelMode;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  osrmProfile: 'driving' | 'cycling' | 'walking';
  baseZoom: number;
  movingZoom: number;
  speedThresholdKmh: number;
}

export const TRAVEL_MODE_OPTIONS: TravelModeOption[] = [
  {
    id: 'car',
    label: 'Mobil',
    shortLabel: 'Mobil',
    icon: 'directions_car',
    description: 'Rute jalan raya utama dengan auto-zoom halus.',
    osrmProfile: 'driving',
    baseZoom: 15,
    movingZoom: 18,
    speedThresholdKmh: 4,
  },
  {
    id: 'motorcycle',
    label: 'Sepeda Motor',
    shortLabel: 'Motor',
    icon: 'two_wheeler',
    description: 'Rute cepat dalam kota & jalan alternatif lincah.',
    osrmProfile: 'driving',
    baseZoom: 15,
    movingZoom: 18,
    speedThresholdKmh: 4,
  },
  {
    id: 'bike',
    label: 'Sepeda',
    shortLabel: 'Sepeda',
    icon: 'pedal_bike',
    description: 'Mengikuti jalur ramah pesepeda & jalan lingkungan.',
    osrmProfile: 'cycling',
    baseZoom: 15.5,
    movingZoom: 18,
    speedThresholdKmh: 3,
  },
  {
    id: 'foot',
    label: 'Jalan Kaki',
    shortLabel: 'Jalan Kaki',
    icon: 'directions_walk',
    description: 'Jalur trotoar, taman, & penyeberangan pejalan kaki.',
    osrmProfile: 'walking',
    baseZoom: 16,
    movingZoom: 19,
    speedThresholdKmh: 2,
  },
];

export const INITIAL_MAP_SETTINGS: MapSettings = {
  enabled: true,
  enableDrivingNavigation: true,
  allowPublicFavorites: true,
  tileStyle: 'carto_voyager',
  defaultTravelMode: 'car',
  defaultCenterLat: -6.2088,
  defaultCenterLng: 106.8456,
  defaultZoom: 13,
  showSpeedometer: true,
  voiceGuidanceEnabled: true,
  moderationNotice:
    'Bagikan hanya lokasi publik yang ramah, aman, dan bermanfaat untuk sesama sahabat Lunea.',
};

export { DEFAULT_ELORA_PODCAST_SETTINGS as INITIAL_ELORA_PODCAST_SETTINGS } from '../lib/eloraPodcastHelper';

export const FAVORITE_LOCATION_CATEGORIES: {
  id: FavoriteLocationCategory;
  label: string;
  icon: string;
  accentHex: string;
}[] = [
  { id: 'Tempat Tenang', label: 'Tempat Tenang', icon: 'spa', accentHex: '#2563EB' },
  { id: 'Kafe & Santai', label: 'Kafe & Santai', icon: 'local_cafe', accentHex: '#D97706' },
  { id: 'Taman & Alam', label: 'Taman & Alam', icon: 'park', accentHex: '#15803D' },
  { id: 'Ramah Hewan', label: 'Ramah Hewan', icon: 'pets', accentHex: '#DB2777' },
  { id: 'Rute Favorit', label: 'Rute Favorit', icon: 'directions_car', accentHex: '#0F766E' },
  { id: 'Lainnya', label: 'Lainnya', icon: 'place', accentHex: '#6D28D9' },
];

export const INITIAL_FAVORITE_LOCATIONS: FavoriteLocationPost[] = [
  {
    id: 'fav-loc-seed-1',
    authorId: 'seed-nara',
    authorName: 'Kak Nara',
    title: 'Hutan Kota GBK — Sudut Tenang Sore',
    category: 'Taman & Alam',
    description:
      'Area rumput luas dengan pepohonan teduh dan danau kecil. Cocok untuk tarik napas pelan atau duduk santai di sore hari.',
    address: 'Jl. Pintu Satu Senayan, Gelora, Jakarta Pusat',
    lat: -6.2183,
    lng: 106.8035,
    likesCount: 48,
    isLiked: false,
    isMine: false,
    createdAtLabel: '2 hari lalu',
  },
  {
    id: 'fav-loc-seed-2',
    authorId: 'seed-raka',
    authorName: 'Raka',
    title: 'Taman Literasi Martha Christina Tiahahu',
    category: 'Tempat Tenang',
    description:
      'Perpustakaan terbuka yang nyaman untuk menulis diary Lunea sambil menyeruput teh hangat.',
    address: 'Jl. Sisingamangaraja, Blok M, Jakarta Selatan',
    lat: -6.2435,
    lng: 106.7989,
    likesCount: 36,
    isLiked: false,
    isMine: false,
    createdAtLabel: '1 hari lalu',
  },
  {
    id: 'fav-loc-seed-3',
    authorId: 'seed-salsa',
    authorName: 'Salsa',
    title: 'Taman Dog Park & Jalur Pagi Kemang',
    category: 'Ramah Hewan',
    description:
      'Tempat favorit mengajak anabul jalan pagi, banyak pemilik hewan yang ramah dan area parkir mudah dijangkau.',
    address: 'Kemang Timur, Jakarta Selatan',
    lat: -6.2669,
    lng: 106.8178,
    likesCount: 29,
    isLiked: false,
    isMine: false,
    createdAtLabel: '12 jam lalu',
  },
  {
    id: 'fav-loc-seed-4',
    authorId: 'seed-bintang',
    authorName: 'Bintang',
    title: 'Sudut Kopi Senja Menteng',
    category: 'Kafe & Santai',
    description:
      'Pencahayaan hangat, musik akustik pelan, dan halaman belakang berangin sejuk untuk ngobrol santai.',
    address: 'Jl. Teuku Umar, Menteng, Jakarta Pusat',
    lat: -6.1932,
    lng: 106.8358,
    likesCount: 24,
    isLiked: false,
    isMine: false,
    createdAtLabel: '5 jam lalu',
  },
];

export const LUNEA_IMAGES = {
  welcomeHero:
    'https://lh3.googleusercontent.com/aida/ALJJyrAHK-2lUgdUznNaY7HG9mVcZ7JKR_z0xKFPeWNq0TsVOYQilms0TtwZGxV00pfMNuQ7uLodp086NpghliIzYEAXCSS1PCZlVvSmELFLSX-cB0acMqcheh_oSl69w13o_V1XqugTZMECaDf4rgbS_d46XVGeJtLESo5nJJDJbK68kgumojqw0QeI3qH17otqHAMqVGT0_EGV2juKm_kwc7nfrAadfuIUzN7HyEd_o94nBZPyfPTU',
  welcomeHeroFallback: luneaWelcomeHeroImg,
  bgGingham: bgGinghamPastelImg,
  appSkyBackground: bgWelcomeCleanSkyImg,
  luneaLogo: luneaHeartLogoExactImg,
  luneaCrest: luneaCrestExactImg,
  eloraBanner: eloraBannerWarmImg,
  eloraCompanion: eloraCompanionCatImg,
  avatarCat: avatarOrangeCatImg,
  avatarCalico: avatarCalicoCatImg,
  petMilo: petMiloPersianImg,
  diarySunset: diarySunsetLakeImg,
  diaryFlowers: diaryChamomileImg,
  challengeLake: diarySunsetLakeImg,
  karaokeStage: luneaAudioStudioImg,
  podcastStudio: luneaAudioStudioImg,
} as const;

export const ELORA_ANIMATION_FRAMES = {
  idle: eloraBannerWarmImg,
  small: eloraLiveTalkSmallImg,
  mid: eloraLiveTalkMidImg,
  open: eloraLiveTalkOpenImg,
  round: eloraLiveTalkRoundImg,
  blink: eloraLiveBlinkImg,
  happy: eloraLiveHappyImg,
} as const;

export function getAvatarImage(avatarId: AvatarId): string | null {
  switch (avatarId) {
    case 'cat':
      return LUNEA_IMAGES.avatarCat;
    case 'calico':
      return LUNEA_IMAGES.avatarCalico;
    case 'milo':
      return LUNEA_IMAGES.petMilo;
    case 'paw':
      return null;
  }
}

export function getDiaryImage(key: DiaryEntry['imageKey']): string | null {
  switch (key) {
    case 'sunset':
      return LUNEA_IMAGES.diarySunset;
    case 'flowers':
      return LUNEA_IMAGES.diaryFlowers;
    case 'lake':
      return LUNEA_IMAGES.challengeLake;
    default:
      return null;
  }
}

export const PET_CATEGORY_OPTIONS: {
  id: PetCategory;
  label: string;
  icon: string;
  defaultImageKey: PetListing['imageKey'];
}[] = [
  { id: 'Kucing', label: 'Kucing', icon: 'pets', defaultImageKey: 'cat' },
  { id: 'Anjing', label: 'Anjing', icon: 'pets', defaultImageKey: 'dog' },
  { id: 'Kelinci', label: 'Kelinci', icon: 'cruelty_free', defaultImageKey: 'rabbit' },
  { id: 'Burung', label: 'Burung', icon: 'flutter_dash', defaultImageKey: 'bird' },
  { id: 'Hamster', label: 'Hamster', icon: 'cruelty_free', defaultImageKey: 'hamster' },
  { id: 'Ikan', label: 'Ikan', icon: 'water_drop', defaultImageKey: 'fish' },
  { id: 'Kura-kura', label: 'Kura-kura', icon: 'eco', defaultImageKey: 'turtle' },
  { id: 'Reptil', label: 'Reptil', icon: 'eco', defaultImageKey: 'turtle' },
  { id: 'Lainnya', label: 'Lainnya', icon: 'favorite', defaultImageKey: 'milo' },
];

export function getPetCategory(
  pet: Pick<PetListing, 'category' | 'meta' | 'imageKey'>
): PetCategory {
  if (pet.category) return pet.category;
  const metaLower = pet.meta.toLowerCase();
  if (metaLower.includes('anjing') || metaLower.includes('dog') || pet.imageKey === 'dog') {
    return 'Anjing';
  }
  if (metaLower.includes('kelinci') || metaLower.includes('rabbit') || pet.imageKey === 'rabbit') {
    return 'Kelinci';
  }
  if (metaLower.includes('burung') || metaLower.includes('bird') || metaLower.includes('lovebird') || pet.imageKey === 'bird') {
    return 'Burung';
  }
  if (metaLower.includes('hamster') || metaLower.includes('marmut') || pet.imageKey === 'hamster') {
    return 'Hamster';
  }
  if (metaLower.includes('ikan') || metaLower.includes('cupang') || metaLower.includes('koi') || pet.imageKey === 'fish') {
    return 'Ikan';
  }
  if (metaLower.includes('kura') || metaLower.includes('tortoise') || pet.imageKey === 'turtle') {
    return 'Kura-kura';
  }
  if (metaLower.includes('reptil') || metaLower.includes('iguana') || metaLower.includes('gecko')) {
    return 'Reptil';
  }
  if (
    metaLower.includes('kucing') ||
    metaLower.includes('cat') ||
    pet.imageKey === 'milo' ||
    pet.imageKey === 'cat' ||
    pet.imageKey === 'calico'
  ) {
    return 'Kucing';
  }
  return 'Lainnya';
}

export function getPetImage(key: PetListing['imageKey']): string {
  switch (key) {
    case 'milo':
      return LUNEA_IMAGES.petMilo;
    case 'cat':
      return LUNEA_IMAGES.avatarCat;
    case 'calico':
      return LUNEA_IMAGES.avatarCalico;
    case 'dog':
      return petDogImg;
    case 'rabbit':
      return petRabbitImg;
    case 'bird':
      return petBirdImg;
    case 'hamster':
      return petHamsterImg;
    case 'fish':
      return petFishImg;
    case 'turtle':
      return petTurtleImg;
  }
}

export function getPodcastImage(key: PodcastBroadcast['imageKey']): string {
  switch (key) {
    case 'studio':
      return LUNEA_IMAGES.podcastStudio;
    case 'elora':
      return LUNEA_IMAGES.eloraBanner;
    case 'sunset':
      return LUNEA_IMAGES.diarySunset;
  }
}

export function getKaraokeImage(key: KaraokePlaylist['imageKey']): string {
  switch (key) {
    case 'stage':
      return LUNEA_IMAGES.karaokeStage;
    case 'sunset':
      return LUNEA_IMAGES.diarySunset;
    case 'lake':
      return LUNEA_IMAGES.challengeLake;
    case 'flowers':
      return LUNEA_IMAGES.diaryFlowers;
  }
}

export const PETSHOP_CATEGORY_OPTIONS: {
  id: PetshopProductCategory;
  label: string;
  icon: string;
  defaultImageKey: PetshopProductImageKey;
}[] = [
  { id: 'Makanan & Camilan', label: 'Makanan & Camilan', icon: 'restaurant', defaultImageKey: 'food' },
  { id: 'Vitamin & Perawatan', label: 'Vitamin & Perawatan', icon: 'medication', defaultImageKey: 'care' },
  { id: 'Mainan & Aksesori', label: 'Mainan & Aksesori', icon: 'toys', defaultImageKey: 'toy' },
  { id: 'Kandang & Tempat Tidur', label: 'Kandang & Tidur', icon: 'bed', defaultImageKey: 'bed' },
  { id: 'Kebersihan', label: 'Kebersihan', icon: 'cleaning_services', defaultImageKey: 'care' },
];

export function getPetshopProductImage(key: PetshopProductImageKey): string {
  switch (key) {
    case 'food':
      return petshopFoodBagImg;
    case 'care':
      return petshopVitaminCareImg;
    case 'toy':
      return petshopCozyToyImg;
    case 'bed':
      return petshopPlushBedImg;
  }
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
}

export const INITIAL_DIARIES: DiaryEntry[] = [
  {
    id: 'diary-seed-1',
    authorId: 'seed',
    authorName: 'Dreamer',
    title: 'Hari ini aku belajar untuk lebih menghargai diri sendiri...',
    content:
      'Hari ini aku belajar untuk lebih menghargai diri sendiri, memberi jeda saat lelah, dan tidak terlalu keras pada langkah-langkah kecilku.',
    visibility: 'pribadi',
    mood: 'tenang',
    isFavorite: false,
    imageKey: 'sunset',
    dateLabel: '15 Des 2026',
    createdAtMs: 1765785600000,
  },
  {
    id: 'diary-seed-2',
    authorId: 'seed',
    authorName: 'Dreamer',
    title: 'Setiap langkah kecil adalah kemajuan...',
    content:
      'Meskipun hari ini terasa lambat, aku berhasil menyelesaikan satu hal yang sempat kutunda. Itu sudah cukup berarti.',
    visibility: 'pribadi',
    mood: 'harapan',
    isFavorite: true,
    imageKey: 'flowers',
    dateLabel: '3 Des 2026',
    createdAtMs: 1764748800000,
  },
  {
    id: 'diary-seed-3',
    authorId: 'seed',
    authorName: 'Senja',
    title: 'Menulis surat kecil untuk diri di masa depan',
    content:
      'Terima kasih sudah bertahan melewati minggu yang berat. Semoga besok pagi terasa lebih ringan.',
    visibility: 'publik',
    mood: 'syukur',
    isFavorite: false,
    imageKey: 'lake',
    dateLabel: '8 Des 2026',
    createdAtMs: 1765180800000,
  },
];

export const INITIAL_POSTS: CommunityPost[] = [
  {
    id: 'post-seed-1',
    authorId: 'seed-anon-1',
    authorLabel: 'Anonim',
    timeLabel: '2 jam lalu',
    content: 'Kadang aku merasa lelah menghadapi ekspektasi orang lain...',
    mood: 'lelah',
    imageKey: 'none',
    likesCount: 842,
    commentsCount: 2,
    isLiked: false,
    isBookmarked: false,
    isChallengeFeatured: false,
    pointsReward: 10,
    comments: [
      {
        id: 'c-seed-1',
        postId: 'post-seed-1',
        authorId: 'seed-salsa',
        authorLabel: 'Salsa',
        content: 'Peluk jauh ya, kamu tidak harus memenuhi semua ekspektasi sekaligus.',
        createdAtLabel: '1 jam lalu',
      },
      {
        id: 'c-seed-2',
        postId: 'post-seed-1',
        authorId: 'seed-raka',
        authorLabel: 'Raka',
        content: 'Istirahat sebentar itu wajar kok, fokus ke hal yang membuatmu tenang.',
        createdAtLabel: '45 mnt lalu',
      },
    ],
  },
  {
    id: 'post-seed-challenge',
    authorId: 'seed-anon-2',
    authorLabel: 'Anonim',
    timeLabel: '1 jam lalu',
    content: 'Aku merasa gagal... Apa yang harus aku lakukan?',
    mood: 'cemas',
    imageKey: 'lake',
    likesCount: 318,
    commentsCount: 1,
    isLiked: false,
    isBookmarked: false,
    isChallengeFeatured: true,
    pointsReward: 15,
    comments: [
      {
        id: 'c-seed-3',
        postId: 'post-seed-challenge',
        authorId: 'seed-nara',
        authorLabel: 'Kak Nara',
        content: 'Gagal bukan akhir cerita. Itu tanda kamu sudah berani mencoba. Tarik napas pelan ya.',
        createdAtLabel: '30 mnt lalu',
      },
    ],
  },
];

export const INITIAL_POLL: CommunityPoll = {
  id: 'poll-daily-1',
  question: 'Hal kecil apa yang paling membantumu merasa lebih tenang minggu ini?',
  options: [
    { id: 'a', label: 'Menulis diary sebelum tidur', votes: 148 },
    { id: 'b', label: 'Mendengarkan podcast atau musik lembut', votes: 112 },
    { id: 'c', label: 'Berjalan sebentar dan menghirup udara pagi', votes: 94 },
  ],
  votedOptionId: null,
};

export const INITIAL_PETS: PetListing[] = [
  {
    id: 'pet-seed-milo',
    ownerId: 'seed-owner',
    name: 'Milo',
    category: 'Kucing',
    gender: 'male',
    meta: 'Kucing · 2 bulan · Sehat',
    location: 'Depok',
    feeLabel: 'Rp250.000',
    description: 'Anak kucing lucu, aktif dan penuh kasih, siap menjadi teman hidupmu.',
    status: 'Tersedia',
    imageKey: 'milo',
    isFavorited: true,
    isMine: false,
  },
  {
    id: 'pet-seed-bruno',
    ownerId: 'seed-owner',
    name: 'Bruno',
    category: 'Anjing',
    gender: 'male',
    meta: 'Anjing Golden · 4 bulan · Vaksin',
    location: 'Jakarta Barat',
    feeLabel: 'Rp350.000',
    description: 'Anak anjing ramah, penurut, dan suka bermain di halaman rumah yang aman.',
    status: 'Tersedia',
    imageKey: 'dog',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-mochi',
    ownerId: 'seed-owner',
    name: 'Mochi',
    category: 'Kelinci',
    gender: 'female',
    meta: 'Kelinci Lop · 5 bulan · Sehat',
    location: 'Bogor',
    feeLabel: 'Rp150.000',
    description: 'Kelinci bertelinga panjang yang lembut, tenang, dan terbiasa makan hay segar.',
    status: 'Tersedia',
    imageKey: 'rabbit',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-sky',
    ownerId: 'seed-owner',
    name: 'Pipit',
    category: 'Burung',
    gender: 'female',
    meta: 'Burung Lovebird · 8 bulan · Jinak',
    location: 'Yogyakarta',
    feeLabel: 'Rp180.000',
    description: 'Lovebird ceria bersuara merdu yang jinak dan senang bertengger di dekat jendela.',
    status: 'Tersedia',
    imageKey: 'bird',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-boba',
    ownerId: 'seed-owner',
    name: 'Boba',
    category: 'Hamster',
    gender: 'male',
    meta: 'Hamster Syrian · 3 bulan · Aktif',
    location: 'Surabaya',
    feeLabel: 'Rp75.000',
    description: 'Hamster berbulu lembut keemasan yang bersih dan mudah dirawat untuk pemula.',
    status: 'Tersedia',
    imageKey: 'hamster',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-luna',
    ownerId: 'seed-owner',
    name: 'Luna',
    category: 'Kucing',
    gender: 'female',
    meta: 'Kucing · 5 bulan · Vaksin',
    location: 'Bandung',
    feeLabel: 'Rp200.000',
    description: 'Kucing lembut yang suka duduk di dekat jendela dan menemani waktu membaca.',
    status: 'Tersedia',
    imageKey: 'cat',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-coral',
    ownerId: 'seed-owner',
    name: 'Coral',
    category: 'Ikan',
    gender: 'male',
    meta: 'Ikan Cupang Halfmoon · 6 bulan · Sehat',
    location: 'Semarang',
    feeLabel: 'Rp65.000',
    description: 'Ikan hias tenang penuh warna untuk akuarium kecil di meja kerja atau ruang santai.',
    status: 'Tersedia',
    imageKey: 'fish',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-toto',
    ownerId: 'seed-owner',
    name: 'Toto',
    category: 'Kura-kura',
    gender: 'male',
    meta: 'Kura-kura Darat · 1 tahun · Sehat',
    location: 'Bekasi',
    feeLabel: 'Rp300.000',
    description: 'Kura-kura tenang yang gemar berjemur pagi dan menyantap sayuran hijau segar.',
    status: 'Tersedia',
    imageKey: 'turtle',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-buddy',
    ownerId: 'seed-owner',
    name: 'Buddy',
    category: 'Kucing',
    gender: 'male',
    meta: 'Kucing · 6 bulan · Steril',
    location: 'Tangerang',
    feeLabel: 'Rp150.000',
    description: 'Tenang, penyayang, dan sudah terbiasa menggunakan litter box.',
    status: 'Proses',
    imageKey: 'calico',
    isFavorited: false,
    isMine: false,
  },
  {
    id: 'pet-seed-kiko',
    ownerId: 'me',
    name: 'Kiko',
    category: 'Kucing',
    gender: 'male',
    meta: 'Kucing · 4 bulan · Sehat',
    location: 'Jakarta Selatan',
    feeLabel: 'Rp200.000',
    description: 'Kucing calico ceria yang suka bermain bola benang.',
    status: 'Tersedia',
    imageKey: 'calico',
    isFavorited: false,
    isMine: true,
  },
];

export const INITIAL_PODCASTS: PodcastBroadcast[] = [
  {
    id: 'pod-seed-1',
    hostId: 'seed-nara',
    hostName: 'Kak Nara',
    title: 'Malam Tenang: Berdamai dengan Diri',
    category: 'Self-Care',
    durationLabel: '24 mnt',
    scheduleLabel: 'Sedang Mengudara',
    listenersCount: 142,
    isLive: true,
    isMine: false,
    isReminded: false,
    maxGuests: 3,
    allowGuestRequests: true,
    imageKey: 'studio',
  },
  {
    id: 'pod-seed-2',
    hostId: 'seed-bintang',
    hostName: 'Bintang',
    title: 'Menghadapi Overthinking Malam',
    category: 'Mindfulness',
    durationLabel: '18 mnt',
    scheduleLabel: 'Sedang Mengudara',
    listenersCount: 94,
    isLive: true,
    isMine: false,
    isReminded: false,
    maxGuests: 3,
    allowGuestRequests: true,
    imageKey: 'elora',
  },
  {
    id: 'pod-seed-3',
    hostId: 'seed-rania',
    hostName: 'Rania',
    title: 'Cerita Senja: Pelan-Pelan Saja',
    category: 'Refleksi',
    durationLabel: '32 mnt',
    scheduleLabel: 'Sedang Mengudara',
    listenersCount: 68,
    isLive: true,
    isMine: false,
    isReminded: false,
    maxGuests: 2,
    allowGuestRequests: true,
    imageKey: 'sunset',
  },
  {
    id: 'pod-sched-1',
    hostId: 'seed-nara',
    hostName: 'Kak Nara & Elora',
    title: 'Sesi Curhat & Napas Sadar',
    category: 'Jadwal',
    durationLabel: '45 mnt',
    scheduleLabel: 'Hari Ini · 20:00 WIB',
    listenersCount: 0,
    isLive: false,
    isMine: false,
    isReminded: false,
    imageKey: 'studio',
  },
  {
    id: 'pod-sched-2',
    hostId: 'seed-dimas',
    hostName: 'Dimas',
    title: 'Belajar Mengatakan Tidak',
    category: 'Jadwal',
    durationLabel: '30 mnt',
    scheduleLabel: 'Besok · 19:30 WIB',
    listenersCount: 0,
    isLive: false,
    isMine: false,
    isReminded: false,
    imageKey: 'elora',
  },
  {
    id: 'pod-mine-1',
    hostId: 'me',
    hostName: 'Dreamer',
    title: 'Catatan Suara Dreamer #1',
    category: 'Terjadwal',
    durationLabel: '20 mnt',
    scheduleLabel: '16 Des 2026 · 21:00 WIB',
    listenersCount: 0,
    isLive: false,
    isMine: true,
    isReminded: true,
    imageKey: 'sunset',
  },
];

export const INITIAL_PODCAST_MESSAGES: PodcastMessage[] = [
  {
    id: 'pm-1',
    podcastId: 'pod-seed-1',
    authorId: 'seed-salsa',
    authorName: 'Salsa',
    avatarId: 'calico',
    text: 'Suaranya menenangkan sekali malam ini, terima kasih Kak Nara.',
    isHeart: false,
  },
  {
    id: 'pm-2',
    podcastId: 'pod-seed-1',
    authorId: 'seed-raka',
    authorName: 'Raka',
    avatarId: 'cat',
    text: 'Setuju banget, pelan-pelan belajar menerima diri sendiri.',
    isHeart: false,
  },
];

export const INITIAL_KARAOKE_PLAYLISTS: KaraokePlaylist[] = [
  {
    id: 'kar-1',
    ownerId: 'me',
    name: 'Lagu Hits Indonesia',
    songsCountLabel: '50 lagu',
    visibility: 'saya',
    imageKey: 'stage',
    durationSec: 225,
    sampleLyrics: [
      'Berjalan pelan menyusuri senja yang hangat...',
      'Biarkan resah perlahan pergi terbawa angin...',
      'Hari ini kita bernapas, esok kita bersinar lagi.',
    ],
  },
  {
    id: 'kar-2',
    ownerId: 'me',
    name: 'Mood Booster',
    songsCountLabel: '30 lagu',
    visibility: 'saya',
    imageKey: 'sunset',
    durationSec: 198,
    sampleLyrics: [
      'Pagi menyapa dengan secangkir teh hangat...',
      'Senyum kecil untuk diri sendiri hari ini...',
      'Setiap langkah punya iramanya sendiri.',
    ],
  },
  {
    id: 'kar-3',
    ownerId: 'me',
    name: 'Galau Tapi Move On',
    songsCountLabel: '25 lagu',
    visibility: 'saya',
    imageKey: 'lake',
    durationSec: 240,
    sampleLyrics: [
      'Dulu hujan terasa berat untuk dilewati...',
      'Kini pelangi hadir di ujung dermaga tenang...',
      'Terima kasih kenangan, aku siap melangkah.',
    ],
  },
  {
    id: 'kar-4',
    ownerId: 'me',
    name: 'Indo Pop Terbaru',
    songsCountLabel: '40 lagu',
    visibility: 'saya',
    imageKey: 'flowers',
    durationSec: 210,
    sampleLyrics: [
      'Bunga kamomil mekar di halaman pagi...',
      'Nada-nada lembut menemani hati yang pulih...',
      'Bersama Lunea, kita nyanyikan harapan baru.',
    ],
  },
  {
    id: 'kar-pub-1',
    ownerId: 'seed-komunitas',
    name: 'Akustik Malam Minggu',
    songsCountLabel: '35 lagu · Komunitas',
    visibility: 'publik',
    imageKey: 'lake',
    durationSec: 215,
    sampleLyrics: [
      'Petikan gitar akustik di bawah cahaya bintang...',
      'Bernyanyi bersama teman tanpa rasa canggung...',
      'Malam minggu yang hangat untuk semua hati.',
    ],
  },
  {
    id: 'kar-pub-2',
    ownerId: 'seed-komunitas',
    name: 'Lagu Penenang Hati',
    songsCountLabel: '22 lagu · Komunitas',
    visibility: 'publik',
    imageKey: 'sunset',
    durationSec: 230,
    sampleLyrics: [
      'Pejamkan mata sejenak, dengarkan detak tenang...',
      'Kamu aman di sini, tak perlu terburu-buru...',
      'Semua akan baik-baik saja pada waktunya.',
    ],
  },
  {
    id: 'kar-pub-yt-1',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Tulus - Hati-Hati di Jalan (Karaoke)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'stage',
    youtubeUrl: 'https://www.youtube.com/watch?v=GX88xmCm5EE',
    youtubeVideoId: 'GX88xmCm5EE',
    durationSec: 242,
    sampleLyrics: [
      'Memutar video karaoke YouTube: Tulus - Hati-Hati di Jalan...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  {
    id: 'kar-pub-yt-2',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Anggi Marito - Tak Segampang Itu (Karaoke)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'sunset',
    youtubeUrl: 'https://www.youtube.com/watch?v=4NQLCeLf3ws',
    youtubeVideoId: '4NQLCeLf3ws',
    durationSec: 230,
    sampleLyrics: [
      'Memutar video karaoke YouTube: Anggi Marito - Tak Segampang Itu...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  {
    id: 'kar-pub-yt-3',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Mahalini - Sisa Rasa (Karaoke Tanpa Vokal)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'flowers',
    youtubeUrl: 'https://www.youtube.com/watch?v=pA2-QmpSA0s',
    youtubeVideoId: 'pA2-QmpSA0s',
    durationSec: 254,
    sampleLyrics: [
      'Memutar video karaoke YouTube: Mahalini - Sisa Rasa...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  {
    id: 'kar-pub-yt-4',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Andmesh Kamaleng - Hanya Rindu (Karaoke Akustik)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'lake',
    youtubeUrl: 'https://www.youtube.com/watch?v=ch2sRe4uL2Q',
    youtubeVideoId: 'ch2sRe4uL2Q',
    durationSec: 252,
    sampleLyrics: [
      'Memutar video karaoke YouTube: Andmesh Kamaleng - Hanya Rindu...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  {
    id: 'kar-pub-yt-5',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Sheila On 7 - Dan (Karaoke Akustik)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'stage',
    youtubeUrl: 'https://www.youtube.com/watch?v=eapxW6FU2V0',
    youtubeVideoId: 'eapxW6FU2V0',
    durationSec: 286,
    sampleLyrics: [
      'Memutar video karaoke YouTube: Sheila On 7 - Dan...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  {
    id: 'kar-pub-yt-6',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Marion Jola & Rizky Febian - Tak Ingin Pisah Lagi (Karaoke Duet)',
    songsCountLabel: '1 lagu · YouTube Karaoke Duet',
    visibility: 'publik',
    imageKey: 'sunset',
    youtubeUrl: 'https://www.youtube.com/watch?v=TSmMBQ0_tDM',
    youtubeVideoId: 'TSmMBQ0_tDM',
    durationSec: 248,
    sampleLyrics: [
      'Memutar video karaoke duet YouTube: Tak Ingin Pisah Lagi...',
      'Cocok untuk bernyanyi duet bersama teman di Lunea...',
      'Skor live duet dihitung otomatis saat selesai.',
    ],
  },
  {
    id: 'kar-pub-yt-7',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'Rizky Febian - Hingga Tua Bersama (Official Karaoke)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'flowers',
    youtubeUrl: 'https://www.youtube.com/watch?v=Itx1quJgpDw',
    youtubeVideoId: 'Itx1quJgpDw',
    durationSec: 278,
    sampleLyrics: [
      'Memutar video karaoke YouTube: Rizky Febian - Hingga Tua Bersama...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  {
    id: 'kar-pub-yt-8',
    ownerId: 'seed-komunitas',
    ownerLabel: 'Kurasi Karaoke Lunea',
    name: 'ST12 - Cinta Tak Harus Memiliki (Karaoke Akustik)',
    songsCountLabel: '1 lagu · YouTube Karaoke',
    visibility: 'publik',
    imageKey: 'lake',
    youtubeUrl: 'https://www.youtube.com/watch?v=Qwiicax9KTI',
    youtubeVideoId: 'Qwiicax9KTI',
    durationSec: 265,
    sampleLyrics: [
      'Memutar video karaoke YouTube: ST12 - Cinta Tak Harus Memiliki...',
      'Ikuti lirik di layar video tanpa vokal asli...',
      'Skor live dihitung otomatis saat kamu bernyanyi.',
    ],
  },
  ...ADDITIONAL_PUBLIC_YOUTUBE_KARAOKE,
];

export const INITIAL_KARAOKE_ROOMS: KaraokeRoom[] = [
  {
    id: 'kar-room-seed-1',
    hostId: 'seed-nara',
    hostName: 'Kak Nara',
    hostAvatarId: 'calico',
    title: 'Duet Akustik Senja',
    songTitle: 'Lagu Hits Indonesia',
    playlistId: 'kar-1',
    privacyMode: 'public',
    allowDuetRequests: true,
    maxDuetGuests: 1,
    isActive: true,
    listenersCount: 18,
    isMine: false,
  },
];

export const INITIAL_REPORTS: ModerationReport[] = [
  {
    id: 'rep-1',
    reporterId: 'seed-salsa',
    targetType: 'Komentar Komunitas',
    reason: 'Komentar kurang suportif pada thread curhat anonim malam.',
    status: 'Menunggu',
    createdAtLabel: '25 mnt lalu',
  },
  {
    id: 'rep-2',
    reporterId: 'seed-raka',
    targetType: 'Listing Adopsi',
    reason: 'Perlu verifikasi lokasi dan status vaksinasi hewan.',
    status: 'Ditinjau',
    createdAtLabel: '2 jam lalu',
  },
];

export const INITIAL_ADOPTION_SETTINGS: AdoptionSettings = {
  adminFeeLabel: 'Rp 10.000',
  waiveDowry: true,
};

export const INITIAL_PETSHOP_SETTINGS: PetshopSettings = {
  storeName: 'Lunea Petshop',
  isOpen: true,
  promoBanner: 'Gratis ongkir untuk belanja minimal Rp 150.000 hari ini.',
  shippingFeeIdr: 12000,
  freeShippingMinIdr: 150000,
  handlingFeeIdr: 2000,
};

export const INITIAL_PETSHOP_PRODUCTS: PetshopProduct[] = [
  {
    id: 'shop-seed-1',
    name: 'Nature Balance Holistic Kibble',
    category: 'Makanan & Camilan',
    petCategory: 'Kucing',
    priceIdr: 89000,
    stock: 24,
    unitLabel: '1.5 kg',
    description: 'Pakan harian bebas biji-bijian dengan salmon dan omega 3 & 6 untuk bulu sehat berkilau.',
    status: 'Tersedia',
    imageKey: 'food',
    isFeatured: true,
  },
  {
    id: 'shop-seed-2',
    name: 'Golden Coat Omega Serum & Sisir Kayu',
    category: 'Vitamin & Perawatan',
    petCategory: 'Semua Hewan',
    priceIdr: 68000,
    stock: 16,
    unitLabel: '1 paket',
    description: 'Vitamin tetes alami untuk kelembapan kulit & bulu disertai sisir pin kayu lembut.',
    status: 'Tersedia',
    imageKey: 'care',
    isFeatured: true,
  },
  {
    id: 'shop-seed-3',
    name: 'Set Mainan Kapas, Tikus Flanel & Feather Wand',
    category: 'Mainan & Aksesori',
    petCategory: 'Kucing',
    priceIdr: 54000,
    stock: 19,
    unitLabel: '3 pcs',
    description: 'Rangkaian mainan interaktif berbahan serat alami yang aman digigit untuk melatih kelincahan.',
    status: 'Tersedia',
    imageKey: 'toy',
  },
  {
    id: 'shop-seed-4',
    name: 'Plush Sage Donut Pet Bed',
    category: 'Kandang & Tempat Tidur',
    petCategory: 'Semua Hewan',
    priceIdr: 165000,
    stock: 8,
    unitLabel: 'Diameter 55 cm',
    description: 'Kasur donat berbahan bouclé empuk warna sage menenangkan, nyaman untuk tidur pulas anabul.',
    status: 'Tersedia',
    imageKey: 'bed',
    isFeatured: true,
  },
  {
    id: 'shop-seed-5',
    name: 'Daily Vital Pellets Anjing & Anak Anjing',
    category: 'Makanan & Camilan',
    petCategory: 'Anjing',
    priceIdr: 112000,
    stock: 14,
    unitLabel: '2 kg',
    description: 'Nutrisi seimbang tinggi protein dan kalsium untuk menunjang energi bermain dan tulang kuat.',
    status: 'Tersedia',
    imageKey: 'food',
  },
  {
    id: 'shop-seed-6',
    name: 'Botanical Calm Bath & Spray Kebersihan',
    category: 'Kebersihan',
    petCategory: 'Kelinci',
    priceIdr: 45000,
    stock: 22,
    unitLabel: '120 ml',
    description: 'Pembersih tanpa bilas beraroma chamomile ringan untuk menjaga kebersihan kandang dan bulu.',
    status: 'Tersedia',
    imageKey: 'care',
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Tantangan Kebaikan Baru',
    body: 'Berikan komentar hangat untuk mendapatkan +15 Poin kebaikan hari ini.',
    timeLabel: '10 mnt lalu',
    read: false,
    targetScreen: 'tantangan',
  },
  {
    id: 'notif-2',
    title: 'Siaran Kak Nara Mengudara',
    body: 'Malam Tenang: Berdamai dengan Diri sedang live bersama 142 pendengar.',
    timeLabel: '35 mnt lalu',
    read: false,
    targetScreen: 'podcast',
  },
  {
    id: 'notif-3',
    title: 'Elora Siap Mendengarkan',
    body: 'Bagikan perasaanmu hari ini kapan saja di ruang aman Elora AI Care.',
    timeLabel: '2 jam lalu',
    read: true,
    targetScreen: 'elora',
  },
];

export const ADMIN_USER_LIST = [
  { uid: 'u-dreamer', displayName: 'Dreamer', username: 'dreamer123', points: 145, status: 'Aktif' },
  { uid: 'u-salsa', displayName: 'Salsa', username: 'salsa.calm', points: 320, status: 'Aktif' },
  { uid: 'u-raka', displayName: 'Raka', username: 'raka_senja', points: 210, status: 'Aktif' },
  { uid: 'u-bintang', displayName: 'Bintang', username: 'bintang.host', points: 480, status: 'Host Siaran' },
];
