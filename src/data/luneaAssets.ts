import petBirdImg from '../assets/images/pet_bird_1796926196403.jpg';
import petDogImg from '../assets/images/pet_dog_1796926196473.jpg';
import petFishImg from '../assets/images/pet_fish_1796926214114.jpg';
import petHamsterImg from '../assets/images/pet_hamster_1796926197813.jpg';
import petRabbitImg from '../assets/images/pet_rabbit_1796926197352.jpg';
import petTurtleImg from '../assets/images/pet_turtle_1796926213811.jpg';
import petshopCozyToyImg from '../assets/images/petshop_cozy_toy_1796926555704.jpg';
import petshopFoodBagImg from '../assets/images/petshop_food_bag_1796926555316.jpg';
import petshopPlushBedImg from '../assets/images/petshop_plush_bed_1796926554837.jpg';
import petshopVitaminCareImg from '../assets/images/petshop_vitamin_care_1796926557388.jpg';
import type {
  AdoptionSettings,
  AppNotification,
  AvatarId,
  CommunityPoll,
  CommunityPost,
  DiaryEntry,
  KaraokePlaylist,
  KaraokeRoom,
  ModerationReport,
  PetCategory,
  PetListing,
  PetshopProduct,
  PetshopProductCategory,
  PetshopProductImageKey,
  PetshopSettings,
  PodcastBroadcast,
  PodcastMessage,
} from '../types/lunea';

export const LUNEA_IMAGES = {
  welcomeHero:
    'https://lh3.googleusercontent.com/aida/ALJJyrAPtVEnYkQ2bWg7A38RsWGKmb6Gzm8F3qiGG1SrBZ2Qsb1BkwOAFKCgD_auFVbJK5kMj9YfyG3Tv4fzbJB1F4gbO3dRZsn2fBcL4b8TM76nVdaFjrc0VEXyB6jHJh15OeR-hy0w30VkdTOaWvtTfAluqvYAwENQZcUugTaR8-5dLsKCaaHjNAwKSoFkjnJpnZTZdV-6De6HcDdHtU9-q8i87jJWaqpov6rcZsj9kZ6eTdBbxgxj',
  bgGingham:
    'https://lh3.googleusercontent.com/aida/ALJJyrBk3FTzTT2UVKb5a5aUV0civQmcED-7bePJLzVS2lBf1E31QHN8AMpR_I1V7Npl5vHRkAg_gBMsTbZi-0seK8kuibK7i42E2-7NmKtipHQM5AA1DyhFdUuCAv2bLZSeysWX9SfQvl5aQGsXhgbnePdZnYDM_xVay_pK6fV607K-4cuf3QGi4YOuFSOP4Xf6D7RWzSr3wHJpQTByZELf0o3RVeeeqE068Z1GJTkInY8wxy8Czg',
  luneaLogo:
    'https://lh3.googleusercontent.com/aida/ALJJyrDs4kmK03UIp1cRCJpAi4SGj60bj-PDDNTL2cxe5e49E2CEq7DdghZ83rrkRHLHMRy1g83jFd3AVfVABHpkyQo70z4DXMIAZVvnSlPn7j9_yzsNPQXnot4Mstd7AmhmKAtsdBHlwEonb9TAA6xUX4b59P6HfoKYQkneV6vAJeFCNofLl_vr42oada_rwpeKhWEzRgnm4RpHrHH2AhYZ28EMoXsY9HfaMXnEYm7zseX9fehhjg',
  eloraBanner:
    'https://lh3.googleusercontent.com/aida/ALJJyrBe4swb_1mp1HD4GKwpZs8ed4l9_6oNaQR5XfRWFC3dWmgpVpdZmHhEKMSfIt4FSHqpaNi3jvy7MPibgx06yVhFmjpjvDhvsKoCTyO28J-cqO6nfnon8dMA_QEJYzJzjs2X8M110oDPpVZDMsSf1DOnnvTqcOjyg24_CeukX3u_UhxsI0VoSK9SPU5c2vbNzMAfv4HvnECI764bv5o8r-3HuVKVMNW4JWISVcDoGZkYe21Ylv6D',
  eloraCompanion:
    'https://lh3.googleusercontent.com/aida/ALJJyrCuVjwETwWTa8dAG3jpVSrf0cnZzvYvwxUyCuX1uxdyI8wxbNkAsk6Ed9JEcnyCB4EGZfduhp_g5LyuBpMnHJ-iwJo5q85IDHLhgC4HM3jmdS8htb5YjpdCzXjbBLRCMPeiV4Q1M2Zs9hzOcI2uNHq3WMjaiL_vC5sN7L4V2jyUTnZI-JRFxib84nq9SY_t8QnbLmmXPt84rnCjVGieKfvWvGINJTlEmQ4CXBMCnQlK_RW0fpPEw5zqiw',
  avatarCat:
    'https://lh3.googleusercontent.com/aida/ALJJyrBCcl9geY3XL9BpO2S7nRA5h6MaI3AuSEwsih3R98yG-H9uTReaYjG9Lz9FPVohr8bcSXaDRRP4w79yjRzMGuLgzYcslquv4MjklcqeWwjSiAFZMZDjQHlG0cHDW57QEdxrBgAP0osmcFC5ENHqeid9tFyeBJ4F0iapgRDgVSP006IgGKiTfdMZA_2szWk-V1qdC8rWkmq2Rcf0Lec-762lPS2bFRY3lv3wDlP7Ky2l33MWug',
  avatarCalico:
    'https://lh3.googleusercontent.com/aida/ALJJyrDn0suQdS55M9qWkrZjHTTlNfIJp8f9Tl6xrTwoTXjrDM7sN6d7gTHUR920S9mMYO3t4KCKaMKDmOfrQIX8UQUatRBq8M05nIBB7DMrcWqw32U9AR_mkcqUTtP5V1zcy0mULZnkDSs9maaf00si8GPiXK6PzprEPj4-5cfuiwkUQVHk-FHMViqkXOVqQaLr6H7ytJRUPQx32kqWOWWOqjUo7HwEse4WJQhzSNXESL2E4YdwGyd87g',
  petMilo:
    'https://lh3.googleusercontent.com/aida/ALJJyrC8Bcm3_d5O8x8NuG-JHP0wORd01xmAr0IfzqIozCK9mVoL3kMvGiCAUV1cC51NhbJghCzXiLq8E6A1NgSAeMDJ_cBSEt7Tu__XE5lEJfA1Q5lbqVxJFlcM0T8uovhQ74wgB_O008bUsuXC2dnXgNOpx3yxsBsRJHM4voAsjvfdsz8ct2bWtu0pwbRNn8QCbZ5OLDQn4Qjl4syqrtXx492Ya9fkBi68ZaJQsboRMYlenQ',
  diarySunset:
    'https://lh3.googleusercontent.com/aida/ALJJyrAKDvUfiJJ_Ud-kBnBlwtxkT_P_ctrvBlYCEN3PkU0mFcesnnQjUlO7Skk07Ir65Xux9ucpAtXp3W2hZ-ZYWD-5qCZtf9LWK015SjP3AhKagdEseaV3qTC3Y6sbbA0s8jQM1oa8Czr5ujK3a2WT_Jzjqh7uWso32_fFsomh4KGexXoo8quIvadZrMgKX0RX6Z1Ib1rFCCR71zQif46kphZKB47-Zf2kKnw7_lxO9p0xHPMyGjY',
  diaryFlowers:
    'https://lh3.googleusercontent.com/aida/ALJJyrD4R34HDlDXGS6YNqmFTuQcYNLbYtX_qWEb-vX3fQL1kLnVm7j1mNY9tkXwtmUkEs6r89eGdFpoD-8i7l5RaodJ7qRByeuFPRYbNsfwLAifMd3Q1gxKRaKRBKnngZULwZlgU0IxKTdsInAXu1N3Vn_q3mLYupXk4jYarhz2DEHbGbsDTGtKRYTZHdAt5Zti2lMsrVizkTS_ckcwh10RQydZQzyeZP98rHDlc_bfHCLE3iBrmViF',
  challengeLake:
    'https://lh3.googleusercontent.com/aida/ALJJyrBQKifcV07aXoTSQr0Jm0cAFgT9FHTjN2IPbMhGS2O758BsfkoaY4vni6YzwlOlGq3iyQ4tFh4nhgRgFb9lUqooTq1CBRG1kD3czMm3oGmO4SH2S_Qh8TiKBDqKH0bvziuTO5fWcQvd7z2oHecX4JF2pAbPy2FghCGa9TRlCcfThj-7-9YfcdUyu_ErTuEVNyOwzayO9odC8J-Z-i0-olcsi95VyNJcjq3RwWt7seG0xCSVSUyhHlzc',
  karaokeStage:
    'https://lh3.googleusercontent.com/aida/ALJJyrACvZO0mooIlB91yi-xW9po1lC9sugFqs33lNEXrolNjTZoTzkGF6i3Jdm88ImolPRtA65e1qhr2BpB9s8gd75LxoRp_xFEqyovm0MBgciKg0tRwjkqSqI6wGir69zjfTrdPhKojxsF39rp26s7zqmAGFYu7V8C5R9o2J4XhQsNVHVmh71r9HWw5MEH58PNnm1E7GN7OkGsMe3RxQxguq8wjFP1gPU_J-UiljpqIqQr0i8GQk-2xg',
  podcastStudio:
    'https://lh3.googleusercontent.com/aida/ALJJyrBLX44pLkSvw1xLgLIEEqN1q8HmteYvoXiwMCT6fIn5zwbF9w9zYLEa6GtFRSWsgoy9tmxO0koDADzy4sHpFzDRD2O8c16AM6i2Ta_AcGbxhh3TGKDS6OYdxKubvCrhjOlpJOQ8ziPSRSx7vUI4ciwVyF2kSTt--8RiXe_xD31kfc_ASlFpw5hLsBPKp8bpiJr3fWXqK1RZksfHtb0HYuonLRq6_BA5azWGrtmj_8oMmUl6fi9T7SUu',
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
