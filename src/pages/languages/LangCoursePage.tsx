import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { UNITS, langLessonOpen, type LangCourseId } from '@shared/lang/zh-en';
import { DAILY_GOALS, LANG_COURSES, isLangCourse, type LangMode } from '@shared/lang/engine';
import { Check, Flame, Lock, MessageCircle, RotateCcw, Settings, Star, Zap } from '@/components/icons';
import { PageLoader } from '@/components/ui';
import { buttonClass } from '@/components/ui/Button';
import { Zuva } from '@/features/kids/Zuva';
import { focusRing } from '@/features/esl/ui';
import { useLangActions, useLangMe, type LangMe, type LangSettings } from '@/features/lang/api';
import { cn } from '@/lib/utils';

const COPY = {
  'zh-for-en': {
    title: 'Learn Mandarin with Zuva', sub: 'Mandarin Chinese · for English speakers', streak: 'day streak', xp: 'XP', today: 'today', goal: 'Daily goal',
    practice: 'Practice', practiceDue: (n: number) => (n ? `${n} to review` : 'Review your words'), start: 'Start', again: 'Again', locked: 'Plus',
    talk: 'Talk with Zuva', unit: 'Unit', who: 'Who is learning?', grown: 'Me (teen or adult)', child: 'A child', settings: 'Settings', pinyin: 'Show pinyin',
    save: 'Save', close: 'Close', next: 'Up next', modeLabel: 'Learner', plus: 'Units 3 to 10 are part of Plus.', upgrade: 'See Plus',
    whoHint: 'Children get pictures, tapping instead of typing, and shorter lessons.',
  },
  'en-for-zh': {
    title: '和 Zuva 学英语', sub: 'English · 给说中文的学习者', streak: '天连续学习', xp: '经验', today: '今天', goal: '每日目标',
    practice: '复习', practiceDue: (n: number) => (n ? `${n} 个待复习` : '复习学过的内容'), start: '开始', again: '再练', locked: 'Plus',
    talk: '和 Zuva 对话', unit: '单元', who: '谁在学习？', grown: '我自己（青少年或成人）', child: '孩子', settings: '设置', pinyin: '显示拼音',
    save: '保存', close: '关闭', next: '下一课', modeLabel: '学习者', plus: '第3到第10单元属于 Plus 会员内容。', upgrade: '了解 Plus',
    whoHint: '儿童模式：更多图片，点选代替打字，课程更短。',
  },
} as const;

export default function LangCoursePage() {
  const { course } = useParams();
  if (!isLangCourse(course)) return <Navigate to="/languages" replace />;
  return <CoursePath course={course} />;
}

function CoursePath({ course }: { course: LangCourseId }) {
  const me = useLangMe(course);
  const actions = useLangActions(course);
  const c = COPY[course];
  const info = LANG_COURSES[course];
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => { document.title = `${c.title} | Global AI Academy`; }, [c.title]);
  if (me.isLoading || !me.data) return <PageLoader />;
  const data = me.data;
  const done = new Map(data.done.map((d) => [d.lessonId, d]));
  const nextId = UNITS.flatMap((u) => u.lessons).find((l) => !done.has(l.id) && langLessonOpen(l.id, data.pro))?.id;
  const uiLang = course === 'zh-for-en' ? 'en' : 'zh-Hans';

  return (
    <div className="container py-8" lang={uiLang}>
      {!data.configured && <WhoIsLearning course={course} settings={data.settings} onSave={actions.saveSettings} />}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-8">
          <header>
            <p className="text-[15px] font-semibold text-teal-700 dark:text-teal-300"><Link to="/languages" className="hover:underline">Languages · 语言</Link> / {c.sub}</p>
            <h1 className="mt-2 font-display text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.05] tracking-[-0.02em]">{c.title}</h1>
          </header>

          {UNITS.map((u) => {
            const open = langLessonOpen(u.lessons[0]!.id, data.pro);
            const finished = u.lessons.filter((l) => done.has(l.id)).length;
            return (
              <section key={u.n} aria-labelledby={`unit-${u.n}`} className="rounded-xl border-2 border-border bg-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-4">
                  <span aria-hidden className="text-[44px] leading-none">{u.pic}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold uppercase tracking-wide text-muted-fg">{c.unit} {u.n} · HSK {u.hsk} · {u.cefr}</p>
                    <h2 id={`unit-${u.n}`} className="font-display text-xl font-bold">
                      {course === 'zh-for-en' ? <>{u.title.en} <span lang="zh-Hans" className="font-medium text-muted-fg">{u.title.zh}</span></> : <>{u.title.zh} <span lang="en" className="font-medium text-muted-fg">{u.title.en}</span></>}
                    </h2>
                  </div>
                  <span className="text-[14px] font-semibold text-muted-fg">{finished}/{u.lessons.length}</span>
                </div>
                <ol className="mt-5 grid gap-3 sm:grid-cols-2">
                  {u.lessons.map((l) => {
                    const d = done.get(l.id);
                    const isNext = l.id === nextId;
                    const title = course === 'zh-for-en' ? l.title.en : l.title.zh;
                    const other = course === 'zh-for-en' ? l.title.zh : l.title.en;
                    return (
                      <li key={l.id}>
                        {open ? (
                          <Link to={`/languages/${course}/lesson/${l.id}`} aria-current={isNext ? 'step' : undefined}
                            className={cn('flex h-full items-center gap-3 rounded-lg border-2 p-3 transition-colors', focusRing, isNext ? 'border-teal bg-teal/10' : 'border-border hover:border-teal/50 hover:bg-muted')}>
                            <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full font-bold', d ? 'bg-gold text-ink-900' : isNext ? 'bg-teal text-white' : 'bg-muted text-muted-fg')}>
                              {d ? (d.best === 100 ? <Star className="text-[20px]" /> : <Check className="text-[20px]" />) : l.n}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold leading-snug">{title}</span>
                              <span className="block truncate text-[14px] text-muted-fg" lang={course === 'zh-for-en' ? 'zh-Hans' : 'en'}>{other}</span>
                            </span>
                            {isNext && <span className="rounded-full bg-teal px-3 py-1 text-[13px] font-bold text-white">{c.start}</span>}
                            {d && !isNext && <span className="text-[13px] font-semibold text-muted-fg">{d.best}%</span>}
                          </Link>
                        ) : (
                          <div className="flex h-full items-center gap-3 rounded-lg border-2 border-dashed border-border p-3 text-muted-fg">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted"><Lock className="text-[20px]" /></span>
                            <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block truncate text-[14px]">{other}</span></span>
                            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[12px] font-bold text-gold-700">{c.locked}</span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
                {open ? (
                  <Link to={`/languages/${course}/talk/${u.n}`} className={cn('mt-4 flex items-center gap-3 rounded-lg bg-gold-100 p-3 text-ink-900 transition-colors hover:bg-gold-200 dark:bg-night-700 dark:text-fg', focusRing)}>
                    <Zuva size={40} mood="happy" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{c.talk}</span>
                      <span className="block text-[14px] opacity-80">{course === 'zh-for-en' ? u.talk.scene.en : u.talk.scene.zh}</span>
                    </span>
                    <MessageCircle className="text-[20px]" />
                  </Link>
                ) : (
                  <p className="mt-4 text-[14px] text-muted-fg">{c.plus} <Link to="/pricing" className="font-semibold text-teal-700 underline dark:text-teal-300">{c.upgrade}</Link></p>
                )}
              </section>
            );
          })}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-[125px] lg:self-start">
          <Stats data={data} course={course} />
          <Link to={`/languages/${course}/practice`} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true })}>
            <RotateCcw className="text-[20px]" /> {c.practice} · {c.practiceDue(data.reviewDue)}
          </Link>
          <button type="button" onClick={() => setSettingsOpen((o) => !o)} aria-expanded={settingsOpen} className={buttonClass({ variant: 'outlined', fullWidth: true })}><Settings className="text-[20px]" /> {c.settings}</button>
          {settingsOpen && <SettingsForm course={course} settings={data.settings} onSave={async (s) => { await actions.saveSettings(s); setSettingsOpen(false); }} />}
          <p className="text-[13px] text-muted-fg">{info.title} · AI-written course, being reviewed by native-speaker teachers.</p>
        </aside>
      </div>
    </div>
  );
}

function Stats({ data, course }: { data: LangMe; course: LangCourseId }) {
  const c = COPY[course];
  const pct = Math.min(100, Math.round((data.todayXp / Math.max(1, data.settings.dailyGoal)) * 100));
  return (
    <div className="rounded-xl border-2 border-border bg-card p-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2"><Flame className={cn('text-[32px]', data.streak ? 'text-orange-600' : 'text-muted-fg')} /><div><p className="font-display text-[26px] font-bold leading-none">{data.streak}</p><p className="text-[13px] text-muted-fg">{c.streak}</p></div></div>
        <div className="flex items-center gap-2"><Zap className="text-[32px] text-gold-600" /><div><p className="font-display text-[26px] font-bold leading-none">{data.totalXp}</p><p className="text-[13px] text-muted-fg">{c.xp}</p></div></div>
      </div>
      <div className="mt-5">
        <div className="mb-1 flex justify-between text-[14px] font-semibold"><span>{c.goal}</span><span>{data.todayXp} / {data.settings.dailyGoal} {c.xp}</span></div>
        <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={c.goal}>
          <div className="h-full rounded-full bg-gold transition-[width]" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

function SettingsForm({ course, settings, onSave }: { course: LangCourseId; settings: LangSettings; onSave: (s: LangSettings) => Promise<void> }) {
  const c = COPY[course];
  const [s, setS] = useState(settings);
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4 rounded-xl border-2 border-border bg-card p-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await onSave(s); } finally { setBusy(false); } }}>
      <fieldset>
        <legend className="mb-2 text-[14px] font-semibold">{c.modeLabel}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['adult', 'kid'] as LangMode[]).map((m) => (
            <label key={m} className={cn('cursor-pointer rounded-lg border-2 px-3 py-2 text-center text-[14px] font-semibold', s.mode === m ? 'border-teal bg-teal/10' : 'border-border')}>
              <input type="radio" name="mode" className="sr-only" checked={s.mode === m} onChange={() => setS({ ...s, mode: m })} />{m === 'adult' ? c.grown : c.child}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-[14px] font-semibold">{c.goal}
        <select value={s.dailyGoal} onChange={(e) => setS({ ...s, dailyGoal: Number(e.target.value) })} className="input mt-1 w-full">
          {DAILY_GOALS.map((g) => <option key={g} value={g}>{g} {c.xp}</option>)}
        </select>
      </label>
      {course === 'zh-for-en' && (
        <label className="flex items-center gap-2 text-[14px] font-semibold"><input type="checkbox" checked={s.pinyin} onChange={(e) => setS({ ...s, pinyin: e.target.checked })} className="h-5 w-5" /> {c.pinyin}</label>
      )}
      <button disabled={busy} className={buttonClass({ color: 'action', fullWidth: true })}>{c.save}</button>
    </form>
  );
}

function WhoIsLearning({ course, settings, onSave }: { course: LangCourseId; settings: LangSettings; onSave: (s: LangSettings) => Promise<void> }) {
  const c = COPY[course];
  const choose = (mode: LangMode) => void onSave({ ...settings, mode, dailyGoal: mode === 'kid' ? 10 : 20 });
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="who-title" className="fixed inset-0 z-50 grid place-items-center bg-ink-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-card p-6 text-center shadow-xl">
        <Zuva size={96} mood="happy" className="mx-auto" />
        <h2 id="who-title" className="mt-3 font-display text-2xl font-bold">{c.who}</h2>
        <p className="mt-2 text-muted-fg">{c.whoHint}</p>
        <div className="mt-6 grid gap-3">
          <button type="button" autoFocus onClick={() => choose('adult')} className={buttonClass({ color: 'action', size: 'lg', fullWidth: true })}>{c.grown}</button>
          <button type="button" onClick={() => choose('kid')} className={buttonClass({ variant: 'outlined', size: 'lg', fullWidth: true })}>{c.child}</button>
        </div>
      </div>
    </div>
  );
}
