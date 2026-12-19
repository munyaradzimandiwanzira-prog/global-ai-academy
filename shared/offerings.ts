/**
 * Facts about the courses that aren't lesson tracks (the Cambridge courses, Kids Zone, Graph Lab),
 * kept small so the public catalogue and the home page don't load whole curricula to show a card.
 * `tests/courses.test.ts` checks every number here against the real course data.
 */
export const OFFERINGS = {
  esl: { weeks: 36, freeWeeks: 4, bands: 8, ages: '2–20', added: '2026-11-07' },
  maths: { units: 35, stages: 6, freeUnitsPerStage: 2, added: '2026-11-08' },
  kids: { games: 18, levels: 93 },
  lab: { placements: 6, tickets: 35 },
  languages: { units: 10, lessons: 40, freeUnits: 2, levels: 'HSK 1–2 · CEFR A1–A2', added: '2026-12-19' },
} as const;

/** Lesson tracks whose add date we know (the code history before 6 Nov 2026 was squashed). */
export const TRACK_ADDED: Record<string, string> = {
  transformers: '2026-11-28',
  'deep-learning': '2026-11-28',
  cuda: '2026-12-19',
};

/** Hand-picked for the home page "Featured" row, in order. */
export const FEATURED_COURSES = ['start-here', 'python', 'cambridge-esl', 'agentic-engineering', 'kids-zone', 'graph-lab', 'html', 'rag'];
