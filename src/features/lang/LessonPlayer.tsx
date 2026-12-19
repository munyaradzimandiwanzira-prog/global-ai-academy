import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { checkTiles, checkTyped, type Exercise, type LangMode } from '@shared/lang/engine';
import type { LangCourseId } from '@shared/lang/zh-en';
import { Check, Flame, Lightbulb, Mic, Target, Trophy, X, Zap } from '@/components/icons';
import { buttonClass } from '@/components/ui/Button';
import { Zuva } from '@/features/kids/Zuva';
import { play } from '@/features/kids/sfx';
import { focusRing } from '@/features/esl/ui';
import { micSupported, stopSpeaking, useMic } from '@/features/esl/voice';
import { cn } from '@/lib/utils';
import { errorMessage } from '@/lib/api';
import { hearLang, type CompleteResult } from './api';
import { AudioButton, FaceText, Pic, speakFace, t } from './ui';

type Result = { ok: boolean; typo?: boolean; answer?: string; missed?: string[] };
interface ExProps { ex: Exercise; course: LangCourseId; mode: LangMode; pinyin: boolean; locked: boolean; onAnswer: (r: Result) => void }

const optionBase = cn('w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-left transition-[border-color,background-color,transform] active:scale-[0.99] disabled:cursor-default', focusRing);
const optionState = (selected: boolean, verdict?: 'right' | 'wrong') =>
  verdict === 'right' ? 'border-teal bg-teal/10' : verdict === 'wrong' ? 'border-red-600 bg-red-50 dark:bg-red-950/40' : selected ? 'border-teal-600 bg-teal/5' : 'hover:border-teal/50 hover:bg-muted';

function CheckButton({ course, disabled, onClick }: { course: LangCourseId; disabled: boolean; onClick: () => void }) {
  return <button type="button" disabled={disabled} onClick={onClick} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true }, 'disabled:opacity-40')}>{t(course, 'check')}</button>;
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[22px] font-bold leading-snug sm:text-[26px]">{children}</h2>;
}

// ── Exercises ─────────────────────────────────────────────────────────────────

function Intro({ ex, course, mode, pinyin, onAnswer }: ExProps & { ex: Extract<Exercise, { kind: 'intro' }> }) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <p className="text-[13px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">{t(course, ex.gram ? 'grammarWord' : 'newWord')}</p>
      <Pic pic={ex.target.pic} size={mode === 'kid' ? 110 : 80} />
      <div className="flex items-center gap-4">
        <AudioButton face={ex.target} mode={mode} label={t(course, 'listen')} auto />
        <FaceText face={ex.target} pinyin={pinyin} size="xl" />
      </div>
      <FaceText face={ex.support} pinyin={false} size="md" className="text-muted-fg" />
      <div className="w-full pt-4"><button type="button" autoFocus onClick={() => onAnswer({ ok: true })} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true })}>{t(course, 'continue')}</button></div>
    </div>
  );
}

function Pick({ ex, course, mode, pinyin, locked, onAnswer }: ExProps & { ex: Extract<Exercise, { kind: 'pick' }> }) {
  const [sel, setSel] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'right' | 'wrong'>();
  const pictures = ex.options.every((o) => o.pic);
  const submit = useCallback(() => {
    if (sel === null) return;
    const ok = sel === ex.answer;
    setVerdict(ok ? 'right' : 'wrong');
    onAnswer({ ok, answer: ex.options[ex.answer]!.text });
  }, [sel, ex, onAnswer]);
  useEnter(!locked && sel !== null, submit);
  return (
    <div className="space-y-6">
      <Heading>{t(course, ex.listen ? 'pickHeard' : 'pickMeaning')}</Heading>
      <div className="flex items-center gap-4">
        <AudioButton face={ex.prompt} mode={mode} label={t(course, 'listen')} auto big={ex.listen} />
        {!ex.listen && <><Pic pic={ex.prompt.pic} size={56} /><FaceText face={ex.prompt} pinyin={pinyin} size="lg" /></>}
      </div>
      <div role="radiogroup" className={cn('grid gap-3', pictures ? 'grid-cols-2' : 'sm:grid-cols-2')}>
        {ex.options.map((o, i) => (
          <button key={i} type="button" role="radio" aria-checked={sel === i} disabled={locked} onClick={() => { setSel(i); if (o.lang === 'zh' || ex.listen) void speakFace(o, mode); }}
            className={cn(optionBase, optionState(sel === i, sel === i || (locked && i === ex.answer) ? (i === ex.answer && locked ? 'right' : sel === i ? verdict : undefined) : undefined), pictures && 'flex flex-col items-center gap-2 py-5 text-center')}>
            {pictures && <Pic pic={o.pic} size={mode === 'kid' ? 72 : 52} />}
            <FaceText face={o} pinyin={pinyin} size={pictures ? 'md' : 'md'} />
          </button>
        ))}
      </div>
      {!locked && <CheckButton course={course} disabled={sel === null} onClick={submit} />}
    </div>
  );
}

function Pairs({ ex, course, mode, pinyin, locked, onAnswer }: ExProps & { ex: Extract<Exercise, { kind: 'pairs' }> }) {
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [flash, setFlash] = useState<number | null>(null);
  const missed = useRef(new Set<string>());
  const tapRight = (j: number) => {
    if (left === null || locked) return;
    if (ex.rightItems[j] === ex.items[left]) {
      play('tap');
      const next = new Set(done).add(left);
      setDone(next); setLeft(null);
      if (next.size === ex.left.length) { const m = [...missed.current]; onAnswer({ ok: m.length === 0, missed: m }); }
    } else {
      play('wrong');
      missed.current.add(ex.items[left]!);
      setFlash(j); setTimeout(() => setFlash(null), 450);
    }
  };
  return (
    <div className="space-y-6">
      <Heading>{t(course, 'pairs')}</Heading>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-3">
          {ex.left.map((f, i) => (
            <button key={i} type="button" disabled={done.has(i) || locked} onClick={() => { setLeft(i); void speakFace(f, mode); }}
              className={cn(optionBase, 'min-h-14 text-center', done.has(i) ? 'border-transparent bg-muted text-muted-fg opacity-50' : left === i ? 'border-teal-600 bg-teal/10' : 'hover:border-teal/50')}>
              <FaceText face={f} pinyin={pinyin} size="sm" />
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {ex.right.map((f, j) => (
            <button key={j} type="button" disabled={done.has(ex.items.indexOf(ex.rightItems[j]!)) || locked} onClick={() => tapRight(j)}
              className={cn(optionBase, 'min-h-14 text-center', done.has(ex.items.indexOf(ex.rightItems[j]!)) ? 'border-transparent bg-muted text-muted-fg opacity-50' : flash === j ? 'border-red-600 bg-red-50 dark:bg-red-950/40' : 'hover:border-teal/50')}>
              <FaceText face={f} pinyin={pinyin} size="sm" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
function Tone({ ex, course, mode, pinyin, locked, onAnswer }: ExProps & { ex: Extract<Exercise, { kind: 'tone' }> }) {
  const [sel, setSel] = useState<number | null>(null);
  const submit = useCallback(() => { if (sel !== null) onAnswer({ ok: sel === ex.answer, answer: ex.options[ex.answer] }); }, [sel, ex, onAnswer]);
  useEnter(!locked && sel !== null, submit);
  return (
    <div className="space-y-6">
      <Heading>{t(course, 'tone')}</Heading>
      <div className="flex items-center gap-4">
        <AudioButton face={ex.word} mode={mode} label={t(course, 'listen')} auto big />
        <FaceText face={{ ...ex.word, py: undefined }} pinyin={false} size="xl" />
      </div>
      <div role="radiogroup" className="grid grid-cols-2 gap-3">
        {ex.options.map((o, i) => (
          <button key={o} type="button" role="radio" aria-checked={sel === i} disabled={locked} onClick={() => setSel(i)}
            className={cn(optionBase, 'text-center text-[24px] font-medium', optionState(sel === i, locked && i === ex.answer ? 'right' : locked && sel === i ? 'wrong' : undefined))}>{o}</button>
        ))}
      </div>
      {!locked && <CheckButton course={course} disabled={sel === null} onClick={submit} />}
      {pinyin && <p className="text-[14px] text-muted-fg">ā first · á second · ǎ third · à fourth</p>}
    </div>
  );
}

function Build({ ex, course, mode, pinyin, locked, onAnswer }: ExProps & { ex: Extract<Exercise, { kind: 'build' }> }) {
  const [chosen, setChosen] = useState<number[]>([]);
  const submit = useCallback(() => {
    const words = chosen.map((i) => ex.tiles[i]!.text);
    const ok = checkTiles(words, ex.answers);
    onAnswer({ ok, answer: ex.answers[0]!.join(ex.into === 'zh' ? '' : ' ') });
  }, [chosen, ex, onAnswer]);
  useEnter(!locked && chosen.length > 0, submit);
  const tap = (i: number) => {
    if (locked) return;
    play('tap');
    setChosen((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]));
    if (ex.tiles[i]!.lang === 'zh' && !chosen.includes(i)) void speakFace(ex.tiles[i]!, mode);
  };
  const tile = (i: number) => (
    <motion.button layout key={i} type="button" onClick={() => tap(i)} disabled={locked}
      className={cn('rounded-lg border-2 border-border bg-card px-3 py-2 shadow-[0_2px_0_rgb(0_0_0/0.08)] transition-colors hover:border-teal/50', focusRing)}>
      <FaceText face={ex.tiles[i]!} pinyin={pinyin} size="sm" />
    </motion.button>
  );
  return (
    <div className="space-y-6">
      <Heading>{t(course, ex.into === (course === 'zh-for-en' ? 'zh' : 'en') ? 'buildTarget' : 'buildSupport')}</Heading>
      <div className="flex items-start gap-4">
        {ex.prompt.lang === (course === 'zh-for-en' ? 'zh' : 'en') && <AudioButton face={ex.prompt} mode={mode} label={t(course, 'listen')} auto />}
        <FaceText face={ex.prompt} pinyin={pinyin} size="md" />
      </div>
      <div className="flex min-h-[76px] flex-wrap content-start gap-2 border-b-2 border-border pb-3" aria-label="Your answer">
        {chosen.map(tile)}
      </div>
      <div className="flex flex-wrap justify-center gap-2" aria-label="Word bank">
        {ex.tiles.map((_, i) => (chosen.includes(i) ? <span key={i} className="invisible rounded-lg border-2 px-3 py-2"><FaceText face={ex.tiles[i]!} pinyin={pinyin} size="sm" /></span> : tile(i)))}
      </div>
      {!locked && <CheckButton course={course} disabled={!chosen.length} onClick={submit} />}
    </div>
  );
}

function TypeIt({ ex, course, mode, pinyin, locked, onAnswer }: ExProps & { ex: Extract<Exercise, { kind: 'type' }> }) {
  const [text, setText] = useState('');
  const submit = useCallback(() => { const v = checkTyped(text, ex.answers); onAnswer({ ok: v.ok, typo: v.typo, answer: v.best }); }, [text, ex, onAnswer]);
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (!locked && text.trim()) submit(); }}>
      <Heading>{t(course, 'typeIt')}</Heading>
      <div className="flex items-start gap-4">
        {ex.prompt.lang === 'zh' && <AudioButton face={ex.prompt} mode={mode} label={t(course, 'listen')} auto />}
        <FaceText face={ex.prompt} pinyin={pinyin} size="md" />
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={locked} rows={3} lang="en" autoFocus autoCapitalize="sentences" spellCheck={false}
        aria-label={t(course, 'typeHere')} placeholder={t(course, 'typeHere')}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!locked && text.trim()) submit(); } }}
        className="input min-h-[96px] w-full resize-none text-[18px]" />
      {!locked && <button type="submit" disabled={!text.trim()} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true }, 'disabled:opacity-40')}>{t(course, 'check')}</button>}
    </form>
  );
}

function Speak({ ex, course, mode, pinyin, locked, onAnswer, onSkip }: ExProps & { ex: Extract<Exercise, { kind: 'speak' }>; onSkip: () => void }) {
  const mic = useMic(mode === 'kid' ? 6000 : 9000);
  const [heard, setHeard] = useState<string | null>(null);
  const canMic = micSupported();
  const go = async () => {
    stopSpeaking();
    const blob = await mic.record();
    if (!blob) return;
    try {
      const r = await hearLang(blob, ex.say.text, ex.say.lang, mode);
      setHeard(r.heard || '…');
      onAnswer({ ok: r.ok, answer: ex.say.text });
    } catch (e) {
      mic.setError(errorMessage(e));
    } finally {
      mic.setState('idle');
    }
  };
  const listening = mic.state === 'listening';
  return (
    <div className="space-y-6">
      <Heading>{t(course, 'speak')}</Heading>
      <div className="flex items-start gap-4">
        <AudioButton face={ex.say} mode={mode} label={t(course, 'listen')} auto />
        <div className="flex flex-col gap-2">
          <FaceText face={ex.say} pinyin={pinyin} size="lg" />
          <FaceText face={ex.meaning} pinyin={false} size="sm" className="text-muted-fg" />
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 pt-2">
        {canMic ? (
          <motion.button type="button" disabled={locked || mic.state === 'checking' || mic.state === 'asking'} onClick={() => (listening ? mic.stop() : void go())}
            animate={listening ? { scale: 1 + mic.level * 0.25 } : { scale: 1 }}
            aria-label={listening ? 'Stop' : t(course, 'tapToSpeak')}
            className={cn('grid h-24 w-24 place-items-center rounded-full shadow-md transition-colors disabled:opacity-45', focusRing, listening ? 'bg-red-700 text-white' : 'bg-gold text-ink-900 hover:bg-gold-600')}>
            <Mic className="text-[40px]" />
          </motion.button>
        ) : null}
        <p className="min-h-6 text-center text-[15px] font-semibold" role="status">
          {listening ? t(course, 'listening') : mic.state === 'checking' ? t(course, 'checking') : heard ? <>{t(course, 'heard')} “{heard}”</> : canMic ? t(course, 'tapToSpeak') : ''}
        </p>
        {mic.error && <p className="text-center text-[15px] font-semibold text-red-700 dark:text-red-300">{mic.error}</p>}
        {!locked && <button type="button" onClick={onSkip} className={cn('min-h-11 rounded-full px-4 text-[15px] font-semibold text-teal-700 hover:bg-teal/10 dark:text-teal-300', focusRing)}>{t(course, 'skip')}</button>}
      </div>
    </div>
  );
}

function useEnter(active: boolean, fn: () => void) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); fn(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active, fn]);
}

// ── The player ─────────────────────────────────────────────────────────────────

export interface PlayerProps {
  course: LangCourseId;
  exercises: Exercise[];
  mode: LangMode;
  pinyin: boolean;
  tip?: { title: string; text: string };
  finishLabel: 'lessonDone' | 'practiceDone';
  onFinish: (results: { item: string; correct: boolean }[]) => Promise<CompleteResult | null>;
  onExit: () => void;
  onPractice?: () => void;
}

export function LessonPlayer({ course, exercises, mode, pinyin, tip, finishLabel, onFinish, onExit, onPractice }: PlayerProps) {
  const [queue, setQueue] = useState<Exercise[]>(exercises);
  const [idx, setIdx] = useState(0);
  const [showTip, setShowTip] = useState(!!tip);
  const [feedback, setFeedback] = useState<Result | null>(null);
  const [summary, setSummary] = useState<CompleteResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef(new Map<string, boolean>());
  const retried = useRef(new Set<number>());
  const ex = queue[idx];
  const graded = exercises.filter((e) => e.kind !== 'intro').length;

  const record = (item: string, ok: boolean) => { if (!first.current.has(item)) first.current.set(item, ok); };
  const onAnswer = useCallback((r: Result) => {
    if (!ex) return;
    if (ex.kind === 'intro') { setIdx((i) => i + 1); return; }
    if (ex.kind === 'pairs') { ex.items.forEach((it) => record(it, !r.missed?.includes(it))); setIdx((i) => i + 1); return; }
    record(ex.item, r.ok);
    play(r.ok ? 'right' : 'wrong');
    setFeedback(r);
  }, [ex]);

  const next = useCallback(() => {
    if (feedback && !feedback.ok && ex && !retried.current.has(idx)) {
      retried.current.add(idx);
      setQueue((q) => [...q, ex]);       // try it again at the end, like a good teacher would
    }
    setFeedback(null);
    setIdx((i) => i + 1);
  }, [feedback, ex, idx]);
  useEnter(!!feedback, next);

  // Finished: save once.
  useEffect(() => {
    if (ex || saving || summary || error) return;
    setSaving(true);
    play('win');
    const results = [...first.current].map(([item, correct]) => ({ item, correct }));
    onFinish(results).then((s) => setSummary(s ?? { xp: 0, score: 0, correct: 0, total: 0, totalXp: 0, todayXp: 0, streak: 0, goal: 0, goalMet: false }))
      .catch((e) => setError(errorMessage(e))).finally(() => setSaving(false));
  }, [ex, saving, summary, error, onFinish]);

  const progress = Math.min(1, idx / Math.max(1, queue.length));

  if (showTip && tip) {
    return (
      <Shell onExit={onExit} progress={0} course={course}>
        <div className="space-y-6">
          <div className="flex items-start gap-4">
            <Zuva size={mode === 'kid' ? 96 : 72} mood="happy" className="shrink-0" />
            <div className="rounded-lg bg-gold-100 p-5 text-ink-900 dark:bg-night-700 dark:text-fg">
              <p className="mb-2 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide"><Lightbulb className="text-[16px]" /> {t(course, 'tip')} · {tip.title}</p>
              <p className="text-[17px] leading-relaxed" lang={course === 'zh-for-en' ? 'en' : 'zh-Hans'}>{tip.text}</p>
            </div>
          </div>
          <button type="button" autoFocus onClick={() => setShowTip(false)} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true })}>{t(course, 'start')}</button>
        </div>
      </Shell>
    );
  }

  if (!ex) {
    return (
      <Shell onExit={onExit} progress={1} course={course}>
        <div className="flex flex-col items-center gap-6 py-6 text-center" role="status">
          <Zuva size={120} mood="wow" />
          <h2 className="font-display text-[32px] font-bold">{t(course, finishLabel)}</h2>
          {saving && <p className="text-muted-fg">…</p>}
          {error && <p className="font-semibold text-red-700 dark:text-red-300">{error}</p>}
          {summary && (
            <>
              <div className="grid w-full max-w-md grid-cols-3 gap-3">
                <Stat icon={<Zap className="text-[24px] text-gold-600" />} value={`+${summary.xp}`} label={t(course, 'xp')} />
                <Stat icon={<Target className="text-[24px] text-teal-600" />} value={`${summary.score}%`} label={t(course, 'accuracy')} />
                <Stat icon={<Flame className="text-[24px] text-orange-600" />} value={String(summary.streak)} label={t(course, 'streak')} />
              </div>
              {summary.goalMet && <p className="flex items-center gap-2 font-semibold text-teal-700 dark:text-teal-300"><Trophy className="text-[20px]" /> {t(course, 'goalMet')}</p>}
            </>
          )}
          <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <button type="button" onClick={onExit} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true })}>{t(course, 'backToPath')}</button>
            {onPractice && summary && summary.score < 100 && <button type="button" onClick={onPractice} className={buttonClass({ variant: 'outlined', size: 'lg', fullWidth: true })}>{t(course, 'practiceMore')}</button>}
          </div>
        </div>
      </Shell>
    );
  }

  const props: ExProps = { ex, course, mode, pinyin, locked: !!feedback, onAnswer };
  const skip = () => { setFeedback(null); setIdx((i) => i + 1); };
  return (
    <Shell onExit={onExit} progress={progress} course={course} footer={feedback && (
      <div role="status" className={cn('border-t-2 px-4 py-4 sm:px-6', feedback.ok ? 'border-teal bg-teal/10' : 'border-red-600 bg-red-50 dark:bg-red-950/40')}>
        <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className={cn('flex items-start gap-3', feedback.ok ? 'text-teal-800 dark:text-teal-200' : 'text-red-800 dark:text-red-200')}>
            <span className={cn('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-white', feedback.ok ? 'bg-teal' : 'bg-red-600')}>{feedback.ok ? <Check className="text-[20px]" /> : <X className="text-[20px]" />}</span>
            <div>
              <p className="text-[18px] font-bold">{feedback.ok ? (feedback.typo ? t(course, 'rightTypo') : t(course, 'right')) : t(course, 'wrong')}</p>
              {(!feedback.ok || feedback.typo) && feedback.answer && <p className="text-[17px]" lang={/\p{Script=Han}/u.test(feedback.answer) ? 'zh-Hans' : 'en'}>{feedback.answer}</p>}
              {!feedback.ok && !retried.current.has(idx) && <p className="mt-1 text-[14px] opacity-80">{t(course, 'tryAgainLater')}</p>}
            </div>
          </div>
          <button type="button" autoFocus onClick={next} className={buttonClass({ color: feedback.ok ? 'action' : 'primary', size: 'lg' }, 'sm:min-w-40')}>{t(course, 'continue')}</button>
        </div>
      </div>
    )}>
      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
          {ex.kind === 'intro' && <Intro {...props} ex={ex} />}
          {ex.kind === 'pick' && <Pick {...props} ex={ex} />}
          {ex.kind === 'pairs' && <Pairs {...props} ex={ex} />}
          {ex.kind === 'tone' && <Tone {...props} ex={ex} />}
          {ex.kind === 'build' && <Build {...props} ex={ex} />}
          {ex.kind === 'type' && <TypeIt {...props} ex={ex} />}
          {ex.kind === 'speak' && <Speak {...props} ex={ex} onSkip={skip} />}
        </motion.div>
      </AnimatePresence>
      <p className="sr-only" aria-live="polite">{idx + 1} / {queue.length} · {graded}</p>
    </Shell>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border-2 border-border bg-card px-3 py-4">
      {icon}
      <span className="font-display text-[26px] font-bold leading-none">{value}</span>
      <span className="text-[13px] font-semibold text-muted-fg">{label}</span>
    </div>
  );
}

function Shell({ children, footer, progress, onExit, course }: { children: React.ReactNode; footer?: React.ReactNode; progress: number; onExit: () => void; course: LangCourseId }) {
  return (
    <div className="flex min-h-[calc(100vh-110px)] flex-col">
      <div className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-6 sm:px-6">
        <button type="button" onClick={onExit} aria-label={t(course, 'quit')} className={cn('grid h-11 w-11 place-items-center rounded-full text-muted-fg hover:bg-muted', focusRing)}><X className="text-[24px]" /></button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <motion.div className="h-full rounded-full bg-teal" animate={{ width: `${progress * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>
      </div>
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">{children}</div>
      {footer && <div className="sticky bottom-0">{footer}</div>}
      {!footer && <div className="h-4" />}
    </div>
  );
}
