import { useEffect } from 'react';
import type { Face, Lang, LangMode } from '@shared/lang/engine';
import type { LangCourseId } from '@shared/lang/zh-en';
import { Volume2 } from '@/components/icons';
import { cn } from '@/lib/utils';
import { focusRing } from '@/features/esl/ui';
import { say, type Pace } from '@/features/esl/voice';

/** Interface text in the learner's own language: English for Mandarin learners, Chinese for English learners. */
const STRINGS = {
  check: { en: 'Check', zh: '检查' },
  continue: { en: 'Continue', zh: '继续' },
  skip: { en: "Can't listen or speak now", zh: '现在不方便听或说' },
  right: { en: 'Great!', zh: '太棒了！' },
  rightTypo: { en: 'Correct, but watch the spelling:', zh: '对了，注意拼写：' },
  wrong: { en: 'Correct answer:', zh: '正确答案：' },
  newWord: { en: 'New word', zh: '新单词' },
  grammarWord: { en: 'Grammar word', zh: '语法词' },
  pickMeaning: { en: 'What does this mean?', zh: '这是什么意思？' },
  pickHeard: { en: 'What do you hear?', zh: '你听到了什么？' },
  pairs: { en: 'Tap the matching pairs', zh: '点击配对' },
  tone: { en: 'Which tones do you hear?', zh: '' },
  buildTarget: { en: 'Write this in Chinese', zh: '用英语怎么说？' },
  buildSupport: { en: 'Write this in English', zh: '这句话是什么意思？' },
  typeIt: { en: 'Type this in English', zh: '用英语写出来' },
  speak: { en: 'Say this sentence', zh: '读出这句话' },
  tapToSpeak: { en: 'Tap and speak', zh: '点击后说话' },
  listening: { en: 'Listening…', zh: '正在听…' },
  checking: { en: 'Checking…', zh: '正在检查…' },
  heard: { en: 'Zuva heard:', zh: 'Zuva 听到：' },
  tip: { en: 'Tip', zh: '小贴士' },
  start: { en: 'Start lesson', zh: '开始学习' },
  quit: { en: 'Leave the lesson', zh: '退出' },
  lessonDone: { en: 'Lesson complete!', zh: '完成了！' },
  practiceDone: { en: 'Practice complete!', zh: '复习完成！' },
  xp: { en: 'XP', zh: '经验' },
  accuracy: { en: 'Accuracy', zh: '正确率' },
  streak: { en: 'Day streak', zh: '连续天数' },
  goalMet: { en: 'Daily goal reached!', zh: '今天的目标完成了！' },
  backToPath: { en: 'Back to the path', zh: '返回课程' },
  practiceMore: { en: 'Practise mistakes', zh: '复习错题' },
  listen: { en: 'Listen', zh: '听' },
  listenSlow: { en: 'Listen slowly', zh: '慢速' },
  typeHere: { en: 'Type your answer', zh: '在这里输入答案' },
  tryAgainLater: { en: "We'll come back to this one.", zh: '这道题稍后再练一次。' },
} as const;
export type StringKey = keyof typeof STRINGS;
export const uiLang = (course: LangCourseId): Lang => (course === 'zh-for-en' ? 'en' : 'zh');
export const t = (course: LangCourseId, key: StringKey) => STRINGS[key][uiLang(course)] || STRINGS[key].en;

export const voiceLang = (lang: Lang) => (lang === 'zh' ? 'zh-CN' : 'en') as 'zh-CN' | 'en';
export const paceFor = (mode: LangMode, single = false): Pace => (single ? 'word' : mode === 'kid' ? 'primary' : 'secondary');

/** Speak a face in its own language (Chinese faces in Mandarin, English ones in English). */
export const speakFace = (f: Face, mode: LangMode, slow = false) => say(f.text, 'gb', slow ? 'early' : paceFor(mode, f.text.length <= 6), voiceLang(f.lang));

/** Chinese text with pinyin underneath (when pinyin is on); English text as it is. */
export function FaceText({ face, pinyin, size = 'md', className }: { face: Face; pinyin: boolean; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const zh = face.lang === 'zh';
  const text = { sm: 'text-[17px]', md: 'text-[22px]', lg: 'text-[30px]', xl: 'text-[44px]' }[size];
  return (
    <span className={cn('inline-flex flex-col', className)} lang={zh ? 'zh-Hans' : 'en'}>
      <span className={cn(text, 'leading-tight', zh && 'font-medium tracking-wide')}>{face.text}</span>
      {zh && pinyin && face.py && <span className={cn('mt-0.5 font-normal text-muted-fg', size === 'xl' ? 'text-[20px]' : size === 'lg' ? 'text-[17px]' : 'text-[14px]')}>{face.py}</span>}
    </span>
  );
}

export function AudioButton({ face, mode, label, auto = false, big = false }: { face: Face; mode: LangMode; label: string; auto?: boolean; big?: boolean }) {
  useEffect(() => { if (auto) void speakFace(face, mode); }, [auto, face, mode]);
  return (
    <button type="button" onClick={() => void speakFace(face, mode)} aria-label={`${label}: ${face.text}`}
      className={cn('grid shrink-0 place-items-center rounded-full bg-teal text-white shadow-sm transition-transform hover:scale-105 active:scale-95', focusRing, big ? 'h-24 w-24' : 'h-11 w-11')}>
      <Volume2 className={big ? 'text-[44px]' : 'text-[22px]'} />
    </button>
  );
}

/** A big picture (emoji) for children and concrete words. */
export function Pic({ pic, size = 72 }: { pic?: string; size?: number }) {
  if (!pic) return null;
  return <span aria-hidden className="block leading-none" style={{ fontSize: size }}>{pic}</span>;
}
