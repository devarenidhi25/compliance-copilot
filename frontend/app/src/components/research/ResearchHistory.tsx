import { Link } from 'react-router-dom';
import type { AuditEntry } from '../../lib/api';
import { formatDateTime } from '../../lib/library';

export function ResearchHistory({
  entries,
  loading,
  onPickQuestion,
}: {
  entries: AuditEntry[];
  loading: boolean;
  onPickQuestion: (question: string) => void;
}) {
  return (
    <section className="research-side-panel stack" style={{ gap: 12 }} aria-label="Recent research">
      <h2 style={{ fontSize: 15, margin: 0 }}>Recent research</h2>
      <p className="small-text muted">Questions you or your team asked on indexed regulations.</p>
      {loading && <p className="muted small-text">Loading…</p>}
      {!loading && entries.length === 0 && (
        <p className="muted small-text">No completed research yet. Your audit trail will list past questions here.</p>
      )}
      <ul className="research-history-list">
        {entries.slice(0, 10).map((entry) => (
          <li key={entry.id}>
            <button type="button" className="research-history-q" onClick={() => onPickQuestion(entry.question)} title="Use this question">
              {entry.question}
            </button>
            <div className="research-history-meta">
              <span>{entry.task === 'checklist' ? 'Checklist' : 'Q&A'}</span>
              <span>{formatDateTime(entry.finished_at ?? entry.created_at)}</span>
              <Link className="link" to={`/audit?open=${entry.id}`}>Audit</Link>
            </div>
          </li>
        ))}
      </ul>
      <Link className="link small-text" to="/audit">Full audit history</Link>
    </section>
  );
}