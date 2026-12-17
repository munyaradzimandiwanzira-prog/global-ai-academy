import { afterEach, describe, expect, it, vi } from 'vitest';
import highlights from '../worker/routes/highlights';
import { createD1 } from './helpers/d1';

describe('home page highlights cache', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('serves a cached answer that later middleware can still add headers to', async () => {
    // Cloudflare hands back cached responses with read-only headers, like Response.redirect's.
    const cached = Response.redirect('https://skurulearning.com/', 302);
    expect(() => cached.headers.set('x-test', '1')).toThrow();
    vi.stubGlobal('caches', { default: { match: vi.fn(async () => cached), put: vi.fn() } });
    const res = await highlights.request('https://skurulearning.com/', {}, { DB: createD1() } as unknown as Env);
    expect(res).not.toBe(cached);
    expect(() => res.headers.set('x-frame-options', 'DENY')).not.toThrow();
  });

  it('answers from the database and stores the answer on a miss', async () => {
    const put = vi.fn(async () => {});
    vi.stubGlobal('caches', { default: { match: vi.fn(async () => undefined), put } });
    const waitUntil = vi.fn();
    const res = await highlights.request('https://skurulearning.com/', {}, { DB: createD1() } as unknown as Env, { waitUntil, passThroughOnException() {} } as unknown as ExecutionContext);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ trending: [], stats: { learners: 0, countries: 0 } });
    expect(put).toHaveBeenCalledOnce();
    expect(waitUntil).toHaveBeenCalledOnce();
  });
});
