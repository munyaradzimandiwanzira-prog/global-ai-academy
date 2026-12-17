import { useState } from 'react';
import type { Accent } from '@shared/esl';
import { Loader2, Volume2 } from '@/components/icons';
import { cn } from '@/lib/utils';
import { ZUVA_VOICES, getZuvaAccent, getZuvaVoice, previewVoice, setZuvaAccent, setZuvaVoice, type ZuvaVoiceId } from '@/features/esl/voice';

/** Settings → Zuva's voice. Remembered on this device; used everywhere Zuva reads aloud. */
export function ZuvaVoiceSettings() {
  const [voice, setVoice] = useState<ZuvaVoiceId>(getZuvaVoice);
  const [accent, setAccent] = useState<Accent>(getZuvaAccent);
  const [playing, setPlaying] = useState<ZuvaVoiceId | null>(null);

  const listen = async (v: ZuvaVoiceId, a = accent) => {
    setPlaying(v);
    try { await previewVoice(v, a); } finally { setPlaying((p) => (p === v ? null : p)); }
  };
  const choose = (v: ZuvaVoiceId) => { setZuvaVoice(v); setVoice(v); void listen(v); };
  const chooseAccent = (a: Accent) => { setZuvaAccent(a); setAccent(a); void listen(voice, a); };

  return (
    <section id="voice" className="card scroll-mt-24 p-6" aria-labelledby="voice-heading">
      <h2 id="voice-heading" className="font-display text-xl font-semibold">Zuva’s voice</h2>
      <p className="mt-2 max-w-prose text-sm text-muted-fg">
        Choose how Zuva sounds when it reads to you. Tap a voice to hear it. Your choice is remembered on this device.
      </p>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">Voice</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Zuva's voice">
          {ZUVA_VOICES.map((v) => {
            const on = v.id === voice;
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choose(v.id)}
                className={cn(
                  'flex min-h-14 items-center gap-3 rounded-xl border px-4 py-2 text-left transition-colors',
                  on ? 'border-teal-600 bg-teal/10 ring-2 ring-teal-600/30' : 'border-border hover:bg-muted',
                )}
              >
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', on ? 'bg-teal-600 text-white' : 'bg-muted text-ink')}>
                  {playing === v.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
                </span>
                <span>
                  <span className="block font-semibold">{v.label}</span>
                  <span className="block text-xs text-muted-fg">{v.note}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">Accent</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {([['gb', 'British English'], ['us', 'American English']] as const).map(([a, label]) => (
            <label key={a} className={cn('flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold', accent === a ? 'border-teal-600 bg-teal/10' : 'border-border')}>
              <input type="radio" name="zuva-accent" className="accent-[#23807F]" checked={accent === a} onChange={() => chooseAccent(a)} />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-fg">The English course keeps its own accent setting for lessons.</p>
      </fieldset>
    </section>
  );
}
