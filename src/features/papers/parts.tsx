/**
 * Building blocks for "Papers of the day": data hooks, the Anduril-style decode text, star
 * ratings and an original generated thumbnail for each paper (no images from the paper itself).
 */
import { useEffect, useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { TOPIC_LABEL, type PaperCard, type PaperDetail, type PaperTopic } from '@shared/papers';

export const useFeaturedPaper = () =>
  useQuery({ queryKey: ['papers', 'featured'], queryFn: () => api.get<{ paper: PaperDetail | null }>('/api/papers/featured'), staleTime: 10 * 60_000, retry: false });
export const usePapers = (sort: 'top' | 'new', topic: string, page: number) =>
  useQuery({
    queryKey: ['papers', sort, topic, page],
    queryFn: () => api.get<{ items: PaperCard[]; more: boolean }>(`/api/papers?sort=${sort}&page=${page}${topic ? `&topic=${topic}` : ''}`),
    staleTime: 5 * 60_000,
  });
export const usePaper = (id: string) =>
  useQuery({ queryKey: ['papers', 'one', id], queryFn: () => api.get<{ paper: PaperDetail }>(`/api/papers/${id}`), retry: false });

// ── Decode text ─────────────────────────────────────────────────────────────────
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#<>+=*';
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Text that "decodes" in, letter by letter with scrambling glyphs, when it scrolls into view.
 * Screen readers get the real text at once (aria-label); reduced-motion users see it plainly.
 */
export function DecodeText({ text, className, as: Tag = 'span', speed = 38 }: { text: string; className?: string; as?: 'span' | 'h1' | 'h2' | 'h3' | 'p'; speed?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(() => (reduceMotion() ? text : ''));
  useEffect(() => {
    if (reduceMotion()) { setShown(text); return; }
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const n = Math.floor(((t - start) / 1000) * speed);
      if (n >= text.length) { setShown(text); return; }
      const tail = text.slice(n, n + 3).replace(/\S/g, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!);
      setShown(text.slice(0, n) + tail);
      raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); raf = requestAnimationFrame(step); } }, { threshold: 0.3 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [text, speed]);
  const settled = shown === text;
  // The real text holds the layout (no jumping); the scramble is drawn over it until it settles.
  return (
    <Tag ref={ref as never} className={cn('relative', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={settled ? undefined : 'invisible'}>{text}</span>
      {!settled && <span aria-hidden="true" className="absolute inset-0">{shown}</span>}
    </Tag>
  );
}

// ── Stars ───────────────────────────────────────────────────────────────────────
export function Stars({ value, size = 18, className }: { value: number; size?: number; className?: string }) {
  const id = useId();
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}-${i}`}>
                <stop offset={`${fill * 100}%`} stopColor="#D4A64A" />
                <stop offset={`${fill * 100}%`} stopColor="currentColor" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            <path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z" fill={`url(#${id}-${i})`} />
          </svg>
        );
      })}
    </span>
  );
}

// ── Generated thumbnail ─────────────────────────────────────────────────────────
function seeded(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

const GOLD = '#D4A64A', TEAL = '#3FA3A1', CREAM = '#F5F0E6', FAINT = 'rgba(245,240,230,.12)';

function Pattern({ topic, id }: { topic: PaperTopic; id: string }) {
  const r = seeded(id);
  const els: JSX.Element[] = [];
  switch (topic) {
    case 'llms': case 'inference': {
      for (let row = 0; row < 7; row++) for (let c = 0; c < 22; c++) {
        const on = r() < (topic === 'inference' ? 0.25 + row * 0.08 : 0.35);
        els.push(<rect key={`${row}-${c}`} x={168 + c * 13} y={18 + row * 15} width={10} height={11} fill={on ? (r() < 0.25 ? TEAL : GOLD) : 'none'} fillOpacity={on ? 0.55 : 0} stroke={on ? 'none' : FAINT} />);
      }
      break;
    }
    case 'vision': case 'robotics': {
      for (let k = 0; k < 4; k++) {
        const x = 170 + r() * 220, y = 16 + r() * 70, w = 40 + r() * 70, h = 26 + r() * 40;
        els.push(<g key={k} stroke={k % 2 ? TEAL : GOLD} fill="none" strokeWidth="1.4"><path d={`M${x} ${y + 8}V${y}h8M${x + w - 8} ${y}h8v8M${x + w} ${y + h - 8}v8h-8M${x + 8} ${y + h}h-8v-8`} /><text x={x} y={y - 4} fontSize="7" fill={k % 2 ? TEAL : GOLD} stroke="none" fontFamily="IBM Plex Mono, monospace">{['OBJ', 'CAR', 'ARM', 'PED'][k]} 0.9{Math.floor(r() * 9)}</text></g>);
      }
      break;
    }
    case 'agents': case 'data': {
      const pts = Array.from({ length: 11 }, () => [180 + r() * 240, 14 + r() * 110] as const);
      pts.forEach(([x, y], i) => { const [x2, y2] = pts[(i * 3 + 1) % pts.length]!; els.push(<line key={`l${i}`} x1={x} y1={y} x2={x2} y2={y2} stroke={FAINT} />); });
      pts.forEach(([x, y], i) => els.push(<circle key={`c${i}`} cx={x} cy={y} r={i === 0 ? 5 : 3} fill={i === 0 ? GOLD : 'none'} stroke={i % 3 ? CREAM : TEAL} strokeOpacity=".7" />));
      break;
    }
    case 'systems': {
      for (let row = 0; row < 6; row++) for (let c = 0; c < 12; c++) {
        const hot = Math.sin(c * 0.6 + row * 0.4 + r() * 2) > 0.4;
        els.push(<rect key={`${row}-${c}`} x={200 + c * 18} y={16 + row * 18} width={15} height={15} fill={hot ? GOLD : 'none'} fillOpacity=".4" stroke={hot ? GOLD : FAINT} />);
      }
      break;
    }
    default: {
      for (let k = 0; k < 4; k++) {
        const a = 0.6 + r() * 2, ph = r() * 6, amp = 14 + r() * 26;
        const d = Array.from({ length: 60 }, (_, i) => `${i ? 'L' : 'M'}${170 + i * 4.3} ${70 + amp * Math.sin(i * a * 0.12 + ph) * Math.exp(-i / (60 + k * 30))}`).join('');
        els.push(<path key={k} d={d} fill="none" stroke={k === 0 ? GOLD : k === 1 ? TEAL : FAINT} strokeWidth={k < 2 ? 1.6 : 1} />);
      }
    }
  }
  return <g>{els}</g>;
}

/** An original 16:9 cover for a paper: a topic motif drawn from the paper id, HUD marks, title and rating. */
export function PaperThumb({ paper, className, showTitle = true }: { paper: Pick<PaperCard, 'id' | 'title' | 'topic' | 'stars'>; className?: string; showTitle?: boolean }) {
  return (
    <div className={cn('relative isolate aspect-video overflow-hidden rounded-xl bg-[#07090D] text-[#F5F0E6] ring-1 ring-white/10', className)}>
      <svg viewBox="0 0 440 248" className="absolute inset-0 -z-10 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id={`v-${paper.id}`} cx="70%" cy="30%" r="80%"><stop offset="0" stopColor="#13233F" /><stop offset="1" stopColor="#07090D" /></radialGradient>
        </defs>
        <rect width="440" height="248" fill={`url(#v-${paper.id})`} />
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={i * 40} y1="0" x2={i * 40} y2="248" stroke="rgba(245,240,230,.04)" />)}
        {/* The motif sits below the label line and above the stars. */}
        <g transform="translate(0 36) scale(1 0.82)"><Pattern topic={paper.topic} id={paper.id} /></g>
        <g stroke="rgba(245,240,230,.35)" strokeWidth="1.2" fill="none">
          <path d="M10 22V10h12M418 10h12v12M430 226v12h-12M22 238H10v-12" />
        </g>
      </svg>
      <div className="flex h-full flex-col justify-between p-[5%]">
        <p className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-[#D4A64A] sm:text-[11px]">arXiv {paper.id} · {TOPIC_LABEL[paper.topic]}</p>
        {showTitle && <p className="line-clamp-3 max-w-[92%] font-display text-[15px] font-extrabold uppercase leading-tight tracking-tight sm:text-lg">{paper.title}</p>}
        <Stars value={paper.stars} size={14} className="text-white" />
      </div>
    </div>
  );
}

/** HUD corner brackets around a block, as on the site's dark "Anduril" panels. */
export function HudFrame({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('pointer-events-none absolute inset-4 md:inset-6', className)}>
      {['left-0 top-0 border-l border-t', 'right-0 top-0 border-r border-t', 'bottom-0 left-0 border-b border-l', 'bottom-0 right-0 border-b border-r'].map((p) => (
        <span key={p} className={cn('absolute h-5 w-5 border-white/30', p)} />
      ))}
    </span>
  );
}

export const prettyDay = (iso: string) => new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const authorLine = (a: string[]) => (a.length > 3 ? `${a.slice(0, 3).join(', ')} and ${a.length - 3} more` : a.join(', '));
