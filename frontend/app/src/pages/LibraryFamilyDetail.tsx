import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { FamilyVersionTable } from '../components/library/FamilyVersionTable';
import { IndexBanner } from '../components/library/IndexBanner';
import { MetadataGrid } from '../components/library/MetadataGrid';
import { UploadDrawer } from '../components/library/UploadDrawer';
import { DemoNotice } from '../components/DemoNotice';
import { Empty, ErrorNote, PageHead } from '../components/ui';
import { useLibrary } from '../context';
import { useLoad } from '../hooks';
import { api, type AuditEntry } from '../lib/api';
import { isDemoId, mergeAuditEntries } from '../lib/demo';
import { formatDateTime, libraryFamilyPath, title } from '../lib/library';

function auditsForFamily(entries: AuditEntry[], familyDocIds: Set<string>) {
  return entries.filter((e) => e.document_ids.some((id) => familyDocIds.has(id)));
}

export function LibraryFamilyDetail({ kind }: { kind: 'regulatory' | 'internal' }) {
  const { familyId } = useParams();
  const { families, loading, error, reload } = useLibrary();
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  const family = families.find((f) => f.id === familyId);
  const audit = useLoad(() => api.audit(80).then((r) => mergeAuditEntries(r.entries)));

  const docIds = useMemo(() => new Set(family?.versions.map((v) => v.id) ?? []), [family]);
  const related = useMemo(() => (audit.data ? auditsForFamily(audit.data, docIds) : []), [audit.data, docIds]);

  if (!loading && familyId && !family) {
    return <Navigate to={kind === 'internal' ? '/library/policies' : '/library/regulatory'} replace />;
  }

  if (family && family.kind !== kind) {
    return <Navigate to={libraryFamilyPath(family)} replace />;
  }

  const latest = family?.latest;
  const listPath = kind === 'internal' ? '/library/policies' : '/library/regulatory';
  const pageTitle = kind === 'internal' ? 'Policy detail' : 'Regulatory document';

  return (
    <>
      <PageHead
        title={latest ? title(latest) : pageTitle}
        intro={
          kind === 'internal'
            ? 'Internal compliance evidence used in policy impact checks. Owner and review workflow are planned.'
            : 'Official regulatory source with version history, ingestion status, and linked assessments.'
        }
        actions={
          family && (
            <div className="row" style={{ gap: 8 }}>
              {family.kind === 'regulatory' && family.versions.length > 1 && (
                <Link className="button small" to={`/assessments/workflow/changes?family=${family.id}`}>Compare versions</Link>
              )}
              <button className="button primary small" type="button" onClick={() => setUploading(true)}>Upload version</button>
            </div>
          )
        }
      />
      <p className="small-text" style={{ marginTop: -8, marginBottom: 16 }}>
        <Link className="link" to={listPath}>← Back to library</Link>
      </p>
      <DemoNotice />
      <IndexBanner />
      {message && <div className="notice info" style={{ marginBottom: 16 }}>{message}</div>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {loading && !family && <p className="muted">Loading…</p>}
      {family && latest && (
        <div className="library-detail stack" style={{ gap: 28 }}>
          {family.versions.some((v) => isDemoId(v.id)) && <span className="badge dashed">Includes sample data</span>}

          <section className="overview-panel stack" style={{ gap: 16 }}>
            <h2 style={{ fontSize: 18, margin: 0 }}>Overview</h2>
            <MetadataGrid doc={latest} kind={family.kind} />
          </section>

          <section className="stack" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 18, margin: 0 }}>Version history</h2>
            <FamilyVersionTable family={family} />
          </section>

          <section className="stack" style={{ gap: 12 }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <h2 style={{ fontSize: 18, margin: 0 }}>Associated assessments</h2>
              <Link className="link" to="/assessments">All assessments</Link>
            </div>
            {audit.loading && <p className="muted small-text">Loading activity…</p>}
            {!audit.loading && related.length === 0 && (
              <Empty title="No linked analyses yet">
                Run a version comparison, policy impact check, or research question that includes this document.
              </Empty>
            )}
            {related.length > 0 && (
              <ul className="overview-list">
                {related.slice(0, 8).map((entry) => (
                  <li key={entry.id}>
                    <div className="overview-list-main">
                      <strong>
                        {entry.task === 'gap_analysis' ? 'Policy impact' : entry.task === 'comparison' ? 'Version comparison' : entry.task === 'checklist' ? 'Checklist' : 'Research'}
                      </strong>
                      <span className="label">{entry.question}</span>
                    </div>
                    <div className="overview-list-meta">
                      <span className="badge dashed">{entry.status}</span>
                      <Link className="link" to={`/assessments/${entry.id}`}>Workspace</Link>
                      <Link className="link" to={`/audit?open=${entry.id}`}>Audit</Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="stack" style={{ gap: 8 }}>
            <h2 style={{ fontSize: 18, margin: 0 }}>Activity</h2>
            <p className="small-text muted">
              Latest upload {formatDateTime(lastUploadDisplay(family))}. Obligation extraction and URL import are not enabled in this build.
            </p>
          </section>
        </div>
      )}
      {uploading && family && (
        <UploadDrawer
          defaultKind={family.kind}
          defaultFamilyId={family.id}
          onClose={async (uploaded) => {
            setUploading(false);
            if (uploaded) {
              await reload();
              setMessage(`Uploaded “${uploaded.metadata.title.value}”. Index before using it in live research or assessments.`);
            }
          }}
        />
      )}
    </>
  );
}

function lastUploadDisplay(family: { versions: { uploaded_at: string }[] }) {
  return family.versions.reduce((max, v) => (v.uploaded_at > max ? v.uploaded_at : max), '');
}