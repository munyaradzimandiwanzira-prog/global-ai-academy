import { describe, expect, it } from 'vitest';
import { buildLesson, buildPractice, checkTiles, checkTyped, enTiles, lessonItems, lessonXp, nextReview, normaliseEn, spokenEnMatch, spokenZhMatch, streakOf, toneVariants, zhOrders, type Exercise } from '../shared/lang/engine';
import { LESSONS, SENTENCES } from '../shared/lang/zh-en';

const COURSES = ['zh-for-en', 'en-for-zh'] as const;
const MODES = ['adult', 'kid'] as const;

describe('lesson builder', () => {
  it('builds a valid, solvable lesson for every lesson, course and mode', () => {
    for (const l of LESSONS) for (const course of COURSES) for (const mode of MODES) {
      const ex = buildLesson(l.id, course, { mode });
      const where = `${l.id} ${course} ${mode}`;
      expect(ex.length, where).toBeGreaterThanOrEqual(mode === 'kid' ? 6 : 10);
      expect(ex.length, where).toBeLessThanOrEqual(mode === 'kid' ? 20 : 26);
      for (const e of ex) assertSolvable(e, where);
      if (mode === 'kid') expect(ex.some((e) => e.kind === 'type'), `${where}: no typing for children`).toBe(false);
      expect(ex.at(-1)?.kind, where).toBe('speak');
    }
  });

  it('is deterministic for a given seed', () => {
    expect(buildLesson('u3l2', 'zh-for-en', { mode: 'adult', seed: 42 })).toEqual(buildLesson('u3l2', 'zh-for-en', { mode: 'adult', seed: 42 }));
  });

  it('never drills grammar particles as English vocabulary', () => {
    for (const l of LESSONS) for (const e of buildLesson(l.id, 'en-for-zh', { mode: 'adult' })) {
      if (e.kind === 'intro') expect(e.gram, `${l.id} ${e.item}`).toBe(false);
    }
  });

  it('builds practice from review items', () => {
    const ex = buildPractice(['w:苹果', 's:u1l3s1', 'w:吗', 's:nope', 'w:猫'], 'zh-for-en', { mode: 'adult', seed: 1 });
    expect(ex.map((e) => e.kind)).toEqual(['pick', 'build', 'pick']);
    ex.forEach((e) => assertSolvable(e, 'practice'));
  });
});

function assertSolvable(e: Exercise, where: string) {
  if (e.kind === 'pick') {
    expect(e.answer, where).toBeGreaterThanOrEqual(0);
    expect(new Set(e.options.map((o) => o.text)).size, `${where}: options are distinct`).toBe(e.options.length);
  }
  if (e.kind === 'tone') expect(e.options[e.answer], where).toBe(e.word.py);
  if (e.kind === 'pairs') { expect(e.left.length).toBe(e.right.length); expect([...e.rightItems].sort()).toEqual([...e.items].sort()); }
  if (e.kind === 'build') {
    // The first accepted answer can be made from the tiles on offer.
    const bag = e.tiles.map((t) => t.text.toLowerCase());
    for (const w of e.answers[0]!) { const i = bag.indexOf(w.toLowerCase()); expect(i, `${where}: tile "${w}"`).toBeGreaterThanOrEqual(0); bag.splice(i, 1); }
  }
}

describe('checking answers', () => {
  it('accepts contractions, US spellings and small typos; rejects wrong answers', () => {
    expect(checkTyped("I'm fine, thank you.", ["I'm fine, thank you."]).ok).toBe(true);
    expect(checkTyped('i am fine thank you', ["I'm fine, thank you."]).ok).toBe(true);
    expect(checkTyped('My mom is a teacher', ['My mum is a teacher.']).ok).toBe(true);
    expect(checkTyped('What colour do you lke?', ['What colour do you like?'])).toMatchObject({ ok: true, typo: true });
    expect(checkTyped('He is a teacher', ["He isn't a teacher."]).ok).toBe(false);
    expect(checkTyped('cat', ['dog']).ok).toBe(false);
    expect(normaliseEn("You’re welcome!")).toBe('you are welcome');
  });

  it('accepts a time word before or after the subject in Chinese', () => {
    const orders = zhOrders(['今天', '我', '不', '能', '跑步']);
    expect(checkTiles(['我', '今天', '不', '能', '跑步'], orders)).toBe(true);
    expect(checkTiles(['今天', '我', '不', '能', '跑步'], orders)).toBe(true);
    expect(checkTiles(['我', '不', '今天', '能', '跑步'], orders)).toBe(false);
    expect(zhOrders(['我', '每天', '早上', '六', '点', '起床'])).toContainEqual(['每天', '早上', '我', '六', '点', '起床']);
  });

  it('compares English tiles without case', () => {
    expect(checkTiles(['i', 'am', 'a', 'student'], [enTiles('I am a student.')])).toBe(true);
    expect(enTiles("Let's watch a film together!")).toEqual(["Let's", 'watch', 'a', 'film', 'together']);
  });

  it('marks spoken answers fairly', () => {
    expect(spokenZhMatch('我很好，谢谢。', '我很好谢谢', 'adult').ok).toBe(true);
    expect(spokenZhMatch('我今年十八岁。', '我今年18岁', 'adult').ok).toBe(true);
    expect(spokenZhMatch('你叫什么名字？', '你叫什么名子', 'adult').ok).toBe(true);
    expect(spokenZhMatch('你叫什么名字？', '我喜欢狗', 'adult').ok).toBe(false);
    expect(spokenEnMatch("I'm fine, thank you.", 'I am fine thank you', 'adult').ok).toBe(true);
    expect(spokenEnMatch('Where do you live?', 'where you live', 'kid').ok).toBe(true);
    expect(spokenEnMatch('Where do you live?', 'hello', 'adult').ok).toBe(false);
  });

  it('makes four tone versions of a pinyin word', () => {
    expect(toneVariants('māo')).toEqual(['māo', 'máo', 'mǎo', 'mào']);
    expect(toneVariants('lǚyóu')).toEqual(['lǖyóu', 'lǘyóu', 'lǚyóu', 'lǜyóu']);
    expect(toneVariants('ma')).toEqual([]);
  });
});

describe('XP, streaks and review', () => {
  it('gives 10 XP a lesson and 5 more for no mistakes', () => {
    expect(lessonXp('lesson', 12, 12)).toBe(15);
    expect(lessonXp('lesson', 9, 12)).toBe(10);
    expect(lessonXp('practice', 14, 15)).toBe(10);
    expect(lessonXp('lesson', 0, 0)).toBe(0);
  });

  it('counts a streak that survives until the end of the next day', () => {
    expect(streakOf(['2026-12-17', '2026-12-18', '2026-12-19'], '2026-12-19')).toBe(3);
    expect(streakOf(['2026-12-17', '2026-12-18'], '2026-12-19')).toBe(2);
    expect(streakOf(['2026-12-16', '2026-12-18'], '2026-12-19')).toBe(1);
    expect(streakOf(['2026-12-16'], '2026-12-19')).toBe(0);
  });

  it('moves items through Leitner boxes', () => {
    const now = Date.parse('2026-12-19T10:00:00Z');
    expect(nextReview(1, true, now)).toEqual({ box: 2, due: '2026-12-22T10:00:00.000Z' });
    expect(nextReview(5, true, now).box).toBe(5);
    expect(nextReview(4, false, now)).toEqual({ box: 1, due: '2026-12-19T10:00:00.000Z' });
  });

  it('lists every item a lesson teaches', () => {
    expect(lessonItems('u1l1', 'en-for-zh')).not.toContain('w:吗');
    expect(lessonItems('u1l1', 'zh-for-en')).toContain('w:你好');
    expect(lessonItems('u1l1', 'zh-for-en').filter((i) => i.startsWith('s:'))).toHaveLength(4);
    expect(SENTENCES.length).toBeGreaterThan(150);
  });
});
