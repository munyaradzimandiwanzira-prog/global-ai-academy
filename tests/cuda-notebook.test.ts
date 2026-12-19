import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildNotebook, NOTEBOOK_PATH } from '../scripts/build-cuda-notebook';

describe('CUDA Colab notebook', () => {
  const md = readFileSync('content/tracks/cuda.md', 'utf8');

  it('is up to date with the course (run: npx tsx scripts/build-cuda-notebook.ts)', () => {
    expect(readFileSync(NOTEBOOK_PATH, 'utf8')).toBe(buildNotebook(md));
  });

  it('has a write cell and a compile-and-run cell for every program in the course', () => {
    const programs = [...md.matchAll(/^```cpp\n\/\/ file: (\S+)/gm)].map((m) => m[1]);
    const nb = JSON.parse(buildNotebook(md));
    const sources: string[] = nb.cells.map((c: { source: string[] }) => c.source.join(''));
    expect(programs.length).toBeGreaterThanOrEqual(15);
    for (const file of programs) {
      expect(sources.some((s) => s.startsWith(`%%writefile ${file}\n`))).toBe(true);
      expect(sources.some((s) => s.includes(`-o ${file!.replace('.cu', '')} ${file} &&`))).toBe(true);
    }
  });
});
