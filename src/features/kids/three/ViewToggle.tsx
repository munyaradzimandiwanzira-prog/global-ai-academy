import { cn } from '@/lib/utils';
import { useKidsView, weakDeviceReason } from './capability';

/** "3D / Simple" switch. Hidden when the device can't run 3D at all. */
export function ViewToggle({ className }: { className?: string }) {
  const [view, setView, can] = useKidsView();
  if (!can) return null;
  const reason = view === '2d' ? weakDeviceReason() : null;
  return (
    <div className={cn('flex h-11 items-center rounded-full bg-white p-1 text-sm font-bold', className)} role="group" aria-label="Game view">
      {(['3d', '2d'] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => setView(v)}
          title={v === '3d' ? 'Show the games in 3D' : reason ? `Simple view (${reason})` : 'Simple, faster view'}
          className={cn('h-9 rounded-full px-3.5 transition-colors', view === v ? 'bg-ink text-white' : 'text-ink/70 hover:text-ink')}
        >
          {v === '3d' ? '3D' : 'Simple'}
        </button>
      ))}
    </div>
  );
}
