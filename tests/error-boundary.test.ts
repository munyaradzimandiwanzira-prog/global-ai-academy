import { describe, expect, it } from 'vitest';
import { failedModuleUrl } from '../src/components/ErrorBoundary';

describe('failed chunk loads', () => {
  it('finds the file a failed lazy import asked for', () => {
    expect(failedModuleUrl('Failed to fetch dynamically imported module: https://skurulearning.com/assets/Home-C96Y0Trz.js')).toBe('https://skurulearning.com/assets/Home-C96Y0Trz.js');
    expect(failedModuleUrl("Importing a module script failed. 'https://x.test/assets/a-1.mjs'")).toBe('https://x.test/assets/a-1.mjs');
    expect(failedModuleUrl('Something else went wrong')).toBeNull();
  });
});
