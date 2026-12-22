import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';
import { ButtonLink } from '@/components/ui';
import { Zuva } from '@/features/kids/Zuva';
import { KID_GAMES } from '@shared/kids-games';
import { cn } from '@/lib/utils';

/** Real moments from the games (screenshots taken mid-play), cropped to the board. */
const SNIPPETS: { id: string; img: string; w: number; h: number; tilt: string; place: string }[] = [
  { id: 'maze', img: '/images/kids/play-maze.webp', w: 960, h: 339, tilt: '-rotate-2', place: 'lg:col-span-2' },
  { id: 'turtle', img: '/images/kids/play-turtle.webp', w: 880, h: 748, tilt: 'rotate-2', place: 'lg:row-span-2' },
  { id: 'circuit', img: '/images/kids/play-circuit.webp', w: 960, h: 255, tilt: 'rotate-1', place: 'lg:col-span-2' },
  { id: 'launch', img: '/images/kids/play-launch.webp', w: 960, h: 546, tilt: '-rotate-1', place: '' },
  { id: 'pixels', img: '/images/kids/play-pixels.webp', w: 960, h: 538, tilt: 'rotate-2', place: '' },
  { id: 'packets', img: '/images/kids/play-packets.webp', w: 960, h: 503, tilt: '-rotate-2', place: '' },
];

/** Bright shapes behind the panel: drawn, not emoji. */
function Confetti() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" preserveAspectRatio="none" viewBox="0 0 1200 800">
      <circle cx="90" cy="120" r="120" fill="#FFD25E" opacity=".55" />
      <circle cx="1130" cy="90" r="160" fill="#7A4FB8" opacity=".18" />
      <circle cx="1040" cy="720" r="190" fill="#23807F" opacity=".18" />
      <circle cx="260" cy="760" r="150" fill="#FF8A5B" opacity=".3" />
      {/* Shapes near the middle only on wide screens, where they sit between the text and the games. */}
      <g className="hidden lg:block">
        <path d="M520 70 q40 -40 80 0 t80 0 t80 0" fill="none" stroke="#C8302B" strokeWidth="10" strokeLinecap="round" opacity=".5" />
        <path d="M1150 560 l26 -46 26 46 z" fill="#2F6FB2" opacity=".5" />
      </g>
      <rect x="700" y="690" width="44" height="44" rx="10" transform="rotate(18 722 712)" fill="#5B8C3A" opacity=".55" />
      <path d="M1120 400 l12 26 28 4 -20 20 5 28 -25 -13 -25 13 5 -28 -20 -20 28 -4z" fill="#FFB020" opacity=".7" />
      <circle cx="610" cy="760" r="14" fill="#B0457A" opacity=".6" />
      <circle cx="420" cy="40" r="10" fill="#23807F" opacity=".7" />
    </svg>
  );
}

/** Showcase slide 2: the Kids Zone, colourful, with real game moments. */
export function KidsPlaySlide() {
  const games = new Map(KID_GAMES.map((g) => [g.id, g]));
  return (
    <section className="relative isolate overflow-hidden bg-[#FFF6E5] py-14 text-[#142B52] md:py-20" aria-labelledby="kids-play-title">
      <Confetti />
      <div className="container grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] [&>*]:min-w-0">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#142B52] px-4 py-1.5 font-mono text-xs uppercase tracking-[0.18em] text-[#FFD25E]">Kids Zone · play to learn</p>
          <h2 id="kids-play-title" className="mt-6 font-display text-5xl font-extrabold leading-[0.95] tracking-tight md:text-7xl">
            Play your way <span className="text-[#C8302B]">into</span> <span className="text-[#23807F]">coding.</span>
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#142B52]/85">
            {KID_GAMES.length} games set across Zimbabwe, from Great Zimbabwe to Victoria Falls. Guide a robot, draw with code, light a circuit,
            route the internet and teach a machine, with Zuva cheering you on. Stages follow the Cambridge Primary curriculum.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="What children learn">
            {['Sequences and loops', 'Debugging', 'Electricity', 'Forces and motion', 'Networks', 'AI'].map((s, i) => (
              <li key={s} className={cn('rounded-full px-3.5 py-1.5 text-sm font-semibold text-white', ['bg-[#23807F]', 'bg-[#B4472A]', 'bg-[#2F6FB2]', 'bg-[#C8302B]', 'bg-[#7A4FB8]', 'bg-[#B0457A]'][i])}>{s}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink to="/kids" size="lg" className="bg-[#142B52] text-white hover:bg-[#0E1F3D]" endIcon={<ArrowRight />}>Play now</ButtonLink>
            <ButtonLink to="/kids/curriculum" size="lg" variant="outlined" className="border-[#142B52] text-[#142B52] hover:bg-[#142B52]/5">For parents and teachers</ButtonLink>
          </div>
          <div className="mt-8 flex items-center gap-3 text-[15px] font-semibold">
            <Zuva size={60} />
            <span>Zuva reads every hint out loud, so early readers can play too.</span>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3" aria-label="Some of the games">
          {SNIPPETS.map((s) => {
            const g = games.get(s.id);
            if (!g) return null;
            return (
              <li key={s.id} className={cn(s.place, 'min-w-0')}>
                <Link to={`/kids/${s.id}`} className={cn('group block h-full overflow-hidden rounded-[22px] border-4 border-white bg-white shadow-[0_18px_40px_-18px_rgba(20,43,82,.45)] transition duration-300 hover:-translate-y-1 hover:rotate-0 motion-reduce:transform-none', s.tilt)}>
                  <div className="aspect-[16/10] overflow-hidden bg-[#EEF3F1] lg:aspect-auto lg:h-[calc(100%-4.5rem)]">
                    <img src={s.img} alt={`${g.title}: ${g.text}`} width={s.w} height={s.h} loading="lazy" decoding="async" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.04]" />
                  </div>
                  <div className="flex flex-col items-start gap-1 px-3 py-2.5">
                    <span className="font-display text-[15px] font-bold leading-tight">{g.title}</span>
                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ backgroundColor: g.color }}>{g.skill}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
