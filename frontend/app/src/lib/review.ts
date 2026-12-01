import type { AIResult, AuditEntry, ResultItem } from './api';

export type ReviewTab = 'pending' | 'approved' | 'open' | 'evidence' | 'closed';

export const REVIEW_TABS: { id: ReviewTab; label: string; hint: string }[] = [
  { id: 'pending', label: 'Pending review', hint: 'Live' },
  { id: 'approved', label: 'Approved findings', hint: 'Planned' },
  { id: 'open', label: 'Open actions', hint: 'Planned' },
  { id: 'evidence', label: 'Evidence submitted', hint: 'Planned' },
  { id: 'closed', label: 'Closed', hint: 'Planned' },
];

const REVIEW_TASKS = new Set<AuditEntry['task']>(['gap_analysis', 'checklist']);

/** Completed outputs that expect human review (no persisted reviewer decision yet). */
export function pendingReviewEntries(entries: AuditEntry[]) {
  return entries
    .filter((e) => e.status === 'completed' && REVIEW_TASKS.has(e.task))
    .sort((a, b) => (b.finished_at ?? b.created_at).localeCompare(a.finished_at ?? a.created_at));
}

export function taskReviewLabel(task: AuditEntry['task']) {
  if (task === 'gap_analysis') return 'Policy impact';
  if (task === 'checklist') return 'Checklist';
  return task;
}

export function entryFindingSummary(entry: AuditEntry) {
  if (entry.task === 'gap_analysis' && entry.result?.gap_summary) {
    const s = entry.result.gap_summary;
    return {
      headline: s.high_risk_items > 0 ? `${s.high_risk_items} high-risk gap${s.high_risk_items === 1 ? '' : 's'}` : 'No high-risk gaps in assessed items',
      meta: `${s.score == null ? 'Score —' : `${s.score}% addressed`} · ${s.assessed_items} assessed · ${s.not_assessed_items} needs review`,
      priority: s.high_risk_items > 0 ? 'high' as const : 'normal' as const,
    };
  }
  const count = entry.accepted ?? entry.result?.items.length ?? 0;
  return {
    headline: `${count} verified action${count === 1 ? '' : 's'}`,
    meta: entry.rejected ? `${entry.rejected} removed at validation` : 'All statements quote-checked',
    priority: 'normal' as const,
  };
}

export function topFindings(result: AIResult | null | undefined, limit = 3): ResultItem[] {
  if (!result?.items.length) return [];
  if (result.gap_summary) {
    const high = result.items.filter((i) => i.risk === 'high');
    if (high.length) return high.slice(0, limit);
  }
  return result.items.slice(0, limit);
}