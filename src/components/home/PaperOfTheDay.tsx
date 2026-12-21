import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';
import { ButtonLink } from '@/components/ui';
import { DecodeText, HudFrame, PaperThumb, Stars, authorLine, prettyDay, useFeaturedPaper } from '@/features/papers/parts';
import { TOPIC_LABEL } from '@shared/papers';

const CODE = `attn = softmax(Q @ K.T / sqrt(d))\nkv_cache.append(k, v)\nloss.backward(); opt.step()\nfor batch in loader:\n    logits = model(batch)\n__syncthreads();\nθ ← θ − η∇L(θ)`;

/**
 * Home page: the best-rated paper of the latest daily batch, reviewed by Zuva, in a dark
 * HUD panel (decode-in title, mono labels, code in the background). Hidden until there is one.
 */
export function PaperOfTheDay() {
  const { data } = useFeaturedPaper();
  const p = data?.paper;
  if (!p) return null;
  const r = p.review;
  return (
    <section aria-labelledby="paper-of-the-day" className="relative isolate overflow-hidden bg-[#07090D] py-16 text-[#F5F0E6] md:py-24">
      <pre aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden whitespace-pre p-10 font-mono text-[13px] leading-7 text-[#D4A64A]/[0.07] [mask-image:linear-gradient(90deg,#000,transparent_70%)]">
        {Array.from({ length: 6 }, () => CODE).join('\n')}
      </pre>
      <HudFrame />
      <div className="container">
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-white/45">
          <span><span className="text-[#D4A64A]">Paper of the day</span> // {prettyDay(p.day)}</span>
          <span>Reviewed by Zuva // {p.depth === 'full_text' ? 'full text' : 'abstract'} // arXiv {p.id}</span>
        </div>

        <div className="mt-10 grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#3FA3A1]">{TOPIC_LABEL[p.topic]} · {p.level}</p>
            <DecodeText as="h2" text={p.title} className="mt-4 block font-display text-3xl font-extrabold uppercase leading-[1.05] tracking-tight md:text-5xl" />
            <h2 id="paper-of-the-day" className="sr-only">Paper of the day: {p.title}</h2>
            <p className="mt-3 text-sm text-white/55">{authorLine(p.authors)}</p>
            <div className="mt-6 flex items-center gap-3">
              <Stars value={p.stars} size={22} className="text-white" />
              <span className="font-mono text-sm text-[#D4A64A]">{p.stars.toFixed(1)} / 5</span>
            </div>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85">{r.oneLiner}</p>
            <ul className="mt-6 space-y-2.5">
              {r.keyIdeas.slice(0, 3).map((k) => (
                <li key={k} className="flex gap-3 text-[15px] text-white/75"><span aria-hidden="true" className="mt-2 h-px w-5 shrink-0 bg-[#D4A64A]" />{k}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to={`/papers/${p.id}`} color="accent" size="lg" endIcon={<ArrowRight />}>Read Zuva's breakdown</ButtonLink>
              <ButtonLink to="/papers" variant="outlined" color="light" size="lg">All papers</ButtonLink>
            </div>
          </div>
          <Link to={`/papers/${p.id}`} className="group block min-w-0" aria-label={`Open the breakdown of ${p.title}`}>
            <PaperThumb paper={p} className="shadow-2xl transition duration-300 group-hover:-translate-y-1 group-hover:ring-[#D4A64A]/60" />
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-white/40">Verdict</p>
            <p className="mt-1 text-[15px] text-white/75">{r.verdict}</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
