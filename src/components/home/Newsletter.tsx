import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { useTurnstile } from '@/components/Turnstile';
import { Check, Mail } from '@/components/icons';

/** "Join our list": email sign-up with a confirmation email (double opt-in). */
export function Newsletter({ source = '/' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const bot = useTurnstile('newsletter');
  const join = useMutation({
    mutationFn: () => api.post<{ ok: true; devUrl?: string }>('/api/newsletter', { email, source, turnstileToken: bot.token }),
    onError: () => bot.reset(),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); join.mutate(); };

  return (
    <section aria-labelledby="newsletter-heading" className="bg-card py-16 md:py-20">
      <div className="container grid items-center gap-8 lg:grid-cols-[1fr_minmax(0,28rem)]">
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal/10 text-teal-700 dark:text-teal-300"><Mail className="h-6 w-6" /></span>
          <h2 id="newsletter-heading" className="display-md mt-4">Join our list</h2>
          <p className="lede mt-3 max-w-xl text-fg/80">New courses, free events and learning tips, about twice a month. For parents, teachers and learners aged 16 and over.</p>
        </div>
        {join.isSuccess ? (
          <div role="status" className="rounded-2xl border border-teal/40 bg-teal/5 p-6">
            <p className="flex items-center gap-2 font-semibold"><Check className="h-5 w-5 text-teal-600" /> Check your inbox</p>
            <p className="mt-2 text-sm text-muted-fg">We sent a link to <b className="text-fg">{email}</b>. Press it to confirm, and you’re on the list.</p>
            {join.data.devUrl && <p className="mt-2 break-all text-xs"><a className="underline" href={join.data.devUrl}>Development link</a></p>}
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-3">
            <label htmlFor="newsletter-email" className="text-sm font-semibold">Email address</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="newsletter-email" type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={join.isError || undefined} aria-describedby="newsletter-note"
                className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-bg px-4 text-base outline-none focus:ring-2 focus:ring-teal-600"
                placeholder="you@example.com"
              />
              <button type="submit" className="btn-primary btn-lg justify-center" disabled={join.isPending || !email.includes('@')}>
                {join.isPending ? 'Sending…' : 'Subscribe'}
              </button>
            </div>
            {bot.widget}
            {join.isError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{errorMessage(join.error)}</p>}
            <p id="newsletter-note" className="text-xs text-muted-fg">
              We’ll email you to confirm first. Unsubscribe with one click from any email. See our <Link to="/privacy" className="underline">privacy policy</Link>.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
