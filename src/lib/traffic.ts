import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const KEY = 'gaa:vid';
const WALL_KEY = 'gaa:wall';
const MAX_MS = 30 * 60_000;

/** A random id for this tab session only. The server hashes it with the day, so it can't follow anyone. */
export function visitorId() {
  try {
    let v = sessionStorage.getItem(KEY);
    if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20); sessionStorage.setItem(KEY, v); }
    return v;
  } catch {
    return Math.random().toString(36).slice(2, 14).padEnd(12, '0');
  }
}

/** The browser asked not to be tracked (Global Privacy Control or Do Not Track), or this is a dev build. */
const optedOut = () => import.meta.env.DEV || navigator.doNotTrack === '1' || !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;

function send(path: string, payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  // sendBeacon survives the tab closing; fetch keepalive is the fallback.
  if (payload.x && navigator.sendBeacon?.(path, new Blob([body], { type: 'application/json' }))) return;
  void fetch(path, { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body }).catch(() => {});
}

/**
 * Visible time on the current page: the clock only runs while the tab is in front, so a page left
 * open in the background doesn't look like an hour of study.
 */
function useVisibleClock() {
  const state = useRef({ start: performance.now(), total: 0, visible: true });
  useEffect(() => {
    const s = state.current;
    s.visible = document.visibilityState === 'visible';
    const onVis = () => {
      const now = performance.now();
      if (s.visible) s.total += now - s.start;
      s.visible = document.visibilityState === 'visible';
      s.start = now;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  /** Visible milliseconds since the last reset, then starts again from zero. Stable across renders. */
  return useCallback(() => {
    const s = state.current;
    const now = performance.now();
    const ms = s.total + (s.visible ? now - s.start : 0);
    s.total = 0;
    s.start = now;
    return Math.min(MAX_MS, Math.round(ms));
  }, []);
}

/**
 * Counts a page view on every route change, and tells the server how long the previous page was
 * open (used only for signed-in learners). Respects Global Privacy Control and Do Not Track.
 */
export function usePageViews() {
  const { pathname } = useLocation();
  const first = useRef(true);
  const current = useRef<string | null>(null);
  const lap = useVisibleClock();

  useEffect(() => {
    if (optedOut()) return;
    // Only the first view of a session carries the referrer: later ones are internal navigation.
    const r = first.current ? document.referrer : '';
    first.current = false;
    const prev = current.current;
    const d = prev ? lap() : (lap(), undefined);
    current.current = pathname;
    const t = setTimeout(() => send('/api/t', { p: pathname, r, v: visitorId(), ...(prev && d ? { dp: prev, d } : {}) }), 300);
    return () => clearTimeout(t);
  }, [pathname, lap]);

  // The tab is closing or being hidden for good: report the time on the last page.
  useEffect(() => {
    if (optedOut()) return;
    const onHide = () => {
      if (document.visibilityState !== 'hidden' || !current.current) return;
      const d = lap();
      if (d > 1000) send('/api/t', { p: current.current, v: visitorId(), dp: current.current, d, x: true });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [lap]);
}

/** Counts that the sign-up wall was shown on this page (once per page per tab session). */
export function countWallShown(pathname: string) {
  if (optedOut()) return;
  try {
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(WALL_KEY) ?? '[]'));
    if (seen.has(pathname)) return;
    seen.add(pathname);
    sessionStorage.setItem(WALL_KEY, JSON.stringify([...seen].slice(-50)));
  } catch { /* storage blocked: count anyway */ }
  send('/api/t/wall', { p: pathname, v: visitorId() });
}
