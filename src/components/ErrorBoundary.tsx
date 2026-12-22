import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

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

/** Catches render errors (including failed lazy chunk loads after a deploy). */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[ui]', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunk = /Failed to fetch dynamically imported module|Importing a module script failed/i.test(this.state.error.message);
    return (
      <div className="container flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
        <h1 className="font-display text-2xl font-bold">{chunk ? 'A new version is available' : 'This page hit a problem'}</h1>
        <p className="mt-2 max-w-md text-muted-fg">
          {chunk ? 'We updated the Academy while you were learning. Reload to get the latest version.' : 'Reload the page to try again. Your progress is saved.'}
        </p>
        <button onClick={() => (chunk ? void reloadFresh(this.state.error!.message) : location.reload())} className="btn-primary mt-6">Reload page</button>
      </div>
    );
  }
}
