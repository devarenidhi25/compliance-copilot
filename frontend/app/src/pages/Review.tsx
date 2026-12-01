import { Link } from 'react-router-dom';
import { useLoad } from '../hooks';
import { api, type AuditEntry } from '../lib/api';
import { mergeAuditEntries } from '../lib/demo';
import { formatDateTime } from '../lib/library';
import { DemoNotice } from '../components/DemoNotice';
import { Empty, PageHead } from '../components/ui';

function findings(entries: AuditEntry[]) {
  return entries.filter((e) => e.status === 'completed' && (e.task === 'gap_analysis' || e.task === 'checklist'));
}

export function Review() {
  const { data, loading } = useLoad(() => api.audit(80).then((r) => ({ entries: mergeAuditEntries(r.entries) })));
  const rows = data ? findings(data.entries) : [];

  return (
    <>
      <PageHead
        title="Review and actions"
        intro="Human review of evidence-backed findings and recommended next steps. Assignment, approval, and action closure workflows are not yet implemented in the backend."
      />
      <DemoNotice />
      <p className="notice warn" style={{ marginBottom: 16 }}>
        Findings shown here are completed AI outputs pending human review. There is no persisted approve/reject or action lifecycle yet—open a record in Audit history for full evidence.
      </p>
      {loading && <p className="muted">Loading…</p>}
      {!loading && rows.length === 0 && (
        <Empty title="Nothing pending review">Run a gap analysis or checklist from Impact assessments.</Empty>
      )}
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>When</th><th>Type</th><th>Scope</th><th>Outcome</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <td className="label">{formatDateTime(entry.created_at)}</td>
                  <td>{entry.task === 'gap_analysis' ? 'Policy impact' : 'Checklist'}</td>
                  <td>{entry.question}</td>
                  <td>
                    {entry.accepted != null ? `${entry.accepted} verified` : '—'}
                    {entry.rejected ? ` · ${entry.rejected} removed` : ''}
                  </td>
                  <td><Link className="link" to={`/audit?open=${entry.id}`}>Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}