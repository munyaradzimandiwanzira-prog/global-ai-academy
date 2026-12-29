import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star } from '@/components/icons';
import { KID_GAMES, MuteButton } from './KidsHome';
import { useKidsStars } from './kidsStore';
import { Spinner } from '@/components/ui';
import { ZuvaCompanion } from '@/features/zuva/ZuvaCompanion';
import { emitCoach, GENERIC_COACHING } from './coach';
import { LearnPanel } from './LearnPanel';
import { ViewToggle } from './three/ViewToggle';

/** Games that have a 3D view (the others are 2D only). */
const HAS_3D = new Set(['launch', 'maze', 'bridge']);

const GAMES = {
  maze: lazy(() => import('./games/RoboMaze')),
  turtle: lazy(() => import('./games/TurtleArt')),
  math: lazy(() => import('./games/MathSprint')),
  binary: lazy(() => import('./games/BinaryBulbs')),
  safari: lazy(() => import('./games/StemSafari')),
  bugs: lazy(() => import('./games/BugHunt')),
  pixels: lazy(() => import('./games/PixelPainter')),
  circuit: lazy(() => import('./games/CircuitLab')),
  sorting: lazy(() => import('./games/ComputerSort')),
  pcbuilder: lazy(() => import('./games/PCBuilder')),
  terminal: lazy(() => import('./games/TerminalTreasure')),
  functions: lazy(() => import('./games/FunctionFactory')),
  launch: lazy(() => import('./games/LaunchLab')),
  bridge: lazy(() => import('./games/BridgeBuilder')),
  packets: lazy(() => import('./games/PacketPost')),
  linebot: lazy(() => import('./games/LineBot')),
  gamemaker: lazy(() => import('./games/GameMaker')),
  teachai: lazy(() => import('./games/TeachMachine')),
} as const;

export default function KidsGame() {
  const { game = '' } = useParams();
  const { total } = useKidsStars();
  const meta = KID_GAMES.find((g) => g.id === game);
  const Game = GAMES[game as keyof typeof GAMES];
  // The original games don't describe their levels to the coach, so give Zuva a general picture.
  useEffect(() => { const g = GENERIC_COACHING[game]; if (g) emitCoach({ game, type: 'level', level: 'any', goal: g.goal, hints: g.hints }); }, [game]);
  if (!meta || !Game) return <Navigate to="/kids" replace />;
  return (
    <div className="min-h-screen bg-[#EEF4F3] font-kids text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/kids" className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold"><ArrowLeft className="h-4 w-4" /> All games</Link>
        <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl"><meta.art size={40} />{meta.title}</h1>
        <div className="flex items-center gap-2">
          {HAS_3D.has(game) && <ViewToggle className="hidden sm:flex" />}
          <MuteButton className="hidden sm:flex" />
          <div className="flex h-11 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold tabular"><Star className="h-4 w-4 fill-gold text-gold" /> {total}</div>
        </div>
      </header>
      <main className="px-4 pb-12 pt-2">
        {HAS_3D.has(game) && <div className="mb-3 flex justify-center sm:hidden"><ViewToggle /></div>}
        <Suspense fallback={<div className="flex justify-center py-20"><Spinner label="Loading game…" /></div>}>
          <Game />
        </Suspense>
        <LearnPanel game={game} />
      </main>
      <ZuvaCompanion game={game} />
    </div>
  );
}
