import { useMutation } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '@/lib/api';
import { Check } from '@/components/icons';

/**
 * Confirms a newsletter sign-up. The person presses a button rather than the email link doing it,
 * because email security scanners open links automatically and would confirm for them.
 */
export default function NewsletterConfirm() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const confirm = useMutation({ mutationFn: () => api.post('/api/newsletter/confirm', { token }) });

  return (
    <div className="container flex min-h-[60vh] max-w-lg flex-col justify-center py-16">
      {confirm.isSuccess ? (
        <div role="status">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal/10 text-teal-700"><Check className="h-6 w-6" /></span>
          <h1 className="display-md mt-4">You’re on the list</h1>
          <p className="mt-3 text-muted-fg">Thank you. Our next email will reach you in the next couple of weeks. Every email has a one-click unsubscribe link.</p>
          <Link to="/courses" className="btn-primary btn-lg mt-6">Browse courses</Link>
        </div>
      ) : (
        <>
          <h1 className="display-md">Confirm your newsletter sign-up</h1>
          <p className="mt-3 text-muted-fg">Press the button to start getting news about courses, free events and learning tips from Global AI Academy, about twice a month.</p>
          {token ? (
            <button type="button" onClick={() => confirm.mutate()} disabled={confirm.isPending} className="btn-primary btn-lg mt-6 self-start">
              {confirm.isPending ? 'Confirming…' : 'Confirm my sign-up'}
            </button>
          ) : (
            <p className="mt-6 font-semibold">This link is missing its code. Please use the button in the email we sent.</p>
          )}
          {confirm.isError && <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">{errorMessage(confirm.error)}</p>}
        </>
      )}
    </div>
  );
}
