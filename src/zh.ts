import { pinyin } from 'pinyin-pro';
import { CONSONANTS, type Consonant, type VowelId } from './phonetics.js';
import type { Syllable } from './text.js';

export interface ZhSyllable {
  initial: string;
  final: string;
  finalHead: string;
  finalBody: string;
  finalTail: string;
  tone: 0 | 1 | 2 | 3 | 4;
  index: number;
  length: number;
}

export const PINYIN_INITIALS: Record<string, Consonant> = {
  b: CONSONANTS.b!, p: CONSONANTS.p!, m: CONSONANTS.m!, f: CONSONANTS.f!,
  d: CONSONANTS.d!, t: CONSONANTS.t!, n: CONSONANTS.n!, l: CONSONANTS.l!,
  g: CONSONANTS.g!, k: CONSONANTS.k!, h: CONSONANTS.h!,
  j: CONSONANTS.sh!, q: CONSONANTS.sh!, x: CONSONANTS.sh!,
  zh: CONSONANTS.sh!, ch: CONSONANTS.sh!, sh: CONSONANTS.sh!, r: CONSONANTS.r!,
  z: CONSONANTS.s!, c: CONSONANTS.s!, s: CONSONANTS.s!,
  y: CONSONANTS.y!, w: CONSONANTS.w!,
};

const BODY_VOWEL: Record<string, VowelId> = { a: 'a', o: 'o', e: 'schwa', i: 'i', u: 'u', 'ü': 'u' };
const HEAD_VOWEL: Record<string, VowelId> = { i: 'i', u: 'u', 'ü': 'u' };
const TAIL_VOWEL: Record<string, VowelId> = { i: 'i', u: 'u', o: 'U' };

const cache = new Map<string, Omit<ZhSyllable, 'index'>[]>();

export function analyzeChinese(run: string, startIndex: number): ZhSyllable[] {
  let base = cache.get(run);
  if (!base) {
    base = pinyin(run, { type: 'all', toneType: 'none' }).map((d) => ({
      initial: d.initial,
      final: d.final,
      finalHead: d.finalHead,
      finalBody: d.finalBody,
      finalTail: d.finalTail,
      tone: (d.num >= 1 && d.num <= 4 ? d.num : 0) as 0 | 1 | 2 | 3 | 4,
      length: d.origin.length,
    }));
    cache.set(run, base);
  }
  const out: ZhSyllable[] = [];
  let i = 0;
  for (const z of base) {
    out.push({ ...z, index: startIndex + i });
    i += z.length;
  }
  return out;
}

export function chineseSyllable(z: ZhSyllable, start: number, end: number): Syllable {
  const initial = z.initial ? PINYIN_INITIALS[z.initial] : undefined;
  const onset: Consonant[] = initial ? [initial] : [];

  const vowels: VowelId[] = [];
  const head = HEAD_VOWEL[z.finalHead];
  if (head) vowels.push(head);
  vowels.push(BODY_VOWEL[z.finalBody] ?? 'schwa');

  const coda: Consonant[] = [];
  if (z.finalTail === 'n') coda.push(CONSONANTS.n!);
  else if (z.finalTail === 'ng') coda.push(CONSONANTS.ng!);
  else if (z.finalTail === 'r') coda.push(CONSONANTS.r!);
  else {
    const tv = TAIL_VOWEL[z.finalTail];
    if (tv && vowels.length < 2) vowels.push(tv);
  }

  return { vowels, onset, coda, start, end, stressed: false, tone: z.tone };
}
