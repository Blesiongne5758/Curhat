export interface BirthDateParts {
  year: number;
  month: number;
  day: number;
}

const BIRTH_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseBirthDateParts(birthDate?: string | null): BirthDateParts | null {
  if (!birthDate) return null;
  const match = BIRTH_DATE_RE.exec(birthDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1900 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  if (day > daysInMonth) return null;
  return { year, month, day };
}

/**
 * Returns true if the current date is on or after the user's birthday
 * within the same calendar month.
 */
export function isBirthdayCelebrationActive(
  birthDate?: string | null,
  now: Date = new Date()
): boolean {
  const parts = parseBirthDateParts(birthDate);
  if (!parts) return false;

  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;
  const nowDay = now.getDate();

  if (nowMonth !== parts.month) return false;
  if (nowYear < parts.year) return false;

  const daysInCurrentMonth = new Date(nowYear, nowMonth, 0).getDate();
  const effectiveBirthDay = Math.min(parts.day, daysInCurrentMonth);

  return nowDay >= effectiveBirthDay;
}

export function isExactBirthdayToday(
  birthDate?: string | null,
  now: Date = new Date()
): boolean {
  const parts = parseBirthDateParts(birthDate);
  if (!parts) return false;

  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;
  const nowDay = now.getDate();
  if (nowMonth !== parts.month) return false;

  const daysInCurrentMonth = new Date(nowYear, nowMonth, 0).getDate();
  const effectiveBirthDay = Math.min(parts.day, daysInCurrentMonth);
  return nowDay === effectiveBirthDay;
}

export function computeTurningAge(
  birthDate?: string | null,
  now: Date = new Date()
): number | null {
  const parts = parseBirthDateParts(birthDate);
  if (!parts) return null;
  const age = now.getFullYear() - parts.year;
  if (age < 1 || age > 125) return null;
  return age;
}

export function formatBirthDateIndo(birthDate?: string | null): string {
  const parts = parseBirthDateParts(birthDate);
  if (!parts) return '';
  const dateObj = new Date(parts.year, parts.month - 1, parts.day);
  return dateObj.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatBirthdayDayMonthIndo(birthDate?: string | null): string {
  const parts = parseBirthDateParts(birthDate);
  if (!parts) return '';
  const dateObj = new Date(parts.year, parts.month - 1, parts.day);
  return dateObj.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
  });
}

export function getBirthdaySplashSessionKey(
  uid: string,
  birthDate: string,
  now: Date = new Date()
): string {
  return `lunea_bday_splash_v1:${uid}:${now.getFullYear()}-${now.getMonth() + 1}:${birthDate}`;
}

export function hasSeenBirthdaySplashThisSession(
  uid: string,
  birthDate?: string | null,
  now: Date = new Date()
): boolean {
  if (!birthDate) return true;
  try {
    return sessionStorage.getItem(getBirthdaySplashSessionKey(uid, birthDate, now)) === 'seen';
  } catch {
    return false;
  }
}

export function markBirthdaySplashSeenThisSession(
  uid: string,
  birthDate?: string | null,
  now: Date = new Date()
): void {
  if (!birthDate) return;
  try {
    sessionStorage.setItem(getBirthdaySplashSessionKey(uid, birthDate, now), 'seen');
  } catch {
    // Ignore storage quota errors
  }
}
