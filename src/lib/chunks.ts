/** Recovering from a lazy page file that failed to load (usually right after a deploy). */

/** The file a failed lazy import asked for, from the browser's error message. */
export function failedModuleUrl(message: string): string | null {
  const m = /(https?:\/\/[^\s'"]+\.m?js)/.exec(message);
  return m ? m[1]! : null;
}

/**
 * Reloads after a failed chunk load. First the failed file is fetched again past the browser's
 * cache: if a bad answer for it was cached during a deploy, that replaces it, so the reload works.
 */
export async function reloadFresh(message: string) {
  const url = failedModuleUrl(message);
  if (url && new URL(url).origin === location.origin) {
    try { await fetch(url, { cache: 'reload', credentials: 'same-origin' }); } catch { /* offline: reload anyway */ }
  }
  location.reload();
}
