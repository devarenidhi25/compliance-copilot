import type { AuditEntry, Task } from './api';

export const AUDIT_TASK_LABELS: Record<Task, string> = {
  qa: 'Regulatory research',
  checklist: 'Action checklist',
  comparison: 'Version comparison',
  gap_analysis: 'Policy impact',
};

export type AuditTaskFilter = 'all' | Task;

export function filterAuditEntries(entries: AuditEntry[], task: AuditTaskFilter, query: string) {
  const q = query.trim().toLowerCase();
  return entries.filter((e) => {
    if (task !== 'all' && e.task !== task) return false;
    if (!q) return true;
    return (
      e.question.toLowerCase().includes(q)
      || (e.user_name ?? '').toLowerCase().includes(q)
      || e.id.toLowerCase().includes(q)
      || (AUDIT_TASK_LABELS[e.task] ?? e.task).toLowerCase().includes(q)
    );
  });
}

export function auditOutcomeLabel(entry: AuditEntry) {
  if (entry.status === 'failed') return 'Failed';
  if (entry.status === 'queued') return 'In progress';
  if (entry.accepted != null) {
    const parts = [`${entry.accepted} verified`];
    if (entry.rejected) parts.push(`${entry.rejected} removed`);
    return parts.join(' · ');
  }
  return 'Completed';
}

export const ASSESSMENT_TASKS = new Set<Task>(['gap_analysis', 'comparison', 'checklist', 'qa']);