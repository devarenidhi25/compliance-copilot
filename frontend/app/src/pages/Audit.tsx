import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuditRecordPanel } from '../components/audit/AuditRecordPanel';
import { useLoad } from '../hooks';
import { DemoNotice } from '../components/DemoNotice';
import { api, type AuditEntry } from '../lib/api';
import { isDemoAuditId, mergeAuditEntries } from '../lib/demo';
import { AUDIT_TASK_LABELS, auditOutcomeLabel, filterAuditEntries, type AuditTaskFilter } from '../lib/audit';
import { formatDateTime } from '../lib/library';
import { useSignedIn } from '../session';
import { duration, Empty, ErrorNote, PageHead } from '../components/ui';

function StatusBadge({ entry }: { entry: AuditEntry }) {
  if (entry.status === 'completed') {
    return <span className="badge ok">{auditOutcomeLabel(entry)}</span>;
  }
  if (entry.status === 'failed') return <span className="badge bad">Failed</span>;
  return <span className="badge warn">In progress</span>;
}

export function Audit() {
  const session = useSignedIn();
  const [params, setParams] = useSearchParams();
  const open = params.get('open');
  const [task, setTask] = useState<AuditTaskFilter>('all');
  const [query, setQuery] = useState('');
  const { data, error, loading, reload } = useLoad(() => api.audit(100).then((r) => ({ entries: mergeAuditEntries(r.entries) })));

  const entries = useMemo(() => (data ? filterAuditEntries(data.entries, task, query) : []), [data, task, query]);
  const setOpen = (id: string | null) => setParams(id ? { open: id } : {});

  return (
    <>
      <PageHead
        title="Audit history"
        intro={`Immutable log of AI requests for ${session.organization}. Each row records who initiated the run (display name only), which documents were searched, model timing, and quote validation counts.`}
        actions={<button type="button" className="button small" onClick={() => void reload()}>Refresh</button>}
      />
      <DemoNotice />

      {open && (
        <AuditRecordPanel
          id={open}
          organization={session.organization}
          onClose={() => setOpen(null)}
        />
      )}

      <section className="stack" style={{ gap: 16, marginTop: open ? 24 : 0 }}>
        <div className="row audit-toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="segmented" role="group" aria-label="Filter by task">
            <button type="button" aria-pressed={task === 'all'} onClick={() => setTask('all')}>All</button>
            {(Object.keys(AUDIT_TASK_LABELS) as (keyof typeof AUDIT_TASK_LABELS)[]).map((key) => (
              <button key={key} type="button" aria-pressed={task === key} onClick={() => setTask(key)}>
                {AUDIT_TASK_LABELS[key].replace('Regulatory research', 'Research').replace('Policy impact', 'Impact')}
              </button>
            ))}
          </div>
          <input
            className="input grow"
            style={{ maxWidth: 360 }}
            type="search"
            placeholder="Search question, actor, reference"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search audit history"
          />
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}
        {loading && !data && <p className="muted">Loading audit history…</p>}
        {data && data.entries.length === 0 && (
          <Empty title="No AI requests yet">Research, checklists, comparisons, and policy impact runs will appear here.</Empty>
        )}
        {data && data.entries.length > 0 && entries.length === 0 && (
          <Empty title="No matches">Try clearing filters or search text.</Empty>
        )}
        {entries.length > 0 && (
          <div className="table-wrap">
            <table className="table audit-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Task</th>
                  <th>Question</th>
                  <th>Actor</th>
                  <th>Docs</th>
                  <th>Model</th>
                  <th>Duration</th>
                  <th>Outcome</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className={`clickable${open === entry.id ? ' selected' : ''}`}
                    onClick={() => setOpen(entry.id)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setOpen(entry.id)}
                  >
                    <td className="label" style={{ whiteSpace: 'nowrap' }}>{formatDateTime(entry.finished_at ?? entry.created_at)}</td>
                    <td className="label">{AUDIT_TASK_LABELS[entry.task]}{isDemoAuditId(entry.id) && <div className="badge dashed">Sample</div>}</td>
                    <td>{entry.question}</td>
                    <td>
                      {entry.user_name ?? '—'}
                      <div className="label">{entry.role_label ?? ''}</div>
                    </td>
                    <td className="label">{entry.document_ids.length}</td>
                    <td className="label">{entry.model?.split(':')[0] ?? '—'}</td>
                    <td className="label">{entry.generation_seconds != null ? duration(entry.generation_seconds) : '—'}</td>
                    <td><StatusBadge entry={entry} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Link className="link" to={`/assessments/${entry.id}`}>Workspace</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}