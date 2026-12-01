import { Link } from 'react-router-dom';
import type { AuditEntry } from '../../lib/api';
import { entryFindingSummary, taskReviewLabel, topFindings } from '../../lib/review';
import { formatDateTime } from '../../lib/library';

export function ReviewFindingCard({ entry }: { entry: AuditEntry }) {
  const summary = entryFindingSummary(entry);
  const preview = topFindings(entry.result);

  return (
    <article className={`review-card${summary.priority === 'high' ? ' review-card-priority' : ''}`}>
      <header className="review-card-head">
        <div>
          <span className="label">{taskReviewLabel(entry.task)}</span>
          <h3 style={{ margin: '4px 0 0', fontSize: 17 }}>{entry.question}</h3>
        </div>
        <span className={`badge ${summary.priority === 'high' ? 'bad' : 'dashed'}`}>{summary.headline}</span>
      </header>
      <p className="small-text muted">{summary.meta}</p>
      <p className="label" style={{ marginTop: 8 }}>
        {entry.user_name ?? 'Unknown user'}
        {entry.role_label ? ` · ${entry.role_label}` : ''}
        {' · '}
        {formatDateTime(entry.finished_at ?? entry.created_at)}
        {' · '}
        Review status: <strong>pending human review</strong>
      </p>
      {preview.length > 0 && (
        <ul className="review-preview-list">
          {preview.map((item, i) => (
            <li key={i}>
              {item.status_label && <span className="badge dashed">{item.status_label}</span>}
              <span>{item.statement}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="small-text muted" style={{ marginTop: 8 }}>
        Regulatory obligation linkage and reviewer assignment require backend support not yet available.
      </p>
      <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <Link className="button small primary" to={`/audit?open=${entry.id}`}>Review evidence</Link>
        <Link className="button small" to={`/assessments/${entry.id}`}>Assessment workspace</Link>
      </div>
    </article>
  );
}