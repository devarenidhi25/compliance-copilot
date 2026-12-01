import type { AuditEntry } from './api';

export const SUGGESTED_RESEARCH_QUESTIONS = [
  'When must a material event be disclosed to the stock exchanges?',
  'Who must verify market rumours?',
  'What must happen when a statutory auditor resigns?',
  'What are the continuous disclosure obligations under LODR?',
  'When is board approval required for related-party transactions?',
  'What are the short title and commencement rules under SEBI Mutual Funds Regulations?',
  'What KYC steps are required before opening a customer account?',
];

export function researchAuditEntries(entries: AuditEntry[]) {
  return entries.filter((e) => e.task === 'qa' || e.task === 'checklist');
}