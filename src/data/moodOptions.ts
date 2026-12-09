import type { MoodCategoryId } from '../types/lunea';

export interface MoodOption {
  id: MoodCategoryId;
  emoji: string;
  label: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'tenang', emoji: '🌿', label: 'Tenang' },
  { id: 'bahagia', emoji: '☀️', label: 'Bahagia' },
  { id: 'syukur', emoji: '💛', label: 'Bersyukur' },
  { id: 'lelah', emoji: '🌧️', label: 'Lelah' },
  { id: 'cemas', emoji: '🌊', label: 'Cemas' },
  { id: 'harapan', emoji: '🌱', label: 'Penuh Harapan' },
];

export function isValidMoodId(value: unknown): value is MoodCategoryId {
  return (
    value === 'tenang' ||
    value === 'bahagia' ||
    value === 'syukur' ||
    value === 'lelah' ||
    value === 'cemas' ||
    value === 'harapan'
  );
}

export function inferMoodFromText(text: string): MoodCategoryId {
  const lower = text.toLowerCase();
  if (/(lelah|capek|penat|ekspektasi|berat|letih)/.test(lower)) return 'lelah';
  if (/(gagal|cemas|takut|khawatir|panik|bingung|overthinking)/.test(lower)) return 'cemas';
  if (/(terima kasih|syukur|bersyukur|berarti|menghargai)/.test(lower)) return 'syukur';
  if (/(senang|bahagia|ceria|tertawa|bangga|sukses)/.test(lower)) return 'bahagia';
  if (/(semoga|harapan|kemajuan|mulai|esok|masa depan|bangkit)/.test(lower)) return 'harapan';
  return 'tenang';
}

export function getMoodOption(mood: MoodCategoryId | undefined, fallbackText = ''): MoodOption {
  const id = isValidMoodId(mood) ? mood : inferMoodFromText(fallbackText);
  return MOOD_OPTIONS.find((m) => m.id === id) || MOOD_OPTIONS[0];
}
