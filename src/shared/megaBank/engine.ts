import { normalizeScaledQuestionText } from '../questionsScaleEn1';
import type { AppLanguage, DifficultyLevel, TriviaQuestion } from '../types';

export function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function nextRand(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}

function normOpt(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ș|ş/g, 's')
    .replace(/ț|ţ/g, 't')
    .replace(/\s+/g, ' ');
}

/**
 * Picks 3 deterministic, unique distractors from a pool, excluding the correct answer
 * and any extra forbidden strings. Falls back cleanly to `fallbacks` if pool is tight.
 */
export function pickDistractors(
  correct: string,
  pool: readonly string[],
  seedKey: string,
  fallbacks: readonly string[] = [],
  exclude: readonly string[] = []
): [string, string, string] {
  const blocked = new Set<string>([normOpt(correct)]);
  for (const ex of exclude) {
    if (ex) blocked.add(normOpt(ex));
  }

  let seed = hashStr(seedKey);
  const candidates: string[] = [];
  const seen = new Set<string>(blocked);

  for (const item of pool) {
    const clean = item.trim();
    if (!clean) continue;
    const key = normOpt(clean);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    candidates.push(clean);
  }

  // Deterministic Fisher-Yates shuffle on candidates
  for (let i = candidates.length - 1; i > 0; i--) {
    seed = nextRand(seed);
    const j = seed % (i + 1);
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const picked = candidates.slice(0, 3);
  if (picked.length < 3) {
    for (const fb of fallbacks) {
      const clean = fb.trim();
      const key = normOpt(clean);
      if (!clean || seen.has(key)) continue;
      seen.add(key);
      picked.push(clean);
      if (picked.length === 3) break;
    }
  }

  while (picked.length < 3) {
    const synthetic = `${correct} (${picked.length + 2})`;
    picked.push(synthetic);
  }

  return [picked[0], picked[1], picked[2]];
}

/**
 * Builds 3 plausible year distractors near `year` while honoring BCE/CE sign and current year bounds.
 */
export function pickYearDistractors(
  year: number,
  seedKey: string,
  maxYear = 2025
): [string, string, string] {
  const absYear = Math.abs(year);
  let spread: number[];
  if (year < 0) {
    spread = [25, 50, 75, 100, 120, 150, 200, 300, 400];
  } else if (absYear < 1000) {
    spread = [15, 25, 40, 55, 70, 90, 110, 140];
  } else if (absYear < 1800) {
    spread = [4, 7, 11, 14, 18, 23, 29, 36];
  } else if (absYear < 1950) {
    spread = [2, 3, 5, 6, 8, 10, 12, 15];
  } else {
    spread = [1, 2, 3, 4, 5, 6, 7, 9];
  }

  let seed = hashStr(seedKey);
  const chosen = new Set<number>([year]);
  const results: string[] = [];

  for (let attempt = 0; attempt < 40 && results.length < 3; attempt++) {
    seed = nextRand(seed);
    const delta = spread[seed % spread.length];
    seed = nextRand(seed);
    const sign = seed % 2 === 0 ? 1 : -1;
    let candidate = year + sign * delta;
    if (year >= 0 && candidate <= 0) candidate = year + delta;
    if (year > 0 && candidate > maxYear) candidate = year - delta;
    if (year < 0 && candidate >= 0) candidate = year - delta;
    if (candidate === 0 || chosen.has(candidate)) continue;
    chosen.add(candidate);
    results.push(formatYear(candidate, 'en'));
  }

  let step = 1;
  while (results.length < 3) {
    const candidate = year - step * (year < 0 ? 50 : 2);
    step++;
    if (candidate === 0 || chosen.has(candidate)) continue;
    chosen.add(candidate);
    results.push(formatYear(candidate, 'en'));
  }

  return [results[0], results[1], results[2]];
}

export function formatYear(year: number, lang: AppLanguage): string {
  if (year < 0) {
    return lang === 'ro' ? `${Math.abs(year)} î.Hr.` : `${Math.abs(year)} BCE`;
  }
  return String(year);
}

export function pickYearOptions(
  year: number,
  seedKey: string,
  lang: AppLanguage,
  maxYear = 2025
): { correct: string; distractors: [string, string, string] } {
  const raw = pickYearDistractors(year, seedKey, maxYear);
  const parse = (s: string) =>
    s.includes('BCE') ? -parseInt(s.replace(/\D/g, ''), 10) : parseInt(s, 10);
  const distractors: [string, string, string] = [
    formatYear(parse(raw[0]), lang),
    formatYear(parse(raw[1]), lang),
    formatYear(parse(raw[2]), lang),
  ];
  return { correct: formatYear(year, lang), distractors };
}

export function pickNumberDistractors(
  value: number,
  seedKey: string,
  min = 1,
  max = 118,
  deltas: readonly number[] = [1, 2, 3, 4, 5, 6, 8, 10, 12]
): [string, string, string] {
  let seed = hashStr(seedKey);
  const chosen = new Set<number>([value]);
  const out: string[] = [];

  for (let i = 0; i < 40 && out.length < 3; i++) {
    seed = nextRand(seed);
    const d = deltas[seed % deltas.length];
    seed = nextRand(seed);
    let cand = seed % 2 === 0 ? value + d : value - d;
    if (cand < min) cand = value + d;
    if (cand > max) cand = value - d;
    if (cand < min || cand > max || chosen.has(cand)) continue;
    chosen.add(cand);
    out.push(String(cand));
  }

  let k = 1;
  while (out.length < 3) {
    const cand = value + k <= max && !chosen.has(value + k) ? value + k : value - k;
    k++;
    if (cand < min || cand > max || chosen.has(cand)) continue;
    chosen.add(cand);
    out.push(String(cand));
  }

  return [out[0], out[1], out[2]];
}

export function makeQuestion(params: {
  id: string;
  category: string;
  difficulty: DifficultyLevel;
  language: AppLanguage;
  text: string;
  correct: string;
  distractors: [string, string, string];
  explanation: string;
}): TriviaQuestion {
  const { id, category, difficulty, language, text, correct, distractors, explanation } = params;
  const items = [
    { opt: correct, isCorrect: true },
    { opt: distractors[0], isCorrect: false },
    { opt: distractors[1], isCorrect: false },
    { opt: distractors[2], isCorrect: false },
  ];

  let seed = hashStr(id);
  for (let i = items.length - 1; i > 0; i--) {
    seed = nextRand(seed);
    const j = seed % (i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }

  const options: [string, string, string, string] = [
    items[0].opt,
    items[1].opt,
    items[2].opt,
    items[3].opt,
  ];
  const correctIndex = items.findIndex((x) => x.isCorrect);

  return {
    id,
    category,
    difficulty,
    language,
    text,
    options,
    correctIndex,
    explanation,
    normalizedHash: normalizeScaledQuestionText(text),
    status: 'approved',
    createdBy: 'system',
  };
}

export function yearToCentury(year: number, lang: AppLanguage): string {
  if (year < 0) {
    const c = Math.ceil(Math.abs(year) / 100);
    return lang === 'ro' ? `Secolul al ${c}-lea î.Hr.` : `${ordinalEn(c)} century BCE`;
  }
  const c = Math.ceil(year / 100);
  return lang === 'ro' ? `Secolul al ${c}-lea` : `${ordinalEn(c)} century`;
}

function ordinalEn(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export const CENTURY_POOL_EN = [
  '21st century', '20th century', '19th century', '18th century', '17th century',
  '16th century', '15th century', '14th century', '13th century', '12th century',
  '11th century', '10th century', '9th century', '8th century', '5th century',
  '4th century', '1st century', '1st century BCE', '3rd century BCE', '5th century BCE',
  '6th century BCE', '8th century BCE', '13th century BCE', '26th century BCE',
];

export const CENTURY_POOL_RO = [
  'Secolul al 21-lea', 'Secolul al 20-lea', 'Secolul al 19-lea', 'Secolul al 18-lea',
  'Secolul al 17-lea', 'Secolul al 16-lea', 'Secolul al 15-lea', 'Secolul al 14-lea',
  'Secolul al 13-lea', 'Secolul al 12-lea', 'Secolul al 11-lea', 'Secolul al 10-lea',
  'Secolul al 9-lea', 'Secolul al 8-lea', 'Secolul al 5-lea', 'Secolul al 4-lea',
  'Secolul al 1-lea', 'Secolul al 1-lea î.Hr.', 'Secolul al 3-lea î.Hr.',
  'Secolul al 5-lea î.Hr.', 'Secolul al 6-lea î.Hr.', 'Secolul al 8-lea î.Hr.',
  'Secolul al 13-lea î.Hr.', 'Secolul al 26-lea î.Hr.',
];
