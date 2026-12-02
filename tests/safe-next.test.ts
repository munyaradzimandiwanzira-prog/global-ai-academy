import { describe, expect, it } from 'vitest';
import { safeNext } from '../src/lib/utils';

describe('safeNext keeps post-login redirects on this site', () => {
  it('allows ordinary in-site paths', () => {
    expect(safeNext('/dashboard')).toBe('/dashboard');
    expect(safeNext('/learn/python?step=2#run', '/')).toBe('/learn/python?step=2#run');
  });
  it('refuses other sites and tricks that become them', () => {
    for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', '/\n/evil.com', '/\r//evil.com', ' /dashboard', 'evil.com', '', null, undefined]) {
      expect(safeNext(bad as string | null | undefined, '/home')).toBe('/home');
    }
  });
});
