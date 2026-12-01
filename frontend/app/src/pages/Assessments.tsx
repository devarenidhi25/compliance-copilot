import { Link } from 'react-router-dom';
import { useLibrary } from '../context';
import { useLoad } from '../hooks';
import { api, type AuditEntry } from '../lib/api';
import { mergeAuditEntries } from '../lib/demo';
import { formatDateTime } from '../lib/library';
import { DemoNotice } from '../components/DemoNotice';
import { Empty, PageHead } from '../components/ui';

const STAGE_LABEL: Record<string, string> = {
  qa: 'Research Q&A',
  gap_analysis: 'Policy impact',
  comparison: 'Version change',
  checklist: 'Action checklist',
};

function assessmentRows(entries: AuditEntry[]) {
  return entries.filter((e) => ['gap_analysis', 'comparison', 'checklist', 'qa'].includes(e.task));
}

export function Assessments() {
  const { families } = useLibrary();
  const { data, loading } = useLoad(() => api.audit(50).then((r) => ({ entries: mergeAuditEntries(r.entries) })));
  const rows = data ? assessmentRows(data.entries) : [];
  const comparable = families.filter((f) => f.kind === 'regulatory' && f.versions.length > 1);
  const hasPolicy = families.some((f) => f.kind === 'internal');

  return (
    <>
      <PageHead
        title="Impact assessments"
        intro="Run and revisit regulatory change analysis, policy impact checks, and evidence-backed recommendations in one workflow."
        actions={
          <Link className="button primary" to="/assessments/new">New impact assessment</Link>
        }
      />
      <DemoNotice />
      <p className="notice info" style={{ marginBottom: 16 }}>
        Full assessment workspaces (obligations, mapping, review lifecycle) are rolling out incrementally. Today you can start from{' '}
        <Link to="/research">regulatory research</Link>,{' '}
        <Link to={comparable.length ? `/assessments/workflow/changes${comparable[0] ? `?family=${comparable[0].id}` : ''}` : '/assessments/workflow/changes'}>version comparison</Link>, or{' '}
        <Link to="/assessments/workflow/gaps">policy gap analysis</Link> using the existing analysis engines.
      </p>
      {loading && <p className="muted">Loading assessments…</p>}
      {!loading && rows.length === 0 && (
        <Empty title="No assessments yet">
          Create an impact assessment or run a gap check between a regulation and an internal policy.
          {!hasPolicy && ' Upload an internal policy in the Internal policy library first.'}
        </Empty>
      )}
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Stage</th>
                <th>Question / scope</th>
                <th>Status</th>
                <th>Reference</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <td className="label">{formatDateTime(entry.created_at)}</td>
                  <td>{STAGE_LABEL[entry.task] ?? entry.task}</td>
                  <td>{entry.question}</td>
                  <td>{entry.status === 'completed' ? 'Completed' : entry.status === 'failed' ? 'Failed' : 'In progress'}</td>
                  <td>
                    <Link className="link" to={`/assessments/${entry.id}`}>Workspace</Link>
                    {' · '}
                    <Link className="link quiet" to={`/audit?open=${entry.id}`}>Audit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}