import { describe, expect, it } from 'vitest';
import { COURSES } from '../src/lib/courses';
import { THUMBS, thumbFor } from '../src/lib/thumbs';

describe('course thumbnails', () => {
  it('every course in the catalogue has its own thumbnail', () => {
    const missing = COURSES.filter((c) => !THUMBS[c.id]).map((c) => c.id);
    expect(missing).toEqual([]);
  });

  it('labels stay short enough to fit a card in two lines', () => {
    for (const [id, t] of Object.entries(THUMBS)) expect(t.label.length, id).toBeLessThanOrEqual(16);
  });

  it('falls back to the title for an unknown course', () => {
    expect(thumbFor('nope', 'Some Course')).toEqual({ label: 'Some Course', glyph: 'code' });
  });
});
