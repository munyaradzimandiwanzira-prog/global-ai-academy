/** Recovering from a lazy page file that failed to load (usually right after a deploy). */

/** The file a failed lazy import asked for, from the browser's error message. */
export function failedModuleUrl(message: string): string | null {
  const m = /(https?:\/\/[^\s'"]+\.m?js)/.exec(message);
  return m ? m[1]! : null;
}
