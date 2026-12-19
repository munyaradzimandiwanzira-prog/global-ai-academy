import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { PublicUser } from '@shared/api-types';
import { ROLE_HOME } from '@shared/rbac';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { safeNext } from '@/lib/utils';
import { Field, Input } from '@/components/ui';
import { useTurnstile } from '@/components/Turnstile';
import { AuthShell } from './AuthShell';

type LoginResponse = { user: PublicUser } | { mfaRequired: true; challenge: string; emailedTo?: string | null };

export default function Login() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const qc = useQueryClient();
  const bot = useTurnstile('login');
  const [form, setForm] = useState({ email: '', password: '' });
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState('');
  /** Admins: where the sign-in code was emailed, and when another may be requested. */
  const [emailedTo, setEmailedTo] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!emailedTo) return; const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, [emailedTo]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const finish = (user: PublicUser, usedRecoveryCode?: boolean) => {
    setUser(user);
    qc.invalidateQueries({ queryKey: ['progress'] });
    toast.success(`Welcome back, ${user.name.split(' ')[0]}!`, usedRecoveryCode ? { description: 'You used a recovery code. Make new ones in Settings → Two-step login.' } : undefined);
    navigate(safeNext(params.get('next'), ROLE_HOME[user.role]), { replace: true });
  };

  const fail = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) setErrors(err.fields ?? { _: err.message });
    else setErrors({ _: fallback });
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const r = await api.post<LoginResponse>('/api/auth/login', { ...form, turnstileToken: bot.token });
      if ('mfaRequired' in r) {
        setChallenge(r.challenge);
        setCode('');
        setEmailedTo(r.emailedTo ?? null);
        setResendAt(Date.now() + 30_000);
        setNow(Date.now());
      } else finish(r.user);
    } catch (err) {
      fail(err, 'Could not sign in. Try again.');
      bot.reset();
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setErrors({});
    try {
      const r = await api.post<{ user: PublicUser; usedRecoveryCode: boolean }>('/api/auth/mfa/verify', { challenge, code });
      finish(r.user, r.usedRecoveryCode);
    } catch (err) {
      // An expired ticket means starting again from the password step.
      if (err instanceof ApiError && err.status === 401) {
        setChallenge(null);
        setForm((f) => ({ ...f, password: '' }));
      }
      fail(err, 'Could not check that code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!challenge) return;
    setErrors({});
    try {
      const r = await api.post<{ emailedTo: string }>('/api/auth/mfa/email', { challenge });
      setEmailedTo(r.emailedTo);
      setResendAt(Date.now() + 30_000);
      setNow(Date.now());
      toast.success(`New code sent to ${r.emailedTo}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) { setChallenge(null); setForm((f) => ({ ...f, password: '' })); }
      fail(err, 'Could not send a new code. Use your authenticator app.');
    }
  };
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const alert = errors._ && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{errors._}</p>;

  if (challenge) {
    return (
      <AuthShell title="Enter your code" subtitle={emailedTo ? <>We emailed a 6-digit code to <strong>{emailedTo}</strong>. Enter it, or the code from your authenticator app.</> : 'Open your authenticator app and type the 6-digit code for Global AI Academy.'}>
        <form onSubmit={submitCode} className="space-y-4" noValidate>
          {alert}
          <Field label="6-digit code or recovery code" error={errors.code} hint={emailedTo ? 'The newest emailed code works once and expires in 10 minutes. Recovery codes (like ABCD-EF23) work too.' : 'Lost your phone? Use one of the recovery codes you saved, like ABCD-EF23.'} htmlFor="code">
            <Input
              id="code"
              autoFocus
              required
              autoComplete="one-time-code"
              inputMode="text"
              spellCheck={false}
              maxLength={12}
              className="font-mono text-lg tracking-[0.2em]"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
          <button disabled={busy || code.trim().length < 6} className="btn-primary btn-lg w-full">{busy ? 'Checking…' : 'Verify and sign in'}</button>
          {emailedTo && (
            <p className="text-center text-sm text-muted-fg">
              No email? Check your spam folder, or{' '}
              <button type="button" disabled={wait > 0} onClick={() => void resend()} className="font-semibold text-teal-600 hover:underline disabled:cursor-default disabled:text-muted-fg disabled:no-underline">
                {wait > 0 ? `email a new code in ${wait}s` : 'email me a new code'}
              </button>.
            </p>
          )}
          <button type="button" className="btn-ghost w-full" onClick={() => { setChallenge(null); setEmailedTo(null); setErrors({}); }}>Use a different account</button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Sign in" subtitle={<>New here? <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`} className="font-semibold text-teal-600 hover:underline">Create a free account</Link></>}>
      <form onSubmit={submitPassword} className="space-y-4" noValidate>
        {alert}
        <Field label="Email" error={errors.email} htmlFor="email">
          <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" error={errors.password} htmlFor="password">
          <Input id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <div className="flex justify-end text-sm"><Link to="/forgot-password" className="text-teal-600 hover:underline">Forgot password?</Link></div>
        {bot.widget}
        {errors.turnstile && <p className="text-xs font-medium text-red-600">{errors.turnstile}</p>}
        <button disabled={busy} className="btn-primary btn-lg w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}
