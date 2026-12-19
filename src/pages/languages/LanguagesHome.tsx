import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LESSONS, SENTENCES, UNITS } from '@shared/lang/zh-en';
import { VOCAB } from '@shared/lang/zh-en-vocab';
import { ArrowRight, Ear, Flame, Mic, MessageCircle } from '@/components/icons';
import { Zuva } from '@/features/kids/Zuva';
import { focusRing } from '@/features/esl/ui';
import { cn } from '@/lib/utils';

/** Choose a direction: Mandarin for English speakers, or English for Chinese speakers. */
export default function LanguagesHome() {
  useEffect(() => { document.title = 'Chinese and English with Zuva | 中文和英语 | Global AI Academy'; }, []);
  const courses = [
    { id: 'zh-for-en', lang: 'en', title: 'Learn Mandarin Chinese', sub: 'For English speakers', blurb: 'Pinyin, tones and characters from your first “你好”, then real conversations with Zuva.', sample: { big: '你好', small: 'nǐ hǎo · hello' }, color: '#B4472A' },
    { id: 'en-for-zh', lang: 'zh-Hans', title: '学英语', sub: 'English for Chinese speakers · 给说中文的学习者', blurb: '从 Hello 开始，一步一步学会说英语。用中文讲解语法，和 Zuva 用英语聊天。', sample: { big: 'Hello!', small: '你好！' }, color: '#1F5F8B' },
  ] as const;
  return (
    <div className="container space-y-12 py-10">
      <header className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
        <div className="max-w-2xl">
          <p className="text-[15px] font-semibold text-teal-700 dark:text-teal-300">Languages · 语言</p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.02em]">Chinese ⇄ English with Zuva</h1>
          <p className="mt-4 text-lg text-muted-fg">Five-minute lessons, a daily streak, and a speaking partner who never gets tired. For teens, adults and children. <span lang="zh-Hans">每天五分钟，和 Zuva 一起学。</span></p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted-fg">
            <li className="flex items-center gap-2"><Ear className="text-[20px] text-teal-600" /> Listen to every word</li>
            <li className="flex items-center gap-2"><Mic className="text-[20px] text-teal-600" /> Speak and get checked</li>
            <li className="flex items-center gap-2"><MessageCircle className="text-[20px] text-teal-600" /> Role-plays with Zuva</li>
            <li className="flex items-center gap-2"><Flame className="text-[20px] text-orange-600" /> Streaks and review</li>
          </ul>
        </div>
        <Zuva size={150} mood="happy" className="hidden md:block" />
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {courses.map((c) => (
          <Link key={c.id} to={`/languages/${c.id}`} lang={c.lang} className={cn('group flex flex-col overflow-hidden rounded-xl border-2 border-border bg-card transition-[border-color,box-shadow] hover:border-teal/60 hover:shadow-md', focusRing)}>
            <div className="flex h-40 items-center justify-between px-8 text-white" style={{ background: c.color }}>
              <div>
                <p className="font-display text-[44px] font-bold leading-none" lang={c.id === 'zh-for-en' ? 'zh-Hans' : 'en'}>{c.sample.big}</p>
                <p className="mt-2 text-[16px] opacity-90">{c.sample.small}</p>
              </div>
              <span aria-hidden className="text-[64px] leading-none opacity-90">{c.id === 'zh-for-en' ? '🀄' : '🔤'}</span>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-[13px] font-bold uppercase tracking-wide text-muted-fg">{c.sub}</p>
              <h2 className="mt-1 font-display text-2xl font-bold group-hover:text-teal-600">{c.title}</h2>
              <p className="mt-2 flex-1 text-muted-fg">{c.blurb}</p>
              <span className="mt-5 inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-300">{c.id === 'zh-for-en' ? 'Start Mandarin' : '开始学英语'} <ArrowRight /></span>
            </div>
          </Link>
        ))}
      </div>

      <section aria-labelledby="whats-inside" className="grid gap-6 rounded-xl bg-muted/60 p-6 md:grid-cols-4">
        <h2 id="whats-inside" className="sr-only">What's inside</h2>
        <Fact n={UNITS.length} label="units, beginner to elementary (HSK 1–2, CEFR A1–A2)" />
        <Fact n={LESSONS.length} label="short lessons in each direction" />
        <Fact n={VOCAB.length} label="words with pinyin and audio" />
        <Fact n={SENTENCES.length} label="everyday sentences to build, hear and say" />
      </section>
      <p className="text-[14px] text-muted-fg">The first two units are free. Units 3 to 10 are part of Plus. The course content is written with AI and is being reviewed by native-speaker teachers.</p>
    </div>
  );
}

function Fact({ n, label }: { n: number; label: string }) {
  return <p><span className="block font-display text-[36px] font-bold leading-none">{n}</span><span className="mt-1 block text-[15px] text-muted-fg">{label}</span></p>;
}
