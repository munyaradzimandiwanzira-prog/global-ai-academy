import { afterEach, describe, expect, it, vi } from 'vitest';
import { ESL_BANDS, ESL_FREE_WEEKS, ESL_WEEKS } from '../shared/esl-curriculum';
import { MATHS_FREE_ORDER, MATHS_UNITS } from '../shared/maths';
import { KID_GAMES } from '../shared/kids-games';
import { SCENARIOS } from '../src/features/graph/scenarios';
import { FEATURED_COURSES, OFFERINGS, TRACK_ADDED } from '../shared/offerings';
import { COURSES, courseOfPath, filterCourses, quickStarts, recentCourses, type CourseFilters } from '../src/lib/courses';
import { courseKey } from '../worker/routes/highlights';
import { syncToBrevo } from '../worker/routes/newsletter';
import { createD1 } from './helpers/d1';

const none: CourseFilters = { q: '', subject: [], format: [], price: [], length: [], level: [] };

describe('catalogue facts stay true', () => {
  it('matches the real English, Maths, Kids Zone and Graph Lab content', () => {
    expect(OFFERINGS.esl.weeks).toBe(ESL_WEEKS.length);
    expect(OFFERINGS.esl.freeWeeks).toBe(ESL_FREE_WEEKS);
    expect(OFFERINGS.esl.bands).toBe(ESL_BANDS.length);
    expect(OFFERINGS.esl.ages).toBe(`${ESL_BANDS[0]!.minAge}–${ESL_BANDS.at(-1)!.maxAge}`);
    expect(OFFERINGS.maths.units).toBe(MATHS_UNITS.length);
    expect(OFFERINGS.maths.stages).toBe(new Set(MATHS_UNITS.map((u) => u.stage)).size);
    expect(OFFERINGS.maths.freeUnitsPerStage).toBe(MATHS_FREE_ORDER);
    expect(OFFERINGS.kids.games).toBe(KID_GAMES.length);
    expect(OFFERINGS.kids.levels).toBe(KID_GAMES.reduce((n, g) => n + g.levels, 0));
    expect(OFFERINGS.lab.placements).toBe(SCENARIOS.length);
    expect(OFFERINGS.lab.tickets).toBe(SCENARIOS.reduce((n, s) => n + s.tasks.length, 0));
  });
  it('only names courses that exist', () => {
    const ids = new Set(COURSES.map((c) => c.id));
    for (const id of [...FEATURED_COURSES, ...Object.keys(TRACK_ADDED)]) expect(ids, id).toContain(id);
    expect(ids.size).toBe(COURSES.length);
  });
});

describe('filtering the catalogue', () => {
  it('shows everything with no filters', () => {
    expect(filterCourses(COURSES, none)).toHaveLength(COURSES.length);
  });
  it('keeps only free courses when asked', () => {
    const free = filterCourses(COURSES, { ...none, price: ['free'] });
    expect(free.length).toBeGreaterThan(5);
    expect(free.every((c) => c.price === 'free' && c.priceText === 'Free')).toBe(true);
  });
  it('ORs options within a filter and ANDs between filters', () => {
    const either = filterCourses(COURSES, { ...none, subject: ['ai', 'agentic'] });
    expect(either.some((c) => c.subject === 'ai') && either.some((c) => c.subject === 'agentic')).toBe(true);
    const both = filterCourses(COURSES, { ...none, subject: ['ai', 'agentic'], price: ['free'] });
    expect(both.every((c) => ['ai', 'agentic'].includes(c.subject) && c.price === 'free')).toBe(true);
  });
  it('filters by length using lessons, and leaves out courses not measured in lessons', () => {
    const short = filterCourses(COURSES, { ...none, length: ['short'] });
    const long = filterCourses(COURSES, { ...none, length: ['long'] });
    expect(short.length).toBeGreaterThan(5);
    expect(short.every((c) => c.lessons !== null && c.lessons <= 8)).toBe(true);
    expect(long.every((c) => c.lessons! >= 12)).toBe(true);
  });
  it('searches titles and summaries, ignoring case and accents', () => {
    expect(filterCourses(COURSES, { ...none, q: 'PYTHON' }).map((c) => c.id)).toContain('python');
    expect(filterCourses(COURSES, { ...none, q: 'english' }).map((c) => c.id)).toContain('cambridge-esl');
    expect(filterCourses(COURSES, { ...none, q: 'zzzz-nothing' })).toHaveLength(0);
  });
  it('sorts newest, shortest and A to Z', () => {
    expect(filterCourses(COURSES, none, 'newest')[0]!.added).toBe(recentCourses(1)[0]!.added);
    const shortest = filterCourses(COURSES, none, 'shortest').filter((c) => c.lessons !== null).map((c) => c.lessons!);
    expect(shortest).toEqual([...shortest].sort((a, b) => a - b));
    const az = filterCourses(COURSES, none, 'az').map((c) => c.title);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b)));
  });
  it('quick starts are short and not advanced', () => {
    expect(quickStarts().length).toBeGreaterThan(3);
    expect(quickStarts().every((c) => c.lessons! <= 8 && c.level !== 'advanced')).toBe(true);
  });
});

describe('trending: the server and the site agree on which course a page belongs to', () => {
  it.each([
    ['/learn/python', 'python'], ['/learn/python/variables', 'python'], ['/cambridge/esl/week/3', 'cambridge-esl'],
    ['/cambridge/maths/fractions3', 'cambridge-maths'], ['/kids/maze', 'kids-zone'], ['/lab/skuru-onboarding', 'graph-lab'],
  ])('%s → %s', (path, id) => {
    expect(courseKey(path)).toBe(id);
    expect(courseOfPath(path)?.id).toBe(id);
  });
  it('ignores pages that are not courses', () => {
    for (const p of ['/pricing', '/kids/curriculum', '/', '/careers']) expect(courseKey(p)).toBeNull();
  });
});

describe('newsletter: adding confirmed addresses to Brevo', () => {
  afterEach(() => vi.unstubAllGlobals());
  const setup = () => {
    const db = createD1();
    const add = (email: string, status: string, synced = 0) => db.raw.prepare('INSERT INTO newsletter_subscribers (email, status, requested_at, synced) VALUES (?, ?, ?, ?)').run(email, status, '2026-12-17T00:00:00Z', synced);
    add('a@example.com', 'confirmed'); add('b@example.com', 'pending'); add('c@example.com', 'confirmed', 1);
    return db;
  };

  it('waits until the list is configured', async () => {
    const db = setup();
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    expect(await syncToBrevo({ DB: db, BREVO_API_KEY: 'k' } as unknown as Env)).toBe(0);
    expect(f).not.toHaveBeenCalled();
  });

  it('adds only confirmed, unsynced addresses to the list, once', async () => {
    const db = setup();
    const f = vi.fn(async () => new Response(null, { status: 201 })); vi.stubGlobal('fetch', f);
    expect(await syncToBrevo({ DB: db, BREVO_API_KEY: 'k', BREVO_NEWSLETTER_LIST_ID: '7' } as unknown as Env)).toBe(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/contacts');
    expect(JSON.parse(String(init.body))).toEqual({ email: 'a@example.com', listIds: [7], updateEnabled: true });
    expect(await syncToBrevo({ DB: db, BREVO_API_KEY: 'k', BREVO_NEWSLETTER_LIST_ID: '7' } as unknown as Env)).toBe(0);
  });

  it('keeps an address for later when Brevo refuses', async () => {
    const db = setup();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await syncToBrevo({ DB: db, BREVO_API_KEY: 'k', BREVO_NEWSLETTER_LIST_ID: '7' } as unknown as Env)).toBe(0);
    expect(db.raw.prepare("SELECT synced FROM newsletter_subscribers WHERE email = 'a@example.com'").get()).toEqual({ synced: 0 });
  });
});
