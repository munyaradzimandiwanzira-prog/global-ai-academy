import { useCallback, useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { UNITS, langLessonOpen, type LangCourseId } from '@shared/lang/zh-en';
import { isLangCourse } from '@shared/lang/engine';
import { ArrowLeft, Target } from '@/components/icons';
import { PageLoader } from '@/components/ui';
import { ZuvaChat } from '@/features/zuva/ZuvaChat';
import { useAuth } from '@/lib/auth';
import { useLangMe } from '@/features/lang/api';
import { say } from '@/features/esl/voice';

/** /languages/:course/talk/:unit: a role-play with Zuva at the end of each unit. */
export default function LangTalkPage() {
  const { course, unit } = useParams();
  const n = Number(unit);
  if (!isLangCourse(course) || !UNITS.some((u) => u.n === n)) return <Navigate to="/languages" replace />;
  return <Talk course={course} n={n} />;
}

function Talk({ course, n }: { course: LangCourseId; n: number }) {
  const u = UNITS.find((x) => x.n === n)!;
  const me = useLangMe(course);
  const { user } = useAuth();
  const zh = course === 'zh-for-en';
  useEffect(() => { document.title = `${zh ? 'Talk with Zuva' : '和 Zuva 对话'}: ${zh ? u.title.en : u.title.zh} | Global AI Academy`; }, [zh, u]);
  const mode = me.data?.settings.mode ?? 'adult';
  const pinyin = me.data?.settings.pinyin ?? true;
  const getContext = useCallback(() => ({ lang: { course, unit: n, mode, pinyin } }), [course, n, mode, pinyin]);
  // Mandarin learners hear Zuva in Mandarin; English learners hear English.
  const voice = useCallback((text: string) => say(text, 'gb', mode === 'kid' ? 'primary' : 'secondary', zh ? 'zh-CN' : 'en'), [mode, zh]);
  if (me.isLoading || !me.data) return <PageLoader />;
  if (!langLessonOpen(u.lessons[0]!.id, me.data.pro)) return <Navigate to={`/languages/${course}`} replace />;

  const greeting = zh
    ? `${u.talk.scene.en} I'll speak simple Mandarin, with pinyin and the meaning. Ready? 我们开始吧！(wǒmen kāishǐ ba! Let's begin!)`
    : `${u.talk.scene.zh} 我会用简单的英语和你聊天，需要时用中文解释。Ready? Let's begin!`;
  const starters = zh ? ['你好！', 'Can you go slower?', 'How do I say "my name is…"?'] : ['Hello!', '请说慢一点', 'Can you help me?'];

  return (
    <div className="container grid gap-6 py-6 lg:grid-cols-[320px_minmax(0,1fr)]" lang={zh ? 'en' : 'zh-Hans'}>
      <aside className="space-y-4">
        <Link to={`/languages/${course}`} className="inline-flex items-center gap-1 text-[15px] font-semibold text-teal-700 hover:underline dark:text-teal-300"><ArrowLeft /> {zh ? 'Back to the path' : '返回课程'}</Link>
        <div className="rounded-xl border-2 border-border bg-card p-5">
          <p className="text-[13px] font-bold uppercase tracking-wide text-muted-fg">{zh ? 'Unit' : '单元'} {u.n} · {zh ? u.title.en : u.title.zh}</p>
          <h1 className="mt-1 font-display text-2xl font-bold">{zh ? 'Talk with Zuva' : '和 Zuva 对话'}</h1>
          <p className="mt-2 text-muted-fg">{zh ? u.talk.scene.en : u.talk.scene.zh}</p>
          <h2 className="mt-4 flex items-center gap-2 text-[15px] font-bold"><Target className="text-[16px] text-teal-600" /> {zh ? 'Your goals' : '目标'}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">{u.talk.goals.map((g) => <li key={g.en}>{zh ? g.en : g.zh}</li>)}</ul>
        </div>
      </aside>
      <section aria-label={zh ? 'Conversation with Zuva' : '和 Zuva 的对话'} className="min-h-[70vh] overflow-hidden rounded-xl border-2 border-border bg-card">
        <ZuvaChat mode="lang" skin={mode === 'kid' ? 'kids' : 'grown'} greeting={greeting} starters={starters} getContext={getContext}
          threadKey={`lang:${course}:${n}`} signedIn={!!user} voice={voice} />
      </section>
    </div>
  );
}
