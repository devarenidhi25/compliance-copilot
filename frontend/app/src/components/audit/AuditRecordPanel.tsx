import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLibrary } from '../../context';
import { useLoad } from '../../hooks';
import { api, type AuditEntry } from '../../lib/api';
import { getDemoAuditEntry, isDemoAuditId } from '../../lib/demo';
import { AUDIT_TASK_LABELS, auditOutcomeLabel } from '../../lib/audit';
import { formatDateTime, title, versionName } from '../../lib/library';
import { useSignedIn } from '../../session';
import { AnswerView } from '../Results';
import { duration, ErrorNote } from '../ui';
import { GapResult } from '../../pages/Gaps';

export function AuditRecordPanel({
  id,
  organization,
  onClose,
}: {
  id: string;
  organization: string;
  onClose: () => void;
}) {
  const { byId } = useLibrary();
  const session = useSignedIn();
  const org = organization || session.organization;
  const { data, error, loading } = useLoad(async () => {
    if (isDemoAuditId(id)) {
      const row = getDemoAuditEntry(id);
      if (!row) throw new Error('Sample audit record not found');
      return row;
    }
    return api.auditEntry(id);
  }, [id]);
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    // Must not return scrollIntoView's value — some engines yield a Promise, and React
    // treats the effect return as cleanup ("destroy is not a function").
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [id]);

  return (
    <section ref={top} className="audit-record stack" style={{ gap: 20, scrollMarginTop: 16 }} aria-label={`Audit record ${id}`}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <h2 style={{ fontSize: 18, margin: 0 }}>Record detail</h2>
        <button type="button" className="link" onClick={onClose}>Close</button>
      </div>
      {loading && <p className="muted">Loading record…</p>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {!loading && !error && !data && <ErrorNote>Audit record not found.</ErrorNote>}
      {data && (
        <>
          <IdentityNotice organization={org} />
          <AuditMeta
            entry={data}
            organization={org}
            documentLabels={data.document_ids.map((docId) => {
              const doc = byId.get(docId);
              return doc ? `${title(doc)} · ${versionName(doc)}` : docId;
            })}
          />
          <div className="stack" style={{ gap: 6 }}>
            <span className="label">{AUDIT_TASK_LABELS[data.task]}</span>
            <h3 style={{ fontSize: 22, margin: 0 }}>“{data.question}”</h3>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <Link className="button small" to={`/assessments/${data.id}`}>Assessment workspace</Link>
            {(data.task === 'gap_analysis' || data.task === 'checklist') && (
              <Link className="button small" to="/review">Review queue</Link>
            )}
            {isDemoAuditId(data.id) && <span className="badge dashed">Sample</span>}
          </div>
          {data.error && <ErrorNote>{data.error}</ErrorNote>}
          {data.result && (
            data.task === 'gap_analysis' && data.result.gap_summary ? (
              <GapResult result={data.result} />
            ) : (
              <AnswerView
                result={data.result}
                showLegend={data.task === 'qa'}
                label={
                  data.task === 'checklist' ? 'Action checklist'
                    : data.task === 'comparison' ? 'Change explanation'
                      : 'Research answer'
                }
              />
            )
          )}
        </>
      )}
    </section>
  );
}

function IdentityNotice({ organization }: { organization: string }) {
  return (
    <p className="notice info small-text" style={{ margin: 0 }}>
      <strong>Actor labels are for audit context only.</strong> Names and roles come from your sign-in profile headers, not verified identity. Organisation: {organization}.
    </p>
  );
}

function AuditMeta({
  entry,
  organization,
  documentLabels,
}: {
  entry: AuditEntry;
  organization: string;
  documentLabels: string[];
}) {
  return (
    <dl className="meta-grid audit-meta">
      <Meta label="Reference" value={<code className="small-text">{entry.id}</code>} />
      <Meta label="Actor" value={entry.user_name ?? 'Not recorded'} />
      <Meta label="Role" value={entry.role_label ?? entry.user_role ?? '—'} />
      <Meta label="Organisation" value={organization} />
      <Meta label="Status" value={entry.status} />
      <Meta label="Started" value={formatDateTime(entry.created_at)} />
      <Meta label="Finished" value={entry.finished_at ? formatDateTime(entry.finished_at) : '—'} />
      <Meta label="Model" value={entry.model ?? '—'} />
      <Meta label="Run time" value={entry.generation_seconds != null ? duration(entry.generation_seconds) : '—'} />
      <Meta label="Validation" value={auditOutcomeLabel(entry)} />
      <Meta
        label="Documents"
        value={documentLabels.length ? (
          <ul className="audit-doc-list">{documentLabels.map((d) => <li key={d}>{d}</li>)}</ul>
        ) : '—'}
      />
    </dl>
  );
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="meta-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}