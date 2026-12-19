import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { langLessonOpen, lessonById, type LangCourseId } from '@shared/lang/zh-en';
import { buildLesson, buildPractice, isLangCourse, seedOf, type Exercise } from '@shared/lang/engine';
import { PageLoader } from '@/components/ui';
import { buttonClass } from '@/components/ui/Button';
import { Zuva } from '@/features/kids/Zuva';
import { LessonPlayer } from '@/features/lang/LessonPlayer';
import { useLangActions, useLangMe } from '@/features/lang/api';
import { stopSpeaking } from '@/features/esl/voice';

/** /languages/:course/lesson/:lessonId and /languages/:course/practice */
export default function LangLessonPage({ practice = false }: { practice?: boolean }) {
  const { course, lessonId } = useParams();
  if (!isLangCourse(course)) return <Navigate to="/languages" replace />;
  if (!practice && !lessonById(lessonId ?? '')) return <Navigate to={`/languages/${course}`} replace />;
  return <Lesson key={`${course}:${lessonId ?? 'practice'}`} course={course} lessonId={practice ? undefined : lessonId} />;
}

function Lesson({ course, lessonId }: { course: LangCourseId; lessonId?: string }) {
  const me = useLangMe(course);
  const actions = useLangActions(course);
  const navigate = useNavigate();
  const [practiceItems, setPracticeItems] = useState<string[] | null>(null);
  const [round, setRound] = useState(0);
  const lesson = lessonId ? lessonById(lessonId) : undefined;
  const back = useCallback(() => { stopSpeaking(); navigate(`/languages/${course}`); }, [course, navigate]);

  useEffect(() => {
    document.title = `${lesson ? (course === 'zh-for-en' ? lesson.title.en : lesson.title.zh) : course === 'zh-for-en' ? 'Practice' : '复习'} | Global AI Academy`;
    return () => stopSpeaking();
  }, [lesson, course]);
  useEffect(() => { if (!lessonId) void actions.review().then((r) => setPracticeItems(r.items)); }, [lessonId, round]); // eslint-disable-line react-hooks/exhaustive-deps

  const mode = me.data?.settings.mode ?? 'adult';
  const exercises: Exercise[] | null = useMemo(() => {
    if (!me.data) return null;
    if (lesson) return buildLesson(lesson.id, course, { mode, seed: seedOf(`${course}:${lesson.id}:${me.data.done.find((d) => d.lessonId === lesson.id)?.times ?? 0}`) });
    return practiceItems ? buildPractice(practiceItems, course, { mode, seed: Date.now() }) : null;
  }, [me.data, lesson, course, mode, practiceItems]);

  if (me.isLoading || !me.data || !exercises) return <PageLoader />;
  if (lesson && !langLessonOpen(lesson.id, me.data.pro)) {
    return (
      <div className="container flex flex-col items-center gap-4 py-16 text-center">
        <Zuva size={110} mood="think" />
        <h1 className="font-display text-3xl font-bold">{course === 'zh-for-en' ? 'This unit is part of Plus' : '这个单元属于 Plus 内容'}</h1>
        <p className="max-w-md text-muted-fg">{course === 'zh-for-en' ? 'Units 1 and 2 are free. Plus unlocks every unit, unlimited practice and role-plays with Zuva.' : '第1和第2单元免费。Plus 会员可以学习所有单元。'}</p>
        <div className="flex gap-3"><Link to="/pricing" className={buttonClass({ color: 'action' })}>Plus</Link><Link to={`/languages/${course}`} className={buttonClass({ variant: 'outlined' })}>{course === 'zh-for-en' ? 'Back' : '返回'}</Link></div>
      </div>
    );
  }
  if (!lesson && exercises.length === 0) {
    return (
      <div className="container flex flex-col items-center gap-4 py-16 text-center">
        <Zuva size={110} mood="happy" />
        <h1 className="font-display text-3xl font-bold">{course === 'zh-for-en' ? 'Nothing to review yet' : '还没有需要复习的内容'}</h1>
        <p className="text-muted-fg">{course === 'zh-for-en' ? 'Finish a lesson first, and the words and sentences come back here at just the right time.' : '先完成一课，学过的内容会在合适的时候回到这里。'}</p>
        <Link to={`/languages/${course}`} className={buttonClass({ color: 'action' })}>{course === 'zh-for-en' ? 'Back to the path' : '返回课程'}</Link>
      </div>
    );
  }

  const tip = lesson ? { title: course === 'zh-for-en' ? lesson.title.en : lesson.title.zh, text: course === 'zh-for-en' ? lesson.tipZh : lesson.tipEn } : undefined;
  return (
    <LessonPlayer
      key={round}
      course={course}
      exercises={exercises}
      mode={mode}
      pinyin={me.data.settings.pinyin || course === 'en-for-zh' ? me.data.settings.pinyin : false}
      tip={tip}
      finishLabel={lesson ? 'lessonDone' : 'practiceDone'}
      onFinish={(results) => (results.length ? actions.complete({ kind: lesson ? 'lesson' : 'practice', lessonId: lesson?.id, results }) : Promise.resolve(null))}
      onExit={back}
      onPractice={() => { navigate(`/languages/${course}/practice`); setRound((r) => r + 1); }}
    />
  );
}
