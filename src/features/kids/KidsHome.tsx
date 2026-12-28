import { lazy, Suspense, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowLeft, Star, Volume2, VolumeX } from '@/components/icons';
import { Zuva, SpeechBubble } from './Zuva';
import { useKidsStars } from './kidsStore';
import { useMuted } from './sfx';
import { RobotArt, TurtleArt, StopwatchArt, BulbArt, LionArt, BugArt, PixelArt, BatteryArt, SnakeArt, ChevronStrip, CatapultArt, TerminalArt, ControllerArt, NetworkArt, ComputerArt, ChipArt, FactoryArt, BridgeArt, LineBotArt, BrainArt } from './KidsArt';
import { useAuth } from '@/lib/auth';
import { Photo } from '@/components/Photo';
import { cn } from '@/lib/utils';
import { KID_GAMES as SHARED_GAMES } from '@shared/kids-games';
import { ZuvaCompanion } from '@/features/zuva/ZuvaCompanion';
import { SUBJECTS, levelsFor, stageLabel, stageRange, subjectsFor } from '@shared/kids-curriculum';
import { StagePath, StagePicker } from './StagePath';
import { useKidsStage } from './stage';
import { setKidsView, useKidsView } from './three/capability';
import { ViewToggle } from './three/ViewToggle';

const KidsWorld3D = lazy(() => import('./three/KidsWorld3D'));

type Art = ComponentType<{ size?: number; className?: string }>;

const ART: Record<string, Art> = { maze: RobotArt, bugs: BugArt, turtle: TurtleArt, pixels: PixelArt, binary: BulbArt, circuit: BatteryArt, math: StopwatchArt, safari: LionArt, sorting: ComputerArt, pcbuilder: ChipArt, terminal: TerminalArt, functions: FactoryArt, launch: CatapultArt, bridge: BridgeArt, packets: NetworkArt, linebot: LineBotArt, gamemaker: ControllerArt, teachai: BrainArt };

/** Every game is a stop on Zuva's journey across Zimbabwe. The place is part of the story,
 * so children meet their own country while they learn to think like coders. */
export const KID_GAMES = SHARED_GAMES.map((g) => ({ ...g, art: ART[g.id]! }));

export function MuteButton({ className }: { className?: string }) {
  const { muted, toggle } = useMuted();
  return (
    <button onClick={toggle} aria-pressed={muted} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} className={cn('flex h-11 w-11 items-center justify-center rounded-full bg-white transition-transform active:scale-90', className)}>
      {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
    </button>
  );
}

export default function KidsHome() {
  const { total, stars } = useKidsStars();
  const { user } = useAuth();
  const [stage] = useKidsStage();
  const [view] = useKidsView();
  // Stars come from the curriculum's own level keys, so every game counts exactly its levels.
  const starsFor = (id: string) => levelsFor(id).reduce((n, l) => n + (stars[l.key] ?? 0), 0);

  return (
    <div className="min-h-screen bg-[#EEF4F3] font-kids text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <Link to="/" className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold"><ArrowLeft className="h-4 w-4" /> Grown-up site</Link>
        <div className="flex items-center gap-2">
          <ViewToggle className="hidden sm:flex" />
          <MuteButton />
          <motion.div key={total} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold tabular"><Star className="h-5 w-5 fill-gold text-gold" /> {total} stars</motion.div>
        </div>
      </header>

      {view === '3d' ? (
        <Suspense fallback={<div className="h-[78vh] min-h-[520px] animate-pulse bg-[#f3c99a]/40" />}>
          <KidsWorld3D onFallback={() => setKidsView('2d', false)}>
            <div className="mx-auto flex h-full max-w-6xl flex-col justify-between px-5 pb-28 pt-6">
              <div className="glass max-w-xl rounded-[28px] p-6 sm:p-8">
                <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-7xl">Kids Zone</h1>
                <ChevronStrip className="mt-3 h-4 w-56" />
                <p className="mt-4 text-[18px] leading-relaxed text-ink/85">Mhoro! I’m Zuva, the little sun robot. {user ? `Welcome back, ${user.name.split(' ')[0]}!` : 'Come on a journey across Zimbabwe with me.'} Every stop is a game, and every level earns stars.</p>
              </div>
              <p className="glass flex w-max items-center gap-2 self-center rounded-full px-5 py-2.5 text-[15px] font-bold" aria-hidden="true">Scroll to travel with Zuva <ArrowRight className="rotate-90 text-[18px]" /></p>
            </div>
          </KidsWorld3D>
        </Suspense>
      ) : (
      <section className="mx-auto grid max-w-6xl items-end gap-x-8 gap-y-6 px-5 pb-10 pt-4 md:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_300px]">
        <motion.div initial={{ scale: 0.6, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }} className="justify-self-center">
          <Zuva size={170} />
        </motion.div>
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-7xl">Kids Zone</h1>
          <ChevronStrip className="mt-3 h-4 w-56" />
          <div className="mt-6 max-w-2xl">
            <SpeechBubble>
              Mhoro! I’m Zuva, the little sun robot. {user ? `Welcome back, ${user.name.split(' ')[0]}!` : 'Come on a journey across Zimbabwe with me.'} Every stop is a game, and every level earns stars.
            </SpeechBubble>
          </div>
        </div>
        {/* Real learners, softly faded into the page so the games stay the focus. */}
        <Photo
          name="kids-zone"
          sizes="300px"
          className="hidden h-[380px] w-[300px] self-end overflow-hidden rounded-t-[28px] lg:block [mask-image:linear-gradient(180deg,#000_55%,transparent)]"
          imgClassName="object-[50%_30%]"
        />
      </section>
      )}

      <main className="relative bg-[#D6EBE8] px-5 pb-20 pt-14">
        <svg className="absolute -top-px left-0 h-10 w-full" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 H1440 V10 Q1080 40 720 18 T0 22 Z" fill="#EEF4F3" /></svg>
        <section aria-labelledby="stage-pick" className="mx-auto max-w-6xl">
          <h2 id="stage-pick" className="text-3xl font-bold sm:text-4xl">Which stage are you in?</h2>
          <p className="mt-2 max-w-2xl text-[17px] text-ink/75">Pick your stage and Zuva shows the levels made for you. Stages follow the Cambridge Primary curriculum: Stage 1 is about age 5, Stage 6 about age 10. Not sure? Ask a grown-up, or try one and move up or down.</p>
          <div className="mt-5"><StagePicker /></div>
        </section>
        <StagePath art={ART} stars={stars} />

        {/* Block Studio: free building, after the guided games. */}
        <section aria-labelledby="studio-title-card" className="mx-auto mt-14 max-w-6xl overflow-hidden rounded-[28px] bg-[#142B52] text-white">
          <div className="grid items-center gap-8 p-7 sm:p-10 md:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="inline-block rounded-full bg-[#FFD25E] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#142B52]">New</p>
              <h2 id="studio-title-card" className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">Block Studio</h2>
              <p className="mt-3 max-w-md text-[17px] text-white/85">Snap blocks together to make Zuva and friends move, talk, draw and play music. Build your own games and save them.</p>
              <Link to="/kids/studio" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#3FAF5A] px-6 text-[17px] font-bold text-white hover:bg-[#35994D]">Open Block Studio <ArrowRight className="text-[20px]" /></Link>
            </div>
            <div aria-hidden="true" className="space-y-1.5 justify-self-center font-sans text-[15px] font-bold">
              <p className="w-max rounded-t-[22px] rounded-b-lg bg-[#F2B705] px-4 pb-2 pt-4 text-[#142B52]">when Run is clicked</p>
              <p className="w-max rounded-lg bg-[#8E5CF7] px-4 py-2">say <span className="rounded-full bg-white px-2 text-[#142B52]">Mhoroi!</span> for <span className="rounded-full bg-white px-2 text-[#142B52]">2</span> seconds</p>
              <div className="w-max rounded-lg bg-[#F5A623] px-4 py-2">repeat <span className="rounded-full bg-white px-2 text-[#142B52]">10</span>
                <p className="mt-2 rounded-lg bg-[#3D8BFD] px-4 py-2">move <span className="rounded-full bg-white px-2 text-[#142B52]">10</span> steps</p>
                <p className="mt-1.5 rounded-lg bg-[#3D8BFD] px-4 py-2">turn right <span className="rounded-full bg-white px-2 text-[#142B52]">36</span> degrees</p>
                <p className="mt-1.5 rounded-lg bg-[#0FA57A] px-4 py-2">pen down</p>
              </div>
            </div>
          </div>
        </section>

        <h2 className="mx-auto mt-14 max-w-6xl text-3xl font-bold sm:text-4xl">Zuva’s journey: all {KID_GAMES.length} games</h2>
        <ol className="relative mx-auto mt-10 max-w-6xl">
          {/* The road: a real path the stops sit on (desktop), a simple line on phones. */}
          <span aria-hidden="true" className="absolute bottom-6 left-[27px] top-6 w-3 rounded-full bg-[#9CCBC6] md:left-1/2 md:-ml-1.5" />
          {KID_GAMES.map((g, i) => {
            const right = i % 2 === 1;
            const earned = starsFor(g.id);
            const max = levelsFor(g.id).length * 3;
            const range = stageRange(g.id);
            const hasStage = stage !== null && levelsFor(g.id).some((l) => l.stage === stage);
            return (
              <motion.li
                key={g.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ type: 'spring', stiffness: 140, damping: 18 }}
                className={cn('relative mb-8 pl-20 md:mb-4 md:w-1/2 md:pl-0', right ? 'md:ml-auto md:pl-14' : 'md:pr-14')}
              >
                <span aria-hidden="true" className={cn('absolute left-[14px] top-8 flex h-9 w-9 items-center justify-center rounded-full border-4 border-ink bg-white text-sm font-bold md:top-10', right ? 'md:-left-[18px]' : 'md:left-auto md:-right-[18px]')}>{i + 1}</span>
                <Link to={`/kids/${g.id}`} className="group flex items-center gap-5 rounded-[28px] border-4 border-ink bg-white p-5 transition-transform duration-200 ease-out hover:-translate-y-1 active:scale-[.98]">
                  <motion.span whileHover={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.5 }} className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl" style={{ background: `${g.color}1f` }}>
                    <g.art size={76} />
                  </motion.span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold" style={{ color: g.color }}>{g.place}</span>
                    <span className="block text-2xl font-bold">{g.title}</span>
                    <span className="mt-1 block text-[16px] leading-snug text-ink/75">{g.text}</span>
                    <span className="mt-2 flex items-center gap-1.5 text-sm font-semibold tabular">
                      <Star className={cn('h-4 w-4', earned ? 'fill-gold text-gold' : 'text-ink/40')} /> {earned} of {max} stars · {g.skill}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5 text-[13px] font-bold">
                      <span className={cn('rounded-full px-2.5 py-0.5', hasStage ? 'bg-gold text-ink' : 'bg-[#EEF4F3] text-ink/70')}>{stageLabel(range)}</span>
                      {subjectsFor(g.id).map((sub) => <span key={sub} className="rounded-full bg-[#EEF4F3] px-2.5 py-0.5 text-ink/70">{SUBJECTS.find((x) => x.id === sub)!.name}</span>)}
                    </span>
                  </span>
                </Link>
              </motion.li>
            );
          })}
          <motion.li initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="relative pl-20 md:mx-auto md:w-2/3 md:pl-0">
            <Link to="/learn/kids-coding" className="flex items-center gap-5 rounded-[28px] border-4 border-ink bg-ink p-6 text-white transition-transform hover:-translate-y-1">
              <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/10"><SnakeArt size={76} /></span>
              <span>
                <span className="block text-sm font-semibold text-gold">The last stop</span>
                <span className="block text-2xl font-bold">My First Python</span>
                <span className="mt-1 block text-white/85">Ready for real code? Write Python that talks, counts and draws, right here.</span>
              </span>
            </Link>
          </motion.li>
        </ol>
        <p className="mx-auto mt-14 max-w-2xl text-center text-[15px] text-ink/75"><Link to="/kids/curriculum" className="font-semibold text-[#1F6F6E] underline underline-offset-4">See how every level maps to the Cambridge curriculum</Link>.</p>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[15px] text-ink/75">For parents and teachers: games need a free account, set up by a parent or guardian for children, so stars and progress are saved across devices. Games show in 3D on devices that run it smoothly, and in a simpler view on others; switch with the 3D / Simple button. Zuva, the AI helper, never asks children for personal details; with an account it remembers only learning things (like favourite topics), which you can see or delete in Settings. Tap the speaker on any speech bubble to hear it read aloud.</p>
      </main>
      <ZuvaCompanion />
    </div>
  );
}
