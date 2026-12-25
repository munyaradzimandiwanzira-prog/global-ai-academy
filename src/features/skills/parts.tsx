import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { ShieldCheck } from '@/components/icons';
import type { MySubmission, SkillCard, SkillDetail } from '@shared/skills';

export const useSkills = (q: { category?: string; search?: string; sort?: string }) => {
  const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  return useQuery({ queryKey: ['skills', p], queryFn: () => api.get<{ items: SkillCard[] }>(`/api/skills${p ? `?${p}` : ''}`) });
};
export const useSkill = (slug: string) => useQuery({ queryKey: ['skill', slug], queryFn: () => api.get<{ skill: SkillDetail }>(`/api/skills/${slug}`), retry: false });
export const useMySkills = (enabled: boolean) => useQuery({ queryKey: ['skills-mine'], queryFn: () => api.get<{ items: MySubmission[] }>('/api/skills/mine'), enabled });

/** The three checks every skill on the exchange has passed. */
export const CHECKS = [
  { n: '01', title: 'Fixed safety rules', body: 'Rules that no wording can argue with, run on every file: downloads that run code, network calls from scripts, secrets, hidden characters, hidden instructions to the AI, and more.' },
  { n: '02', title: 'Zuva reads every file', body: 'Zuva compares what the skill says with what its files actually do. Anything risky, or any attempt to talk the reviewer round, is rejected.' },
  { n: '03', title: 'A person approves it', body: 'Nothing goes live until a Skuru admin has looked at it. Every download carries the fingerprints of the exact files that were checked.' },
];

export function VerifiedBadge({ className, small }: { className?: string; small?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-teal-600 font-semibold text-white', small ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-xs', className)}>
      <ShieldCheck className={small ? 'text-[13px]' : 'text-[15px]'} />
      Verified safe
    </span>
  );
}

export const STATUS_LABEL: Record<string, { label: string; tone: string }> = {
  pending_admin: { label: 'Passed, waiting for approval', tone: 'bg-amber-400 text-night' },
  approved: { label: 'Live', tone: 'bg-teal-600 text-white' },
  rejected: { label: 'Rejected', tone: 'bg-red-600 text-white' },
  declined: { label: 'Declined', tone: 'bg-red-600 text-white' },
  error: { label: 'Review did not finish', tone: 'bg-granite-200 text-night' },
  superseded: { label: 'Older version', tone: 'bg-muted text-fg' },
};
export function StatusChip({ status }: { status: string }) {
  const s = STATUS_LABEL[status] ?? { label: status, tone: 'bg-muted' };
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', s.tone)}>{s.label}</span>;
}

export const shortHash = (h: string) => `${h.slice(0, 8)}…${h.slice(-6)}`;
