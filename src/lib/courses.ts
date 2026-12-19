/**
 * Everything a learner can take, as one list of courses: the lesson tracks plus the Cambridge
 * English and Maths courses, the Kids Zone and Graph Lab. Used by the public catalogue (/courses)
 * and the home page rows, so both describe a course the same way.
 */
import { catalog } from '@/lib/catalog';
import { CATEGORY_LABELS, CATEGORY_ORDER, type CatalogTrack, type Level, type TrackCategory } from '@shared/content';
import { FEATURED_COURSES, OFFERINGS, TRACK_ADDED } from '@shared/offerings';

/** Subjects for filtering: the track topics plus the Cambridge and language courses. */
export type Subject = TrackCategory | 'cambridge' | 'languages';
export const SUBJECTS: { id: Subject; label: string }[] = [
  ...CATEGORY_ORDER.map((id) => ({ id, label: CATEGORY_LABELS[id] })),
  { id: 'cambridge', label: 'Cambridge (school subjects)' },
  { id: 'languages', label: 'Languages' },
];

export type Format = 'self-paced' | 'course' | 'games' | 'lab';
export const FORMATS: { id: Format; label: string; hint: string }[] = [
  { id: 'self-paced', label: 'Self-paced track', hint: 'Short lessons with code you run, at your own pace' },
  { id: 'course', label: 'Weekly course', hint: 'A guided course by week or unit, with reports for teachers' },
  { id: 'games', label: 'Learning games', hint: 'Levels to play, for children' },
  { id: 'lab', label: 'Work simulation', hint: 'Real tasks in a pretend job' },
];

/** free: all of it. preview: the first lessons free, then Plus. */
export type Price = 'free' | 'preview';
export const PRICES: { id: Price; label: string }[] = [
  { id: 'free', label: 'Free' },
  { id: 'preview', label: 'Free start, then Plus' },
];

/** Length by number of lessons: what a learner can picture, and it splits the tracks evenly. */
export type Length = 'short' | 'medium' | 'long';
export const LENGTHS: { id: Length; label: string; test: (lessons: number) => boolean }[] = [
  { id: 'short', label: 'Up to 8 lessons', test: (n) => n <= 8 },
  { id: 'medium', label: '9–11 lessons', test: (n) => n >= 9 && n <= 11 },
  { id: 'long', label: '12 lessons or more', test: (n) => n >= 12 },
];

export const LEVELS: { id: Level; label: string }[] = [
  { id: 'kids', label: 'Children' },
  { id: 'beginner', label: 'Entry level' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export interface Course {
  id: string;
  title: string;
  summary: string;
  href: string;
  subject: Subject;
  subjectLabel: string;
  format: Format;
  price: Price;
  /** What the price line says, e.g. "Free" or "3 lessons free, then Plus". */
  priceText: string;
  level: Level;
  /** Number of lessons, for lesson tracks (other courses are measured in weeks, units or levels). */
  lessons: number | null;
  /** Estimated study minutes for lesson tracks. */
  minutes: number | null;
  /** What the length line says, e.g. "12 lessons · about 1 h" or "36 weeks". */
  lengthText: string;
  short: string;
  color: string;
  /** ISO date the course was added, where we know it. */
  added: string | null;
  order: number;
}

/** Same wording as the track page: "about N h", never less than an hour. */
const hoursText = (minutes: number) => `about ${Math.max(1, Math.round(minutes / 60))} h`;

const fromTracks: Course[] = catalog
  .filter((t) => t.category !== 'kids')
  .map((t: CatalogTrack): Course => {
    const preview = t.premium ? Math.min(t.preview ?? 3, t.lessons.length) : t.lessons.length;
    return {
      id: t.id,
      title: t.title,
      summary: t.summary,
      href: `/learn/${t.id}`,
      subject: t.category,
      subjectLabel: CATEGORY_LABELS[t.category],
      format: 'self-paced',
      price: t.premium ? 'preview' : 'free',
      priceText: t.premium ? `${preview} lessons free, then Plus` : 'Free',
      level: t.level,
      lessons: t.lessons.length,
      minutes: t.totalMinutes,
      lengthText: `${t.lessons.length} lessons · ${hoursText(t.totalMinutes)}`,
      short: t.short,
      color: t.color,
      added: TRACK_ADDED[t.id] ?? null,
      order: t.order,
    };
  });

const { esl, maths, kids, lab, languages } = OFFERINGS;
const others: Course[] = [
  {
    id: 'cambridge-esl', title: 'English as a Second Language', short: 'ESL', color: '#23807F',
    summary: `Speaking, listening, reading and writing for ages ${esl.ages}, following Cambridge levels, with Zuva as a patient tutor and reports for teachers.`,
    href: '/cambridge/esl', subject: 'cambridge', subjectLabel: 'Cambridge (school subjects)', format: 'course',
    price: 'preview', priceText: `First ${esl.freeWeeks} weeks free, then Plus`, level: 'kids',
    lessons: null, minutes: null, lengthText: `${esl.weeks} weeks · ${esl.bands} age bands`, added: esl.added, order: 1,
  },
  {
    id: 'cambridge-maths', title: 'Primary Maths', short: 'MATHS', color: '#C8963E',
    summary: `Number, geometry and data for Cambridge Primary Stages 1–${maths.stages}, taught through games, with help in English or Portuguese.`,
    href: '/cambridge/maths', subject: 'cambridge', subjectLabel: 'Cambridge (school subjects)', format: 'course',
    price: 'preview', priceText: `First ${maths.freeUnitsPerStage} units of each stage free, then Plus`, level: 'kids',
    lessons: null, minutes: null, lengthText: `${maths.units} units · Stages 1–${maths.stages}`, added: maths.added, order: 2,
  },
  {
    id: 'kids-zone', title: 'Kids Zone', short: 'KIDS', color: '#B4472A',
    summary: 'Coding, science and maths games for ages 5–14, mapped to Cambridge stages, with Zuva cheering from the side.',
    href: '/kids', subject: 'kids', subjectLabel: CATEGORY_LABELS.kids, format: 'games',
    price: 'free', priceText: 'Free', level: 'kids',
    lessons: null, minutes: null, lengthText: `${kids.games} games · ${kids.levels} levels`, added: null, order: 3,
  },
  {
    id: 'graph-lab', title: 'Graph Lab work placements', short: 'LAB', color: '#1F3A5F',
    summary: 'Do a data job for a week: answer tickets from a manager with real graph queries, in a simulated company.',
    href: '/lab', subject: 'databases', subjectLabel: CATEGORY_LABELS.databases, format: 'lab',
    price: 'preview', priceText: 'One placement free, then Plus', level: 'intermediate',
    lessons: null, minutes: null, lengthText: `${lab.placements} placements · ${lab.tickets} tickets`, added: null, order: 4,
  },
  {
    id: 'mandarin', title: 'Mandarin Chinese with Zuva', short: 'ZH', color: '#B4472A',
    summary: 'Duolingo-style lessons for English speakers: pinyin, tones, characters, speaking practice and role-plays with Zuva. For adults and children.',
    href: '/languages/zh-for-en', subject: 'languages', subjectLabel: 'Languages', format: 'course',
    price: 'preview', priceText: `First ${languages.freeUnits} units free, then Plus`, level: 'beginner',
    lessons: languages.lessons, minutes: null, lengthText: `${languages.lessons} lessons · ${languages.levels}`, added: languages.added, order: 5,
  },
  {
    id: 'english-zh', title: '学英语 English for Chinese speakers', short: 'EN', color: '#1F5F8B',
    summary: '给说中文的学习者：用中文讲解，从 Hello 到日常对话，和 Zuva 一起练口语。Bite-size English lessons with explanations in Chinese.',
    href: '/languages/en-for-zh', subject: 'languages', subjectLabel: 'Languages', format: 'course',
    price: 'preview', priceText: `First ${languages.freeUnits} units free, then Plus`, level: 'beginner',
    lessons: languages.lessons, minutes: null, lengthText: `${languages.lessons} lessons · ${languages.levels}`, added: languages.added, order: 6,
  },
];

export const COURSES: Course[] = [...others, ...fromTracks];
const byId = new Map(COURSES.map((c) => [c.id, c]));
export const courseById = (id: string) => byId.get(id);

export const featuredCourses = () => FEATURED_COURSES.map((id) => byId.get(id)).filter((c): c is Course => !!c);
export const recentCourses = (n = 8) => COURSES.filter((c) => c.added).sort((a, b) => b.added!.localeCompare(a.added!) || a.order - b.order).slice(0, n);
/** Short tracks (up to 8 lessons) you can finish in an afternoon, entry level first. */
export const quickStarts = (n = 8) => COURSES
  .filter((c) => c.lessons !== null && c.lessons <= 8 && c.level !== 'advanced')
  .sort((a, b) => (a.level === 'beginner' ? 0 : 1) - (b.level === 'beginner' ? 0 : 1) || a.minutes! - b.minutes!)
  .slice(0, n);
/** The course a site path belongs to ("/learn/python/variables" → python). */
export function courseOfPath(path: string): Course | undefined {
  const learn = /^\/learn\/([^/]+)/.exec(path);
  if (learn) return byId.get(learn[1]!);
  if (path.startsWith('/cambridge/esl')) return byId.get('cambridge-esl');
  if (path.startsWith('/cambridge/maths')) return byId.get('cambridge-maths');
  if (path.startsWith('/kids')) return byId.get('kids-zone');
  if (path.startsWith('/lab')) return byId.get('graph-lab');
  if (path.startsWith('/languages/zh-for-en')) return byId.get('mandarin');
  if (path.startsWith('/languages/en-for-zh')) return byId.get('english-zh');
  return undefined;
}

export interface CourseFilters {
  q: string;
  subject: Subject[];
  format: Format[];
  price: Price[];
  length: Length[];
  level: Level[];
}
export type CourseSort = 'recommended' | 'newest' | 'shortest' | 'az';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

/** Filters and sorts courses. Within a filter, options are OR; between filters, AND. */
export function filterCourses(list: Course[], f: CourseFilters, sort: CourseSort = 'recommended'): Course[] {
  const words = norm(f.q).split(/\s+/).filter(Boolean);
  const out = list.filter((c) => {
    if (f.subject.length && !f.subject.includes(c.subject)) return false;
    if (f.format.length && !f.format.includes(c.format)) return false;
    if (f.price.length && !f.price.includes(c.price)) return false;
    if (f.level.length && !f.level.includes(c.level)) return false;
    if (f.length.length && (c.lessons === null || !LENGTHS.some((l) => f.length.includes(l.id) && l.test(c.lessons!)))) return false;
    if (words.length) {
      const hay = norm(`${c.title} ${c.summary} ${c.subjectLabel} ${c.short}`);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const rank = new Map(FEATURED_COURSES.map((id, i) => [id, i]));
  const cmp: Record<CourseSort, (a: Course, b: Course) => number> = {
    recommended: (a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99) || CATEGORY_ORDER.indexOf(a.subject as TrackCategory) - CATEGORY_ORDER.indexOf(b.subject as TrackCategory) || a.order - b.order,
    newest: (a, b) => (b.added ?? '').localeCompare(a.added ?? '') || a.order - b.order,
    shortest: (a, b) => (a.lessons ?? Infinity) - (b.lessons ?? Infinity) || (a.minutes ?? 0) - (b.minutes ?? 0) || a.title.localeCompare(b.title),
    az: (a, b) => a.title.localeCompare(b.title),
  };
  return out.sort(cmp[sort]);
}
