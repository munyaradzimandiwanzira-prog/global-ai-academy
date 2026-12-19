/**
 * Builds notebooks/cuda/cuda-course.ipynb from content/tracks/cuda.md, so learners can run every CUDA
 * program of the course on a free Colab GPU. Each `// file: name.cu` block becomes a %%writefile cell
 * followed by a compile-and-run cell. Run with: npx tsx scripts/build-cuda-notebook.ts
 * tests/cuda-notebook.test.ts fails if the committed notebook is out of date.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const NOTEBOOK_PATH = resolve(root, 'notebooks/cuda/cuda-course.ipynb');

type Cell = { cell_type: 'markdown' | 'code'; metadata: Record<string, never>; source: string[]; execution_count?: null; outputs?: [] };

const lines = (text: string) => text.split('\n').map((l, i, all) => (i < all.length - 1 ? l + '\n' : l));
const md = (text: string): Cell => ({ cell_type: 'markdown', metadata: {}, source: lines(text) });
const code = (text: string): Cell => ({ cell_type: 'code', metadata: {}, source: lines(text), execution_count: null, outputs: [] });

export function buildNotebook(markdown: string): string {
  const cells: Cell[] = [
    md([
      '# CUDA & GPU Programming: course notebook',
      '',
      'Every CUDA program from the [Global AI Academy CUDA course](https://skurulearning.com/learn/cuda), ready to run.',
      '',
      '1. Choose **Runtime › Change runtime type › T4 GPU** (free, subject to availability), then **Save**.',
      '2. Run the cells in order. Each program has a cell that writes the `.cu` file and a cell that compiles and runs it.',
      '3. Edit any program and run its two cells again to experiment.',
    ].join('\n')),
    code('!nvidia-smi\n!nvcc --version'),
  ];

  let lesson = '';
  const re = /^# (.+?) \{#[^}]+\}$|^```cpp\n(\/\/ file: (\S+)\n[\s\S]*?)^```$/gm;
  for (const m of markdown.matchAll(re)) {
    if (m[1]) { lesson = m[1]; continue; }
    const [, , source, file] = m;
    const exe = file!.replace(/\.cu$/, '');
    cells.push(md(`## ${lesson}: \`${file}\``));
    cells.push(code(`%%writefile ${file}\n${source!.trimEnd()}`));
    cells.push(code(`!nvcc -arch=native -o ${exe} ${file} && ./${exe}`));
  }

  cells.push(md([
    '## Next steps',
    '',
    '- Profile a program: `!nsys profile --stats=true ./matmul_tiled` (if Nsight Systems is installed on your runtime).',
    '- Check memory safety: `!compute-sanitizer ./vector_add`.',
    '- Try the Python versions from lesson 10 with `numba`, `cupy` and `torch`, which Colab usually has installed.',
  ].join('\n')));

  const notebook = {
    cells,
    metadata: {
      accelerator: 'GPU',
      colab: { provenance: [], gpuType: 'T4' },
      kernelspec: { display_name: 'Python 3', name: 'python3' },
      language_info: { name: 'python' },
    },
    nbformat: 4,
    nbformat_minor: 0,
  };
  return JSON.stringify(notebook, null, 1) + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = buildNotebook(readFileSync(resolve(root, 'content/tracks/cuda.md'), 'utf8'));
  mkdirSync(dirname(NOTEBOOK_PATH), { recursive: true });
  writeFileSync(NOTEBOOK_PATH, out);
  console.log(`wrote ${NOTEBOOK_PATH} (${JSON.parse(out).cells.length} cells)`);
}
