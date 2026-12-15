export type EloraModerationContext =
  | 'public_post'
  | 'comment'
  | 'diary'
  | 'podcast'
  | 'karaoke'
  | 'pet'
  | 'map_location'
  | 'elora_chat';

export type EloraModerationCategory =
  | 'kata_kasar'
  | 'ujaran_kebencian'
  | 'perundungan'
  | 'cacian_makian'
  | 'ancaman';

export interface EloraModerationResult {
  allowed: boolean;
  categories: EloraModerationCategory[];
  matchedTerms: string[];
  reason?: string;
  sanitizedText: string;
}

interface ModerationRule {
  pattern: RegExp;
  category: EloraModerationCategory;
  label: string;
}

const ANIMAL_SAFE_CONTEXT_REGEX =
  /\b(adopsi|pelihara|peliharaan|ras|kucing|hewan|binatang|vaksin|steril|makanan|vitamin|mainan|kandang|bulu|jantan|betina|ekor|lucu|menggemaskan|penyayang|pecinta|kategori|golden|poodle|husky|pom|chihuahua|bulldog|shih\s*tzu|beagle|pug|maltese|dokter\s*hewan|vet|petshop)\b/i;

const ABUSIVE_MODIFIER_FOR_ANIMAL_REGEX =
  /\b(dasar|lu|lo|elu|bangsat|goblok|tolol|bego|bajingan|setan|tai|cuk|cok|jancok)\b|\b(anjing\s+(lu|lo|elu|banget|bgt)|((lu|lo|kamu|kau)\s+anjing))\b/i;

const PROFANITY_RULES: ModerationRule[] = [
  {
    pattern:
      /(?<![a-z0-9])(anjg|anjng|njing|anjingg+|babi|bangsat|bgst|bajingan|brengsek|kampret|kontol|kntl|memek|mmk|pepek|perek|lonte|pelacur|ngentot|entot|ngewe|coli|colmek|jembut|peler|pantek|puki|pukimak|jancok|jancuk|dancok|dancuk|cok|cuk|asu|taek|tai|keparat|bedebah|biadab|fuck|fck|fuckin|fucking|motherfucker|shit|bitch|asshole|whore|slut|cunt|dickhead|cocksucker|stfu|gtfo)(?![a-z0-9])/gi,
    category: 'kata_kasar',
    label: 'kata kasar / kotor',
  },
  {
    pattern:
      /(?<![a-z0-9])(goblok|gblk|tolol|tll|bego|idiot|dungu|bloon|otak\s*udang|otak\s*kosong|pecundang|sampah\s*masyarakat|beban\s*keluarga|ga\s*guna|gak\s*guna|nggak\s*guna|tidak\s*berguna|muka\s*jelek|jelek\s*banget|gembrot|burik|cebol|anak\s*haram|anak\s*pungut|mulut\s*sampah|bacot|bct|congor|cocot|retard|moron|dumbass|loser\s*banget)(?![a-z0-9])/gi,
    category: 'cacian_makian',
    label: 'cacian, penghinaan, atau makian',
  },
  {
    pattern:
      /(?<![a-z0-9])(dasar\s*bodoh|dasar\s*tolol|dasar\s*goblok|dasar\s*bego|dasar\s*anjing|dasar\s*babi|dasar\s*sampah|lo\s*anjing|lu\s*anjing|kamu\s*anjing|anjing\s*lo|anjing\s*lu|babi\s*lo|babi\s*lu|mati\s*aja|mati\s*sana|mampus\s*lo|mampus\s*lu|modar|bunuh\s*diri\s*aja|kill\s*yourself|kys)(?![a-z0-9])/gi,
    category: 'perundungan',
    label: 'perundungan atau dorongan menyakiti diri',
  },
  {
    pattern:
      /(?<![a-z0-9])(kafir\s*lu|kafir\s*lo|dasar\s*kafir|haram\s*jadah|cina\s*bangsat|pribumi\s*bodoh|dasar\s*cacat|dasar\s*autis|nigger|nigga|faggot|tranny)(?![a-z0-9])/gi,
    category: 'ujaran_kebencian',
    label: 'ujaran kebencian atau diskriminasi',
  },
  {
    pattern:
      /(?<![a-z0-9])(kubunuh|aku\s*bunuh|mau\s*bunuh|bacok\s*lu|bacok\s*lo|gebukin|perkosa|rape\s*you|bunuh\s*kau)(?![a-z0-9])/gi,
    category: 'ancaman',
    label: 'ancaman kekerasan',
  },
];

const COLLAPSED_OBFUSCATED_PATTERNS: Array<{
  pattern: RegExp;
  category: EloraModerationCategory;
}> = [
  {
    pattern:
      /(?<![a-z0-9])(anjing|bangsat|bajingan|kontol|memek|ngentot|jancok|jancuk|pukimak|goblok|tolol|bego|fuck|bitch|asshole|motherfucker)(?![a-z0-9])/gi,
    category: 'kata_kasar',
  },
];

function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeLeetToken(token: string): string {
  return token
    .replace(/4/g, 'a')
    .replace(/@/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/!/g, 'i')
    .replace(/0/g, 'o')
    .replace(/5/g, 's')
    .replace(/\$/g, 's')
    .replace(/7/g, 't')
    .replace(/([a-z])\1{2,}/g, '$1');
}

function buildNormalizedTextForMatch(raw: string): string {
  const clean = stripDiacritics(raw.toLowerCase());
  // Replace separators used between obfuscated letters e.g. a.n.j.i.n.g or f*ck -> fnck/fuck
  const spacedObfuscationFixed = clean.replace(
    /\b([a-z0-9])(?:[.\-_*\/\s]){1,2}([a-z0-9])(?:[.\-_*\/\s]){1,2}([a-z0-9])(?:(?:[.\-_*\/\s]){1,2}([a-z0-9])){0,8}\b/g,
    (m) => m.replace(/[.\-_*\/\s]/g, '')
  );

  return spacedObfuscationFixed
    .split(/(\s+)/)
    .map((segment) => (/^\s+$/.test(segment) ? segment : normalizeLeetToken(segment)))
    .join('');
}

function maskMatches(text: string): string {
  let out = text;
  for (const rule of PROFANITY_RULES) {
    out = out.replace(rule.pattern, (matched) => '*'.repeat(Math.max(3, Math.min(8, matched.length))));
  }
  out = out.replace(/(?<![a-z0-9])anjing(?![a-z0-9])/gi, '***');
  return out;
}

function isAnimalNameLiteral(text: string, context?: EloraModerationContext): boolean {
  const hasAnimalLiteral = /(?<![a-z0-9])anjing(?![a-z0-9])/i.test(text);
  if (!hasAnimalLiteral) return false;
  if (ABUSIVE_MODIFIER_FOR_ANIMAL_REGEX.test(text)) {
    return false;
  }
  if (context === 'pet' || ANIMAL_SAFE_CONTEXT_REGEX.test(text)) {
    return true;
  }
  // If longer sentence mentioning pet-like verbs without exclamation/insult
  if (
    /\b(punya|melihat|lihat|merawat|rawat|kasih\s*makan|beri\s*makan|gonggongan|menggonggong|mengadopsi|diadopsi)\b/i.test(
      text
    )
  ) {
    return true;
  }
  return false;
}

export function moderateEloraText(
  text: string,
  context: EloraModerationContext = 'public_post'
): EloraModerationResult {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    return {
      allowed: true,
      categories: [],
      matchedTerms: [],
      sanitizedText: '',
    };
  }

  const normalized = buildNormalizedTextForMatch(trimmed);
  const categories = new Set<EloraModerationCategory>();
  const matchedTerms = new Set<string>();

  for (const sourceText of [trimmed.toLowerCase(), normalized]) {
    for (const rule of PROFANITY_RULES) {
      const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
      let m: RegExpExecArray | null;
      while ((m = regex.exec(sourceText)) !== null) {
        categories.add(rule.category);
        matchedTerms.add(m[0].trim());
      }
    }

    for (const obf of COLLAPSED_OBFUSCATED_PATTERNS) {
      const regex = new RegExp(obf.pattern.source, obf.pattern.flags);
      let m: RegExpExecArray | null;
      while ((m = regex.exec(sourceText)) !== null) {
        const term = m[0].trim().toLowerCase();
        if (term === 'anjing' && isAnimalNameLiteral(trimmed, context)) {
          continue;
        }
        categories.add(obf.category);
        matchedTerms.add(term);
      }
    }
  }

  // Standalone literal "anjing" when not in a safe animal/pet sentence
  if (
    /(?<![a-z0-9])anjing(?![a-z0-9])/i.test(normalized) &&
    !isAnimalNameLiteral(trimmed, context)
  ) {
    categories.add('kata_kasar');
    matchedTerms.add('anjing');
  }

  // Detect asterisks disguising known Indonesian/English profanity like f*ck, anj*ng, b*ngsat, g*blok, t*lol
  const starMasks = normalized.match(/\b[a-z0-9*]{3,16}\b/g) || [];
  for (const tok of starMasks) {
    if (!tok.includes('*')) continue;
    if (
      /^(f\*+ck|sh\*+t|b\*+tch|anj\*+ng|b\*+ngsat|g\*+blok|t\*+lol|k\*+ntol|m\*+mek|ng\*+ntot)$/i.test(
        tok
      )
    ) {
      categories.add('kata_kasar');
      matchedTerms.add(tok);
    }
  }

  if (categories.size === 0) {
    return {
      allowed: true,
      categories: [],
      matchedTerms: [],
      sanitizedText: trimmed,
    };
  }

  const categoryList = Array.from(categories);
  return {
    allowed: false,
    categories: categoryList,
    matchedTerms: Array.from(matchedTerms).slice(0, 5),
    reason:
      'Penjaga Ruang Aman Elora mendeteksi kata kasar, kotor, cacian/makian, perundungan, atau ujaran kebencian. Mari jaga Lunea tetap lembut dan saling menguatkan.',
    sanitizedText: maskMatches(trimmed),
  };
}

export async function moderateTextViaServer(
  text: string,
  context: EloraModerationContext = 'public_post'
): Promise<EloraModerationResult> {
  const localResult = moderateEloraText(text, context);
  if (!localResult.allowed) {
    return localResult;
  }

  try {
    const res = await fetch('/api/elora/moderate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, context }),
    });
    if (!res.ok) {
      return localResult;
    }
    const payload = (await res.json()) as Partial<EloraModerationResult>;
    if (payload.allowed === false) {
      return {
        allowed: false,
        categories: Array.isArray(payload.categories) ? payload.categories : ['ujaran_kebencian'],
        matchedTerms: Array.isArray(payload.matchedTerms) ? payload.matchedTerms : [],
        reason:
          payload.reason ||
          'Elora memfilter konten ini karena berpotensi mengandung ujaran kebencian, perundungan, cacian, atau kata kasar.',
        sanitizedText: payload.sanitizedText || localResult.sanitizedText,
      };
    }
  } catch {
    // Graceful local fallback when offline or server unreachable
  }

  return localResult;
}
