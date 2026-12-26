import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { LessonCard, PublicBrief } from '@shared/secwatch';

export interface BriefListItem { day: string; status: string; headline: string; summary: string; stories: number; severity: string; publishedAt: string | null }
export const useBriefs = () => useQuery({ queryKey: ['sec', 'briefs'], queryFn: () => api.get<{ items: BriefListItem[] }>('/api/security/briefs'), staleTime: 5 * 60_000 });
export const useBrief = (day: string) => useQuery({ queryKey: ['sec', 'brief', day], queryFn: () => api.get<{ brief: PublicBrief }>(`/api/security/briefs/${day}`), retry: false });
export const useCourse = () => useQuery({ queryKey: ['sec', 'course'], queryFn: () => api.get<{ lessons: LessonCard[] }>('/api/security/course'), staleTime: 5 * 60_000 });

const SEV: Record<string, string> = {
  critical: 'bg-red-600 text-white', exploited: 'bg-red-600 text-white', high: 'bg-orange-500 text-white', medium: 'bg-amber-400 text-night', low: 'bg-teal-600 text-white',
};
export function Severity({ level, className }: { level: string; className?: string }) {
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider', SEV[level] ?? SEV.medium, className)}>{level}</span>;
}

export const prettyDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** The same honest note on every Security Watch page. */
export function AiNote({ className }: { className?: string }) {
  return (
    <p className={cn('text-sm text-muted-fg', className)}>
      Security Watch is written each morning by Zuva, Skuru's AI tutor, from public security reports, and every story links to its sources.
      AI can make mistakes: check the original reports and your vendors' advisories before acting on anything critical.
    </p>
  );
}
