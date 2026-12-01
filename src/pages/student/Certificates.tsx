import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, Printer, Copy, Download } from '@/components/icons';
import { ISSUER } from '@shared/config';
import { QrCode } from '@/components/QrCode';
import type { Certificate } from '@shared/api-types';
import { api } from '@/lib/api';
import { catalog } from '@/lib/catalog';
import { Empty, PageHeader, PageLoader, TrackMark } from '@/components/ui';
import { LogoMark } from '@/components/ui/Logo';
import { formatDate } from '@/lib/utils';
import { copyText } from '@/lib/clipboard';

export function CertificateView({ cert }: { cert: Certificate }) {
  const verifyUrl = `${location.origin}/verify/${cert.id}`;
  return (
    <div className="certificate relative mx-auto w-full sm:aspect-[1.414] print:aspect-[1.414] max-w-3xl overflow-hidden rounded-xl border-[10px] border-ink bg-[#FBF8F2] p-[5%] text-ink shadow-lift print:shadow-none">
      <div className="absolute inset-x-0 top-0 chevron-band" />
      <div className="absolute inset-x-0 bottom-0 chevron-band" />
      <div className="flex h-full flex-col items-center justify-between gap-5 py-3 text-center sm:gap-0 sm:py-0">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2"><LogoMark className="h-10 w-10" /><span className="font-display text-[clamp(13px,2.4vw,20px)] font-bold">{ISSUER.name}</span></div>
          <span className="mt-0.5 text-[clamp(8px,1.2vw,11px)] uppercase tracking-[0.25em] text-stone">Earned on {ISSUER.platform}</span>
        </div>
        <div>
          <p className="text-[clamp(10px,1.6vw,14px)] uppercase tracking-[0.3em] text-stone">Certificate of achievement</p>
          <p className="mt-[3%] text-[clamp(11px,1.8vw,16px)] text-ink/70">This certifies that</p>
          <p className="mt-1 font-display text-[clamp(22px,5vw,48px)] font-bold italic">{cert.name}</p>
          <p className="mt-1 text-[clamp(11px,1.8vw,16px)] text-ink/70">has successfully completed the certification exam for</p>
          <p className="mt-1 font-display text-[clamp(16px,3.4vw,30px)] font-semibold text-teal-600">{cert.trackTitle}</p>
          <p className="mt-1 text-[clamp(10px,1.5vw,14px)] text-ink/60">with a score of {Math.round(cert.score)}%</p>
        </div>
        <div className="flex w-full items-end justify-between text-left text-[clamp(9px,1.3vw,12px)] text-ink/60">
          <div>
            Issued {formatDate(cert.issuedAt)}{cert.validUntil ? <><br />Valid until {formatDate(cert.validUntil)}</> : null}
            <br />{ISSUER.city}
            {cert.signed ? <><br /><span className="text-teal-700">Digitally signed credential</span></> : null}
          </div>
          <div className="flex items-end gap-3 text-right">
            <div>Verify at<br /><span className="font-mono text-ink">{verifyUrl.replace(/^https?:\/\//, '')}</span></div>
            <div className="w-[clamp(44px,9vw,78px)] shrink-0 [&>svg]:h-auto [&>svg]:w-full"><QrCode value={verifyUrl} size={78} label={`QR code linking to the verification page for certificate ${cert.id}`} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** LinkedIn's "Add licence or certification" form, pre-filled. */
function linkedInUrl(c: Certificate): string {
  const d = new Date(c.issuedAt);
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME', name: `${c.trackTitle} Certificate`, organizationName: ISSUER.name,
    issueYear: String(d.getUTCFullYear()), issueMonth: String(d.getUTCMonth() + 1), certId: c.id,
    certUrl: `${location.origin}/verify/${c.id}`,
  });
  if (c.validUntil) {
    const e = new Date(c.validUntil);
    params.set('expirationYear', String(e.getUTCFullYear()));
    params.set('expirationMonth', String(e.getUTCMonth() + 1));
  }
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export default function Certificates() {
  const { data, isLoading } = useQuery({ queryKey: ['certs'], queryFn: () => api.get<{ certificates: Certificate[] }>('/api/exams/certificates/mine') });
  if (isLoading) return <PageLoader />;
  const certs = data?.certificates ?? [];
  const examTracks = catalog.filter((t) => t.quizCount >= 5).slice(0, 8);

  return (
    <div className="container py-10">
      <PageHeader title="Certificates" description="Pass a track’s certification exam with 70% or more to earn a certificate. Every certificate has a public verification link for your CV or LinkedIn." />
      {certs.length === 0 ? (
        <Empty icon={<Award className="h-10 w-10" />} title="No certificates yet" action={<Link to="/tutorials" className="btn-primary">Find a track</Link>}>
          Complete most of a track, then take its exam. Exams are part of Plus and Academy.
        </Empty>
      ) : (
        <div className="space-y-10">
          {certs.map((c) => (
            <div key={c.id}>
              <CertificateView cert={c} />
              <div className="mx-auto mt-3 flex max-w-3xl flex-wrap justify-center gap-2 print:hidden">
                <button onClick={() => window.print()} className="btn-outline btn-sm"><Printer className="h-4 w-4" /> Print or save as PDF</button>
                <button onClick={() => void copyText(`${location.origin}/verify/${c.id}`, 'Verification link copied')} className="btn-outline btn-sm"><Copy className="h-4 w-4" /> Copy verification link</button>
                {c.signed && <a href={`/api/exams/certificates/${c.id}/credential`} download className="btn-outline btn-sm"><Download className="h-4 w-4" /> Download signed credential</a>}
                <a href={linkedInUrl(c)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">Add to LinkedIn</a>
              </div>
              {(c.status === 'revoked' || c.status === 'expired') && (
                <p className="mx-auto mt-2 max-w-3xl text-center text-sm text-red-700 dark:text-red-300 print:hidden">
                  {c.status === 'revoked' ? `This certificate was revoked${c.revokedReason ? `: ${c.revokedReason}` : '.'}` : 'This certificate has expired. Retake the exam to renew it.'}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
      <section className="mt-14 print:hidden">
        <h2 className="text-2xl font-bold">Available exams</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {examTracks.map((t) => (
            <Link key={t.id} to={`/exam/${t.id}`} className="card flex items-center gap-3 p-4 hover:border-teal/50">
              <TrackMark short={t.short} color={t.color} size={40} />
              <span className="font-medium">{t.title} exam</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
