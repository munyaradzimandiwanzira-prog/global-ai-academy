/**
 * The Chinese ⇄ English lesson engine: turns a lesson (or a set of review items) into a sequence of
 * short exercises, checks answers, and does the XP, streak and spaced-review arithmetic. Pure functions,
 * shared by the browser (lesson player) and the Worker (scoring and storage).
 */
import { LESSONS, SENTENCES, UNITS, lessonById, sentenceById, zhText, pyText, type LangCourseId, type LangLesson, type LangSentence } from './zh-en';
import { NAMES, VOCAB, WORD, type LangWord } from './zh-en-vocab';

export type LangMode = 'adult' | 'kid';
export type Lang = 'zh' | 'en';

/** Both sides of a piece of text: what the learner reads, and (for Chinese) the pinyin. */
export interface Face { text: string; py?: string; lang: Lang; pic?: string }

export type Exercise =
  | { kind: 'intro'; item: string; target: Face; support: Face; gram: boolean }
  | { kind: 'pick'; item: string; prompt: Face; options: Face[]; answer: number; listen: boolean }
  | { kind: 'pairs'; items: string[]; left: Face[]; right: Face[]; rightItems: string[] }
  | { kind: 'tone'; item: string; word: Face; options: string[]; answer: number }
  | { kind: 'build'; item: string; prompt: Face; tiles: Face[]; answers: string[][]; into: Lang }
  | { kind: 'type'; item: string; prompt: Face; answers: string[]; into: Lang }
  | { kind: 'speak'; item: string; say: Face; meaning: Face };

export interface CourseInfo { id: LangCourseId; target: Lang; support: Lang; title: string; titleZh: string; short: string }
export const LANG_COURSES: Record<LangCourseId, CourseInfo> = {
  'zh-for-en': { id: 'zh-for-en', target: 'zh', support: 'en', title: 'Mandarin Chinese', titleZh: '学汉语', short: 'Mandarin' },
  'en-for-zh': { id: 'en-for-zh', target: 'en', support: 'zh', title: 'English for Chinese speakers', titleZh: '学英语', short: 'English' },
};
export const isLangCourse = (x: unknown): x is LangCourseId => x === 'zh-for-en' || x === 'en-for-zh';

// ── Seeded randomness (the same lesson builds the same way for the same seed) ─────────────────────

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const shuffle = <T,>(xs: T[], r: () => number) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const pickN = <T,>(xs: T[], n: number, r: () => number) => shuffle(xs, r).slice(0, n);
export const seedOf = (s: string) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);

// ── Faces ─────────────────────────────────────────────────────────────────────

const zhWord = (w: LangWord): Face => ({ text: w.zh, py: w.py, lang: 'zh', pic: w.pic });
const enWord = (w: LangWord): Face => ({ text: w.en, lang: 'en', pic: w.pic });
const zhSentence = (s: LangSentence): Face => ({ text: zhText(s), py: pyText(s), lang: 'zh' });
const enSentence = (s: LangSentence): Face => ({ text: s.en, lang: 'en' });

/** English tiles: the words of the sentence, punctuation removed, contractions kept whole. */
export const enTiles = (sentence: string) => sentence.replace(/[.!?,:]/g, '').split(/\s+/).filter(Boolean);
const zhTilesOf = (s: LangSentence) => s.tokens.filter((t) => !t.punct);

// ── Building a lesson ───────────────────────────────────────────────────────────

/** Words learnt up to and including this lesson, for distractors. */
function knownWords(lesson: LangLesson): LangWord[] {
  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  return LESSONS.slice(0, idx + 1).flatMap((l) => l.words).map((z) => WORD[z]!).filter(Boolean);
}

/** Drillable as English vocabulary? Grammar particles and measure words have no English word to learn. */
const drillable = (w: LangWord, course: LangCourseId) => course === 'zh-for-en' || !w.gram;

function pickExercise(item: LangWord, course: LangCourseId, pool: LangWord[], r: () => number, opts: { listen: boolean; pictures: boolean }): Exercise {
  const target = course === 'zh-for-en' ? zhWord : enWord;
  const support = course === 'zh-for-en' ? enWord : zhWord;
  // Distractors with different meanings and (for pictures) their own picture.
  const others = pool.filter((w) => w.zh !== item.zh && w.en !== item.en && drillable(w, course) && (!opts.pictures || !!w.pic));
  const options = shuffle([item, ...pickN(others, 3, r)], r);
  const listen = opts.listen;
  return {
    kind: 'pick', item: `w:${item.zh}`, listen,
    // Listening: hear the target word, choose it written. Otherwise: see the target word, choose the meaning.
    prompt: listen ? { ...target(item), pic: undefined } : target(item),
    options: options.map((w) => (listen ? target(w) : { ...support(w), pic: opts.pictures ? w.pic : undefined })),
    answer: options.indexOf(item),
  };
}

const TONE_MARKS: Record<string, string[]> = { a: ['ā', 'á', 'ǎ', 'à'], e: ['ē', 'é', 'ě', 'è'], i: ['ī', 'í', 'ǐ', 'ì'], o: ['ō', 'ó', 'ǒ', 'ò'], u: ['ū', 'ú', 'ǔ', 'ù'], ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'] };
const MARK_TO_BASE: Record<string, [string, number]> = Object.fromEntries(Object.entries(TONE_MARKS).flatMap(([b, ms]) => ms.map((m, i) => [m, [b, i]] as const)));

/** The same pinyin with the first marked syllable's tone changed to each of the four tones. */
export function toneVariants(py: string): string[] {
  const chars = [...py];
  const at = chars.findIndex((ch) => MARK_TO_BASE[ch]);
  if (at < 0) return [];
  const [base] = MARK_TO_BASE[chars[at]!]!;
  return TONE_MARKS[base]!.map((m) => { const c = [...chars]; c[at] = m; return c.join(''); });
}

function toneExercise(item: LangWord, r: () => number): Exercise | null {
  const variants = toneVariants(item.py);
  if (variants.length !== 4) return null;
  const options = shuffle(variants, r);
  return { kind: 'tone', item: `w:${item.zh}`, word: zhWord(item), options, answer: options.indexOf(item.py) };
}

function distractorTiles(answer: string[], pool: string[], n: number, r: () => number) {
  const used = new Set(answer.map((t) => t.toLowerCase()));
  return pickN([...new Set(pool.filter((t) => !used.has(t.toLowerCase())))], n, r);
}

/** Build the sentence in the target language (from the support language), or the other way round. */
function buildExercise(s: LangSentence, into: Lang, r: () => number, pool: LangSentence[], kid: boolean): Exercise {
  const extra = kid ? 1 : 3;
  if (into === 'zh') {
    const tokens = zhTilesOf(s);
    const others = pool.filter((x) => x.id !== s.id).flatMap(zhTilesOf);
    const answer = tokens.map((t) => t.zh);
    const extras = distractorTiles(answer, others.map((t) => t.zh), extra, r).map((zh) => others.find((t) => t.zh === zh)!);
    const tiles = shuffle([...tokens, ...extras], r).map((t) => ({ text: t.zh, py: t.py || NAMES[t.zh]?.py, lang: 'zh' as const }));
    return { kind: 'build', item: `s:${s.id}`, prompt: enSentence(s), tiles, answers: zhOrders(answer), into };
  }
  const answer = enTiles(s.en);
  const others = pool.filter((x) => x.id !== s.id).flatMap((x) => enTiles(x.en));
  const tiles = shuffle([...answer, ...distractorTiles(answer, others, extra, r)], r).map((text) => ({ text, lang: 'en' as const }));
  const alts = s.enAlt.map(enTiles).filter((alt) => alt.every((w) => tiles.some((t) => t.text.toLowerCase() === w.toLowerCase())) && alt.length === answer.length);
  return { kind: 'build', item: `s:${s.id}`, prompt: zhSentence(s), tiles, answers: [answer, ...alts], into };
}

const TIME_WORDS = new Set(['今天', '明天', '昨天', '现在', '今年', '去年', '每天', '早上', '中午', '晚上', '星期六', '星期天', '星期五']);
const SUBJECTS = new Set(['我', '你', '他', '她', '我们', '你们', '他们', '妈妈', '爸爸']);

/** Chinese lets a time word sit before or after the subject: 我今天不能跑步 = 今天我不能跑步. Accept both orders. */
export function zhOrders(answer: string[]): string[][] {
  const out = [answer];
  // [time…] [subject] rest  ⇄  [subject] [time…] rest
  let k = 0;
  while (k < answer.length && TIME_WORDS.has(answer[k]!)) k++;
  if (k > 0 && SUBJECTS.has(answer[k]!)) out.push([answer[k]!, ...answer.slice(0, k), ...answer.slice(k + 1)]);
  if (SUBJECTS.has(answer[0]!)) {
    let j = 1;
    while (j < answer.length && TIME_WORDS.has(answer[j]!)) j++;
    if (j > 1) out.push([...answer.slice(1, j), answer[0]!, ...answer.slice(j)]);
  }
  return out;
}

export interface BuildOptions { mode: LangMode; seed?: number }

/** A lesson: meet each new word, practise it, then work with the lesson's sentences. */
export function buildLesson(lessonId: string, course: LangCourseId, opts: BuildOptions): Exercise[] {
  const lesson = lessonById(lessonId);
  if (!lesson) return [];
  const kid = opts.mode === 'kid';
  const r = rng(opts.seed ?? seedOf(`${course}:${lessonId}`));
  const target = course === 'zh-for-en' ? 'zh' : 'en';
  const support = target === 'zh' ? 'en' : 'zh';
  const pool = knownWords(lesson);
  const unit = UNITS.find((u) => u.n === lesson.unit)!;
  const unitSentences = unit.lessons.flatMap((l) => (l.n <= lesson.n ? l.sentences : []));
  const words = lesson.words.map((z) => WORD[z]!).filter((w) => drillable(w, course));
  const out: Exercise[] = [];

  // 1. Meet each new word, then recognise it straight away.
  for (const w of words.slice(0, kid ? 5 : 8)) {
    out.push({ kind: 'intro', item: `w:${w.zh}`, target: target === 'zh' ? zhWord(w) : enWord(w), support: support === 'zh' ? zhWord(w) : enWord(w), gram: !!w.gram });
    if (!w.gram) out.push(pickExercise(w, course, pool, r, { listen: false, pictures: kid && !!w.pic }));
  }
  // 2. Match the new words with their meanings.
  const pairWords = pickN(words.filter((w) => !w.gram), kid ? 4 : 5, r);
  if (pairWords.length >= 3) {
    const tgt = pairWords.map((w) => (target === 'zh' ? zhWord(w) : enWord(w)));
    const sup = pairWords.map((w) => (support === 'zh' ? zhWord(w) : enWord(w)));
    const order = shuffle(pairWords.map((_, i) => i), r);
    out.push({ kind: 'pairs', items: pairWords.map((w) => `w:${w.zh}`), left: tgt, right: order.map((i) => sup[i]!), rightItems: order.map((i) => `w:${pairWords[i]!.zh}`) });
  }
  // 3. Tones (Mandarin only): hear the word, pick its tones.
  if (target === 'zh') {
    const toneable = words.filter((w) => !w.gram && toneVariants(w.py).length === 4);
    const t = toneable.length ? toneExercise(toneable[Math.floor(r() * toneable.length)]!, r) : null;
    if (t) out.push(t);
  }
  // 4. Listen and pick.
  const listenWord = pickN(words.filter((w) => !w.gram), 1, r)[0];
  if (listenWord) out.push(pickExercise(listenWord, course, pool, r, { listen: true, pictures: false }));
  // 5. Sentences: alternate building in the target language and translating back.
  const sentences = kid ? lesson.sentences.slice(0, 3) : lesson.sentences;
  sentences.forEach((s, i) => out.push(buildExercise(s, i % 2 === 0 ? target : support, r, unitSentences, kid)));
  // 6. Grown-ups type one sentence: the English, either as the translation or as the target.
  if (!kid) {
    const s = lesson.sentences[lesson.sentences.length - 1]!;
    out.push({ kind: 'type', item: `s:${s.id}`, prompt: zhSentence(s), answers: [s.en, ...s.enAlt], into: 'en' });
  }
  // 7. Say it: the shortest sentence, in the target language.
  const speakIt = [...lesson.sentences].sort((a, b) => zhText(a).length - zhText(b).length)[kid ? 0 : 1] ?? lesson.sentences[0]!;
  out.push({ kind: 'speak', item: `s:${speakIt.id}`, say: target === 'zh' ? zhSentence(speakIt) : enSentence(speakIt), meaning: target === 'zh' ? enSentence(speakIt) : zhSentence(speakIt) });
  return out;
}

/** A practice session from review items (w:… words, s:… sentences). */
export function buildPractice(items: string[], course: LangCourseId, opts: BuildOptions): Exercise[] {
  const kid = opts.mode === 'kid';
  const r = rng(opts.seed ?? Date.now());
  const target: Lang = course === 'zh-for-en' ? 'zh' : 'en';
  const allWords = VOCAB.filter((w) => drillable(w, course));
  const out: Exercise[] = [];
  items.forEach((item, i) => {
    if (item.startsWith('w:')) {
      const w = WORD[item.slice(2)];
      if (!w || !drillable(w, course) || w.gram) return;
      out.push(pickExercise(w, course, allWords, r, { listen: i % 3 === 2, pictures: kid && !!w.pic }));
    } else if (item.startsWith('s:')) {
      const s = sentenceById(item.slice(2));
      if (!s) return;
      const unit = UNITS.find((u) => u.lessons.some((l) => l.sentences.includes(s)))!;
      out.push(buildExercise(s, i % 2 === 0 ? target : target === 'zh' ? 'en' : 'zh', r, unit.lessons.flatMap((l) => l.sentences), kid));
    }
  });
  return out;
}

// ── Checking answers ─────────────────────────────────────────────────────────────

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'], [/\byou're\b/g, 'you are'], [/\bhe's\b/g, 'he is'], [/\bshe's\b/g, 'she is'], [/\bit's\b/g, 'it is'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'],
  [/\bthat's\b/g, 'that is'], [/\bwhat's\b/g, 'what is'], [/\bwho's\b/g, 'who is'], [/\bwhen's\b/g, 'when is'], [/\bhere's\b/g, 'here is'], [/\blet's\b/g, 'let us'],
  [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'], [/\bdidn't\b/g, 'did not'], [/\bcan't\b/g, 'cannot'], [/\bcan not\b/g, 'cannot'],
  [/\bhaven't\b/g, 'have not'], [/\bi've\b/g, 'i have'], [/\bi'll\b/g, 'i will'], [/\bi'd\b/g, 'i would'], [/\bwon't\b/g, 'will not'],
];
const SPELLING: [RegExp, string][] = [[/\bmom\b/g, 'mum'], [/\bcolor\b/g, 'colour'], [/\bmovie\b/g, 'film'], [/\bcheck\b/g, 'bill'], [/\bsoccer\b/g, 'football'], [/\bpants\b/g, 'trousers'], [/\bok\b|\bokay\b/g, 'ok']];

/** Lower case, curly quotes straightened, contractions expanded, punctuation and articles of spelling unified. */
export function normaliseEn(text: string): string {
  let t = text.toLowerCase().replace(/[’‘`]/g, "'").replace(/[.!?,;:"]/g, ' ');
  for (const [re, to] of CONTRACTIONS) t = t.replace(re, to);
  for (const [re, to] of SPELLING) t = t.replace(re, to);
  return t.replace(/\s+/g, ' ').trim();
}

function distance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]!; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const tmp = d[j]!; d[j] = Math.min(d[j]! + 1, d[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; }
  }
  return d[b.length]!;
}

export type Verdict = { ok: boolean; typo?: boolean; best: string };

/** A typed English answer: right, right with a small typo, or wrong (with the closest correct answer). */
export function checkTyped(input: string, answers: string[]): Verdict {
  const got = normaliseEn(input);
  let best = answers[0]!, bestD = Infinity;
  for (const a of answers) {
    const d = distance(got, normaliseEn(a));
    if (d === 0) return { ok: true, best: a };
    if (d < bestD) { bestD = d; best = a; }
  }
  const allowed = normaliseEn(best).length >= 12 ? 2 : normaliseEn(best).length >= 6 ? 1 : 0;
  return bestD <= allowed ? { ok: true, typo: true, best } : { ok: false, best };
}

/** Tiles in order: case-insensitive for English, any accepted order. */
export function checkTiles(chosen: string[], answers: string[][]): boolean {
  const key = (xs: string[]) => xs.map((x) => x.toLowerCase()).join(' ');
  return answers.some((a) => key(a) === key(chosen));
}

const ZH_DIGITS: Record<string, string> = { 0: '零', 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十' };

/** Spoken Chinese: characters compared after removing punctuation; small numbers may be written as digits. */
export function spokenZhMatch(target: string, heard: string, mode: LangMode): { ok: boolean; score: number } {
  const clean = (s: string) => s.replace(/10/g, '十').replace(/\d/g, (d) => ZH_DIGITS[d] ?? d).replace(/[^\p{Script=Han}]/gu, '');
  const t = clean(target), h = clean(heard);
  if (!t || !h) return { ok: false, score: 0 };
  if (h.includes(t)) return { ok: true, score: 1 };
  const score = Math.max(0, 1 - distance(t, h) / t.length);
  return { ok: score >= (mode === 'kid' ? 0.6 : 0.75), score: Math.round(score * 100) / 100 };
}

/** Spoken English: words compared after normalising; most words must be there. */
export function spokenEnMatch(target: string, heard: string, mode: LangMode): { ok: boolean; score: number } {
  const t = normaliseEn(target).split(' ').filter(Boolean), h = new Set(normaliseEn(heard).split(' '));
  if (!t.length || !h.size) return { ok: false, score: 0 };
  const score = t.filter((w) => h.has(w)).length / t.length;
  return { ok: score >= (mode === 'kid' ? 0.6 : 0.75), score: Math.round(score * 100) / 100 };
}

// ── XP, streaks and review ─────────────────────────────────────────────────────────

export const DAILY_GOALS = [10, 20, 30, 50] as const;

/** XP for a finished lesson: 10, plus 5 for no mistakes. Practice: 1 per correct item, up to 10. */
export function lessonXp(kind: 'lesson' | 'practice', correct: number, total: number): number {
  if (total <= 0) return 0;
  if (kind === 'practice') return Math.min(10, Math.max(0, correct));
  return 10 + (correct >= total ? 5 : 0);
}

/** Consecutive days with XP, ending today or yesterday (a streak survives until the end of the next day). */
export function streakOf(days: string[], today: string): number {
  const set = new Set(days);
  const prev = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  let d = set.has(today) ? today : prev(today);
  let n = 0;
  while (set.has(d)) { n++; d = prev(d); }
  return n;
}

/** Leitner boxes: days until the next review after reaching each box. */
export const REVIEW_DAYS = [0, 1, 3, 7, 16, 35] as const;
export function nextReview(box: number, correct: boolean, now: number): { box: number; due: string } {
  const b = correct ? Math.min(5, box + 1) : 1;
  const days = correct ? REVIEW_DAYS[b]! : 0;
  return { box: b, due: new Date(now + days * 86_400_000).toISOString() };
}

/** Every item a lesson teaches (for review scheduling). */
export function lessonItems(lessonId: string, course: LangCourseId): string[] {
  const l = lessonById(lessonId);
  if (!l) return [];
  return [...l.words.filter((z) => drillable(WORD[z]!, course) && !WORD[z]!.gram).map((z) => `w:${z}`), ...l.sentences.map((s) => `s:${s.id}`)];
}
export const isLangItem = (x: string) => (x.startsWith('w:') && !!WORD[x.slice(2)]) || (x.startsWith('s:') && !!sentenceById(x.slice(2)));
export { SENTENCES };
