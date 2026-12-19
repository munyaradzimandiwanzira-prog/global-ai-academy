import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { LangCourseId } from '@shared/lang/zh-en';
import type { LangMode } from '@shared/lang/engine';
import { api, ApiError } from '@/lib/api';

export interface LangSettings { mode: LangMode; dailyGoal: number; pinyin: boolean }
export interface LangMe {
  settings: LangSettings;
  /** False until the learner has chosen grown-up or child mode. */
  configured: boolean;
  done: { lessonId: string; best: number; times: number; at: string }[];
  totalXp: number;
  todayXp: number;
  streak: number;
  week: { day: string; xp: number }[];
  reviewDue: number;
  pro: boolean;
}
export interface CompleteResult { xp: number; score: number; correct: number; total: number; totalXp: number; todayXp: number; streak: number; goal: number; goalMet: boolean }

/** The learner's local date, so streaks follow their own midnight. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function useLangMe(course: LangCourseId) {
  return useQuery({ queryKey: ['lang-me', course], queryFn: () => api.get<LangMe>(`/api/lang/me?course=${course}&day=${localDay()}`) });
}

export function useLangActions(course: LangCourseId) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['lang-me'] });
  return {
    saveSettings: async (s: LangSettings) => { await api.put('/api/lang/settings', s); await refresh(); },
    complete: async (input: { kind: 'lesson' | 'practice'; lessonId?: string; results: { item: string; correct: boolean }[] }) => {
      const r = await api.post<CompleteResult>('/api/lang/complete', { course, day: localDay(), ...input });
      await refresh();
      return r;
    },
    review: () => api.get<{ items: string[]; due: number }>(`/api/lang/review?course=${course}`),
  };
}

export interface HeardResult { heard: string; ok: boolean; score: number }

/** Send a recording to be checked against the sentence the learner was asked to say. */
export async function hearLang(blob: Blob, target: string, lang: 'zh' | 'en', mode: LangMode): Promise<HeardResult> {
  const fd = new FormData();
  fd.append('audio', blob, blob.type.includes('mp4') ? 'speech.m4a' : 'speech.webm');
  fd.append('target', target);
  fd.append('lang', lang);
  fd.append('mode', mode);
  const res = await fetch('/api/lang/hear', { method: 'POST', credentials: 'same-origin', body: fd });
  const data = (await res.json().catch(() => null)) as (HeardResult & { error?: { code: string; message: string } }) | null;
  if (!res.ok || !data) throw new ApiError(res.status, data?.error?.code ?? 'error', data?.error?.message ?? 'Zuva could not hear that. Try again.');
  return data;
}
