import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLibrary } from '../context';
import { useLoad } from '../hooks';
import { api, type AuditEntry, type Comparison } from '../lib/api';
import { demoComparison, getDemoAuditEntry, isDemoAuditId, isDemoId, realDocIds } from '../lib/demo';
import { formatDateTime, title, versionName } from '../lib/library';
import { AnswerView } from '../components/Results';
import { EvidenceList } from '../components/assessment/EvidenceList';
import { duration, Empty, ErrorNote, PageHead } from '../components/ui';
import { ChangeBlock } from './Changes';
import { GapResult } from './Gaps';

type TabId = 'overview' | 'changes' | 'obligations' | 'mapping' | 'findings' | 'actions' | 'evidence';

const TABS: { id: TabId; label: string; hint?: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'changes', label: 'Regulatory changes' },
  { id: 'obligations', label: 'Obligations', hint: 'Planned' },
  { id: 'mapping', label: 'Policy mapping' },
  { id: 'findings', label: 'Findings' },
  { id: 'actions', label: 'Recommended actions' },
  { id: 'evidence', label: 'Evidence' },
];

const TASK_TITLE: Record<string, string> = {
  gap_analysis: 'Policy impact assessment',
  comparison: 'Regulatory change assessment',
  checklist: 'Action checklist assessment',
  qa: 'Regulatory research record',
};

async function loadEntry(id: string) {
  if (isDemoAuditId(id)) {
    const row = getDemoAuditEntry(id);
    if (!row) throw new Error('Assessment not found');
    return row;
  }
  return api.auditEntry(id);
}

function docLine(entry: AuditEntry, byId: ReturnType<typeof useLibrary>['byId']) {
  return entry.document_ids.map((id) => {
    const doc = byId.get(id);
    return doc ? `${title(doc)} (${versionName(doc)})` : id;
  });
}

export function AssessmentDetail() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as TabId) || 'overview';
  const { byId } = useLibrary();
  const { data: entry, error, loading } = useLoad(() => loadEntry(id!), [id]);

  const pairIds = useMemo(() => {
    if (!entry || entry.document_ids.length < 2) return null;
    const live = realDocIds(entry.document_ids);
    if (live.length >= 2) return [live[0], live[1]] as [string, string];
    if (isDemoId(entry.document_ids[0]) && isDemoId(entry.document_ids[1])) return [entry.document_ids[0], entry.document_ids[1]] as [string, string];
    return null;
  }, [entry]);

  const showChanges = entry?.task === 'comparison' && Boolean(pairIds);

  const comparison = useLoad(async () => {
    if (!pairIds || !showChanges) return null;
    const preview = demoComparison(pairIds[0], pairIds[1]);
    if (preview) return preview;
    return api.compare(pairIds[0], pairIds[1]);
  }, [pairIds?.join(','), showChanges]);

  const setTab = (next: TabId) => setParams({ tab: next });

  if (!id) return <ErrorNote>Missing assessment reference.</ErrorNote>;

  const showMapping = entry?.task === 'gap_analysis';

  return (
    <>
      <PageHead
        title={entry ? TASK_TITLE[entry.task] ?? 'Impact assessment' : 'Impact assessment'}
        intro={entry?.question}
        actions={
          <div className="row">
            <Link className="button" to="/assessments">Back to list</Link>
            <Link className="button" to={`/audit?open=${id}`}>Audit record</Link>
          </div>
        }
      />

      {loading && <p className="muted">Loading assessment workspace…</p>}
      {error && <ErrorNote>{error}</ErrorNote>}

      {entry && (
        <>
          <div className="assessment-meta row">
            <StatusBadge entry={entry} />
            <span className="label">
              {entry.user_name ?? 'User'}{entry.role_label ? ` · ${entry.role_label}` : ''} · {formatDateTime(entry.created_at)}
              {entry.generation_seconds != null && ` · ${duration(entry.generation_seconds)}`}
            </span>
          </div>

          <nav className="assessment-tabs" aria-label="Assessment sections">
            {TABS.filter((t) => {
              if (t.id === 'mapping') return showMapping;
              if (t.id === 'changes') return showChanges;
              return true;
            }).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`assessment-tab${tab === t.id ? ' active' : ''}`}
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                {t.hint && <span className="assessment-tab-hint">{t.hint}</span>}
              </button>
            ))}
          </nav>

          <div className="assessment-panel">
            {tab === 'overview' && (
              <div className="stack" style={{ gap: 16 }}>
                <p className="muted">Human review is required before treating any output as a compliance decision.</p>
                <div className="grid-2">
                  <div>
                    <span className="label">Documents in scope</span>
                    <ul className="overview-list" style={{ marginTop: 8 }}>
                      {docLine(entry, byId).map((line) => (
                        <li key={line}><span>{line}</span></li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <span className="label">Processing</span>
                    <p style={{ marginTop: 8 }}>Status: <strong>{entry.status}</strong></p>
                    {entry.model && <p className="small-text muted">Model: {entry.model}</p>}
                    {entry.accepted != null && (
                      <p className="small-text muted">
                        {entry.accepted} statement(s) passed citation checks{entry.rejected ? `; ${entry.rejected} removed` : ''}.
                      </p>
                    )}
                  </div>
                </div>
                {entry.error && <ErrorNote>{entry.error}</ErrorNote>}
                {!entry.result && entry.status === 'completed' && <p className="muted">No stored result payload.</p>}
              </div>
            )}

            {tab === 'changes' && (
              <div className="stack" style={{ gap: 20 }}>
                <p className="small-text muted">Deterministic text diff between versions (not invented by the model).</p>
                {comparison.loading && <p className="muted">Loading version comparison…</p>}
                {comparison.error && <ErrorNote>{comparison.error}</ErrorNote>}
                {comparison.data && (
                  <>
                    <p className="label">{versionName(comparison.data.older)} → {versionName(comparison.data.newer)}</p>
                    {comparison.data.changes.length === 0 && <p className="muted">No textual differences recorded.</p>}
                    {comparison.data.changes.map((change, i) => (
                      <ChangeBlock key={i} change={change} result={comparison.data as Comparison} />
                    ))}
                  </>
                )}
                {entry.result && (
                  <section className="stack" style={{ gap: 12 }}>
                    <h2 style={{ fontSize: 18 }}>What changed and what it means</h2>
                    <AnswerView result={entry.result} label="Interpretation" rowsHeading="Where each version says so" />
                  </section>
                )}
              </div>
            )}

            {tab === 'obligations' && (
              <Empty title="Structured obligations not available yet">
                Regulatory obligation extraction and approval workflow are planned. Findings today come from retrieved passages during gap analysis and research.
              </Empty>
            )}

            {tab === 'mapping' && entry.result && entry.task === 'gap_analysis' && <GapResult result={entry.result} />}

            {tab === 'findings' && entry.result && (
              entry.task === 'gap_analysis' && entry.result.gap_summary ? (
                <GapResult result={entry.result} />
              ) : (
                <AnswerView
                  result={entry.result}
                  label={entry.task === 'checklist' ? 'Findings and actions' : entry.task === 'comparison' ? 'Findings' : 'Answer findings'}
                />
              )
            )}

            {tab === 'actions' && (
              <div className="stack" style={{ gap: 12 }}>
                {entry.result?.task === 'checklist' && entry.result ? (
                  <AnswerView result={entry.result} label="Recommended actions" rowsHeading="Actions, with the words that require them" />
                ) : entry.result?.gap_summary ? (
                  <p className="muted">High-priority gaps appear under Findings. Action assignment and closure are not implemented in the backend yet.</p>
                ) : (
                  <Empty title="No action list">Run a checklist or gap analysis to generate recommended next steps.</Empty>
                )}
              </div>
            )}

            {tab === 'evidence' && (
              <div className="stack" style={{ gap: 12 }}>
                {entry.result ? <EvidenceList result={entry.result} /> : <Empty title="No evidence">This record has no verified citations yet.</Empty>}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

function StatusBadge({ entry }: { entry: AuditEntry }) {
  if (entry.status === 'completed') return <span className="badge ok">Completed</span>;
  if (entry.status === 'failed') return <span className="badge bad">Failed</span>;
  return <span className="badge warn">In progress</span>;
}