/**
 * Decides whether the Kids Zone shows 3D or the original 2D games.
 *
 * 3D only runs where it will be smooth: WebGL2 must work, and the device must not look like a
 * low-cost phone (little memory, few cores, Data Saver on). A child or parent can switch at any
 * time with the 3D / Simple toggle, and if 3D turns out slow in practice (see Stage3D's frame
 * check) the device is remembered as "simple" so it never stutters again.
 *
 * `?view=3d` or `?view=2d` in the address forces a mode, for testing.
 */
import { useCallback, useSyncExternalStore } from 'react';

export type KidsView = '3d' | '2d';
const KEY = 'kids.view';
const SLOW_KEY = 'kids.view.slow';
const listeners = new Set<() => void>();

interface NavigatorHints { deviceMemory?: number; connection?: { saveData?: boolean } }

let webgl2: boolean | null = null;
/** True when a WebGL2 context can actually be created (not just when the API exists). */
export function hasWebGL2(): boolean {
  if (webgl2 !== null) return webgl2;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    webgl2 = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

/** The reason 3D is off by default on this device, or null when 3D is fine. */
export function weakDeviceReason(): string | null {
  if (typeof window === 'undefined') return 'no window';
  if (!hasWebGL2()) return 'This device can’t show 3D graphics.';
  const n = navigator as Navigator & NavigatorHints;
  if (n.connection?.saveData) return 'Data Saver is on.';
  if (typeof n.deviceMemory === 'number' && n.deviceMemory < 4) return 'This device has little memory.';
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency < 4) return 'This device has few processor cores.';
  try { if (localStorage.getItem(SLOW_KEY) === '1') return '3D was slow on this device before.'; } catch { /* storage blocked */ }
  return null;
}

function forced(): KidsView | null {
  if (typeof location === 'undefined') return null;
  const v = new URLSearchParams(location.search).get('view');
  return v === '3d' || v === '2d' ? v : null;
}

function read(): KidsView {
  const f = forced();
  if (f) return f;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === '3d' && hasWebGL2()) return '3d';
    if (saved === '2d') return '2d';
  } catch { /* storage blocked: fall through to the device check */ }
  return weakDeviceReason() ? '2d' : '3d';
}

let current: KidsView | null = null;
const get = () => (current ??= read());
const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };

export function setKidsView(v: KidsView, remember = true) {
  if (v === '3d' && !hasWebGL2()) v = '2d';
  current = v;
  if (remember) try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

/** Called when 3D runs too slowly in practice: switch to 2D and remember it for this device. */
export function markSlow() {
  if (forced() === '3d') return; // testing: keep 3D
  try { localStorage.setItem(SLOW_KEY, '1'); localStorage.removeItem(KEY); } catch { /* ignore */ }
  setKidsView('2d', false);
}

/** True when 3D was forced in the address (tests, demos): skip the slow-frame fallback. */
export const isForced3D = () => forced() === '3d';

export function useKidsView(): [KidsView, (v: KidsView) => void, boolean] {
  const view = useSyncExternalStore(subscribe, get, () => '2d' as KidsView);
  const set = useCallback((v: KidsView) => {
    if (v === '3d') try { localStorage.removeItem(SLOW_KEY); } catch { /* ignore */ }
    setKidsView(v);
  }, []);
  return [view, set, typeof window !== 'undefined' && hasWebGL2()];
}

export const prefersReducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
