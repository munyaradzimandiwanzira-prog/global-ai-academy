import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ShieldCheck, ShieldX } from '@/components/icons';
import type { Certificate, CertificateStatus } from '@shared/api-types';
import { ISSUER } from '@shared/config';
import { api, errorMessage } from '@/lib/api';
import { Input, PageHeader, Spinner } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { CertificateView } from './student/Certificates';

type FileCheck = { status: CertificateStatus; certificate?: Certificate; reason?: string };

/** One clear sentence per outcome, so an employer knows at a glance whether to trust the certificate. */
function StatusBanner({ status, cert, reason }: { status: CertificateStatus; cert?: Certificate; reason?: string }) {
  const good = status === 'valid' || status === 'unsigned';
  const text: Record<CertificateStatus, string> = {
    valid: `Genuine certificate issued to ${cert?.name}. Its digital signature from ${ISSUER.name} checks out.`,
    unsigned: `Genuine certificate issued to ${cert?.name}. It was issued before certificates were digitally signed, and it matches the academy's records.`,
    expired: `This certificate was genuinely issued to ${cert?.name}, but it expired${cert?.validUntil ? ` on ${formatDate(cert.validUntil)}` : ''}. AI certificates are valid for two years.`,
    revoked: `This certificate has been revoked and no longer counts${cert?.revokedReason ? `. Reason: ${cert.revokedReason}` : '.'}`,
    invalid: reason ?? 'This certificate could not be verified. Its contents may have been altered.',
  };
  const tone = good
    ? 'bg-teal-100 text-teal-700 dark:bg-teal-950/40 dark:text-teal-200'
    : status === 'expired'
      ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
      : 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200';
  const Icon = good ? ShieldCheck : ShieldX;
  return (
    <p role="status" className={`mb-5 flex items-start gap-2 rounded-xl p-4 font-medium ${tone}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" /> <span>{text[status]}</span>
    </p>
  );
}

export default function Verify() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(id ?? '');
  const [pasted, setPasted] = useState('');
  const q = useQuery({
    queryKey: ['verify', id],
    queryFn: () => api.get<{ certificate: Certificate }>(`/api/exams/certificates/verify/${encodeURIComponent(id!)}`),
    enabled: !!id,
    retry: false,
  });
  const fileCheck = useMutation({ mutationFn: (credential: string) => api.post<FileCheck>('/api/exams/certificates/verify', { credential }) });

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 20_000) return fileCheck.reset();
    const text = (await file.text()).trim();
    setPasted(text);
    fileCheck.mutate(text);
  }

  return (
    <div className="container max-w-3xl py-10">
      <PageHeader
        title="Verify a certificate"
        description={`Employers and schools can confirm that a certificate from ${ISSUER.name}, earned on ${ISSUER.platform}, is genuine.`}
      />
      <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) navigate(`/verify/${code.trim().toUpperCase()}`); }} className="flex gap-2">
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. GAA-K7M2-QX9P" aria-label="Certificate code" />
        <button className="btn-primary">Verify</button>
      </form>

      <div className="mt-8">
        {q.isLoading && <Spinner label="Checking…" />}
        {q.error && <p className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-red-800 dark:bg-red-950/40 dark:text-red-200"><ShieldX className="h-5 w-5" /> {errorMessage(q.error)}</p>}
        {q.data && (
          <>
            <StatusBanner status={q.data.certificate.status ?? 'unsigned'} cert={q.data.certificate} />
            {q.data.certificate.status !== 'revoked' && <CertificateView cert={q.data.certificate} />}
          </>
        )}
      </div>

      <section className="mt-12 rounded-2xl border border-border p-5">
        <h2 className="text-lg font-semibold">Were you sent a certificate file?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed certificates can be checked from the file itself (it ends in <span className="font-mono">.jwt</span>). Upload it or paste its contents.
        </p>
        <div className="mt-3 flex flex-col gap-3">
          <input type="file" accept=".jwt,.txt,application/vc+jwt,text/plain" onChange={(e) => void readFile(e.target.files?.[0])} aria-label="Certificate file" className="text-sm" />
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={3}
            placeholder="eyJhbGciOiJFZERTQSIs…"
            aria-label="Certificate file contents"
            className="w-full rounded-lg border border-border bg-background p-2 font-mono text-xs"
          />
          <div>
            <button type="button" className="btn-outline btn-sm" disabled={pasted.trim().length < 20 || fileCheck.isPending} onClick={() => fileCheck.mutate(pasted.trim())}>
              {fileCheck.isPending ? 'Checking…' : 'Check this file'}
            </button>
          </div>
          {fileCheck.error && <p className="text-sm text-red-700">{errorMessage(fileCheck.error)}</p>}
          {fileCheck.data && (
            <div>
              <StatusBanner status={fileCheck.data.status} cert={fileCheck.data.certificate} reason={fileCheck.data.reason} />
              {fileCheck.data.certificate && fileCheck.data.status !== 'revoked' && fileCheck.data.status !== 'invalid' && <CertificateView cert={fileCheck.data.certificate} />}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
