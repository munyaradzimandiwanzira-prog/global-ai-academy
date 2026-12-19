import { describe, expect, it } from 'vitest';
import { LESSONS, SENTENCES, UNITS, pyText, zhText } from '../shared/lang/zh-en';
import { NAMES, VOCAB, WORD } from '../shared/lang/zh-en-vocab';

const NUMERALS = new Set('零一二三四五六七八九十百');
const TONED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g;
/** Every toneless pinyin syllable, built from the standard initials and finals (a few extras never occur in the content). */
const INITIALS = ['', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const FINALS = ['a', 'o', 'e', 'i', 'u', 'v', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng', 've', 'ue', 'van', 'vn', 'uan'];
const VALID = new Set(INITIALS.flatMap((i) => FINALS.map((f) => i + f)));
const TONE_BASE: Record<string, string> = { ā: 'a', á: 'a', ǎ: 'a', à: 'a', ē: 'e', é: 'e', ě: 'e', è: 'e', ī: 'i', í: 'i', ǐ: 'i', ì: 'i', ō: 'o', ó: 'o', ǒ: 'o', ò: 'o', ū: 'u', ú: 'u', ǔ: 'u', ù: 'u', ǖ: 'v', ǘ: 'v', ǚ: 'v', ǜ: 'v', ü: 'v' };

/**
 * Can this pinyin word be split into exactly n valid syllables, each with at most one tone mark?
 * An apostrophe or space is a forced break; a trailing "r" after the last syllable is erhua.
 */
function splitsInto(py: string, n: number): boolean {
  const word = py.toLowerCase().replace(/\s+/g, "'");
  const counts: Set<number>[] = Array.from({ length: word.length + 1 }, () => new Set<number>());
  counts[0]!.add(0);
  for (let i = 0; i < word.length; i++) {
    if (!counts[i]!.size) continue;
    if (word[i] === "'") { counts[i]!.forEach((c) => counts[i + 1]!.add(c)); continue; }
    for (let j = i + 1; j <= Math.min(word.length, i + 6); j++) {
      const raw = word.slice(i, j);
      if (raw.includes("'")) break;
      const marks = (raw.match(TONED) ?? []).length;
      const plain = [...raw].map((ch) => TONE_BASE[ch] ?? ch).join('');
      const erhua = j === word.length && plain.length > 1 && plain.endsWith('r') && VALID.has(plain.slice(0, -1));
      if (marks <= 1 && (VALID.has(plain) || erhua)) counts[i]!.forEach((c) => counts[j]!.add(c + 1));
    }
  }
  return counts[word.length]!.has(n);
}

const countHanzi = (zh: string) => [...zh].filter((ch) => /\p{Script=Han}/u.test(ch)).length;
/** 儿 at the end of a word is written as an "r" on the syllable before it. */
const expectedSyllables = (zh: string) => countHanzi(zh) - (zh.length > 1 && zh.endsWith('儿') ? 1 : 0);

describe('Chinese ⇄ English content', () => {
  it('has 10 units of 4 lessons, each with new words and 4–5 sentences', () => {
    expect(UNITS).toHaveLength(10);
    for (const u of UNITS) expect(u.lessons, `unit ${u.n}`).toHaveLength(4);
    for (const l of LESSONS) {
      expect(l.words.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.sentences.length, l.id).toBeGreaterThanOrEqual(4);
      expect(l.sentences.length, l.id).toBeLessThanOrEqual(5);
      expect(l.tipZh.length, l.id).toBeGreaterThan(60);
      expect(/\p{Script=Han}/u.test(l.tipEn), `${l.id} English tip is written in Chinese`).toBe(true);
    }
  });

  it('teaches every vocabulary word exactly once, and only known words', () => {
    const taught = LESSONS.flatMap((l) => l.words);
    expect(new Set(taught).size, 'no word is taught twice').toBe(taught.length);
    for (const z of taught) expect(WORD[z], `${z} is in the vocabulary`).toBeDefined();
    const notTaught = VOCAB.filter((v) => !taught.includes(v.zh)).map((v) => v.zh);
    expect(notTaught).toEqual([]);
  });

  it('uses only words taught in this lesson or earlier (names and numbers aside)', () => {
    const known = new Set<string>();
    const problems: string[] = [];
    for (const l of LESSONS) {
      l.words.forEach((z) => known.add(z));
      for (const s of l.sentences) {
        for (const t of s.tokens) {
          if (t.punct || NAMES[t.zh] || known.has(t.zh)) continue;
          if ([...t.zh].every((ch) => NUMERALS.has(ch) && (known.has(ch) || ch === '百' || ch === '零'))) continue;
          problems.push(`${s.id}: "${t.zh}"`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('every pinyin token parses into one syllable per character, with at most one tone mark each', () => {
    const problems: string[] = [];
    const check = (zh: string, py: string, where: string) => {
      if (!splitsInto(py, expectedSyllables(zh))) problems.push(`${where}: "${py}" is not ${expectedSyllables(zh)} valid syllables for "${zh}"`);
    };
    for (const v of VOCAB) check(v.zh, v.py, `word ${v.zh}`);
    for (const s of SENTENCES) for (const t of s.tokens) if (!t.punct) check(t.zh, t.py, s.id);
    expect(problems).toEqual([]);
  });

  it('a sentence token that is a vocabulary word uses the same pinyin as the word', () => {
    const problems: string[] = [];
    for (const s of SENTENCES) for (const t of s.tokens) {
      const v = WORD[t.zh];
      if (v && v.py.toLowerCase() !== t.py.toLowerCase()) problems.push(`${s.id}: ${t.zh} "${t.py}" vs word "${v.py}"`);
    }
    expect(problems).toEqual([]);
  });

  it('builds readable text in both scripts', () => {
    const s = SENTENCES.find((x) => x.id === 'u1l3s3')!;
    expect(zhText(s)).toBe('他不是老师，他是学生。');
    expect(pyText(s)).toBe('tā bù shì lǎoshī, tā shì xuésheng.');
    for (const x of SENTENCES) {
      expect(x.en, x.id).toMatch(/^[A-Z].*[.!?]$/);
      expect(zhText(x), x.id).toMatch(/[。？！]$/);
    }
  });

  it('every unit has a bilingual Zuva role-play with goals', () => {
    for (const u of UNITS) {
      expect(u.talk.scene.en.length).toBeGreaterThan(10);
      expect(/\p{Script=Han}/u.test(u.talk.scene.zh)).toBe(true);
      expect(u.talk.goals.length).toBeGreaterThanOrEqual(3);
    }
  });
});
