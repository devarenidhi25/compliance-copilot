import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLibrary } from '../context';
import type { LibraryDocument } from '../lib/api';
import { FamilyVersionTable } from '../components/library/FamilyVersionTable';
import { IndexBanner } from '../components/library/IndexBanner';
import { UploadDrawer } from '../components/library/UploadDrawer';
import { formatDate, lastUpload, libraryFamilyPath, sortFamilies, versionName, type Family, type FamilySort } from '../lib/library';
import { DemoNotice } from '../components/DemoNotice';
import { isDemoId } from '../lib/demo';
import { Empty, ErrorNote, IndexBadge, PageHead, VisibilityBadge } from '../components/ui';

type Scope = 'all' | 'regulatory' | 'internal';

function FamilyRow({ family, expanded, onToggle }: { family: Family; expanded: boolean; onToggle: () => void }) {
  const latest = family.latest;
  const detail = libraryFamilyPath(family);
  return (
    <div className="family">
      <div className="family-head-row">
        <button className="family-head" onClick={onToggle} aria-expanded={expanded}>
          <div>
            <h3>
              <Link className="family-title-link" to={detail} onClick={(e) => e.stopPropagation()}>
                {latest.metadata.title.value}
              </Link>
            </h3>
            <div className="meta">
              <span>{family.kind === 'internal' ? 'Internal policy' : family.regulator}</span>
              <span>{family.versions.length} version{family.versions.length > 1 ? 's' : ''}</span>
              <span>latest: {versionName(latest)}</span>
              <span>updated {formatDate(lastUpload(family).slice(0, 10))}</span>
              <VisibilityBadge doc={latest} />
              {family.versions.some((v) => isDemoId(v.id)) && <span className="badge dashed">Sample</span>}
              {family.versions.some((v) => !v.indexed) && <span className="badge warn"><span className="dot" />Not all indexed</span>}
            </div>
          </div>
          <span className="muted small-text">{expanded ? 'Hide versions' : 'Show versions'}</span>
        </button>
        <Link className="button small family-open" to={detail}>Open</Link>
      </div>
      {expanded && (
        <div className="family-versions">
          <FamilyVersionTable family={family} />
          {family.versions.length > 1 && family.kind === 'regulatory' && (
            <div style={{ marginTop: 10 }}>
              <Link className="button small" to={`/assessments/workflow/changes?family=${family.id}`}>Compare versions</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PolicyCard({ family }: { family: Family }) {
  const latest = family.latest;
  const detail = libraryFamilyPath(family);
  const type = latest.metadata.document_type?.value;
  return (
    <article className="policy-card">
      <div className="policy-card-head">
        <h3><Link to={detail}>{latest.metadata.title.value}</Link></h3>
        <IndexBadge doc={latest} />
      </div>
      <dl className="policy-card-meta">
        <div><dt>Policy type</dt><dd>{type || <span className="muted">Not recorded</span>}</dd></div>
        <div><dt>Version</dt><dd>{versionName(latest)}</dd></div>
        <div><dt>Last updated</dt><dd>{formatDate(lastUpload(family).slice(0, 10))}</dd></div>
        <div><dt>Department</dt><dd className="muted">Not recorded</dd></div>
        <div><dt>Owner</dt><dd className="muted">Not recorded</dd></div>
        <div><dt>Review</dt><dd className="muted">Not tracked yet</dd></div>
      </dl>
      <div className="row" style={{ gap: 8, marginTop: 12 }}>
        <Link className="button small" to={detail}>View policy</Link>
        {family.versions.length > 1 && <span className="small-text muted">{family.versions.length} versions</span>}
      </div>
    </article>
  );
}

export function Library({ defaultScope = 'all' }: { defaultScope?: Scope }) {
  const { families, loading, error, reload } = useLibrary();
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<FamilySort>('updated');
  const [uploading, setUploading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setScope(defaultScope);
  }, [defaultScope]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return families.filter((f) => (scope === 'all' || f.kind === scope)
      && (!q || f.versions.some((v) => v.metadata.title.value.toLowerCase().includes(q)
        || (v.metadata.document_type?.value ?? '').toLowerCase().includes(q))));
  }, [families, scope, query]);

  const shown = useMemo(() => sortFamilies(filtered, sort), [filtered, sort]);

  const defaultKind = defaultScope === 'internal' ? 'internal' : 'regulatory';

  return (
    <>
      <PageHead
        title={defaultScope === 'regulatory' ? 'Regulatory library' : defaultScope === 'internal' ? 'Internal policy library' : 'Library'}
        intro={
          defaultScope === 'regulatory'
            ? 'Official regulatory sources and versions. Open a document for metadata, PDF preview, and linked assessments.'
            : defaultScope === 'internal'
              ? 'Organization policies, SOPs, and controls used as evidence in policy impact checks.'
              : 'Regulations and your internal policies, with every version kept. Documents must be indexed before they can be used for answers.'
        }
        actions={<button className="button primary" type="button" onClick={() => setUploading(true)}>Upload document</button>}
      />
      <DemoNotice />
      <IndexBanner />
      {message && <div className="notice info" style={{ marginBottom: 16 }}>{message}</div>}
      {error && <ErrorNote>{error}</ErrorNote>}
      <section>
        <div className="row library-toolbar" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          {defaultScope === 'all' && (
            <div className="segmented" role="group" aria-label="Show">
              {(['all', 'regulatory', 'internal'] as Scope[]).map((s) => (
                <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)}>{s === 'all' ? 'All' : s === 'regulatory' ? 'Regulations' : 'Internal policies'}</button>
              ))}
            </div>
          )}
          <input className="input grow" style={{ maxWidth: 360 }} placeholder={scope === 'internal' ? 'Search policies' : 'Search by title'} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search library" />
          <label className="row small-text" style={{ gap: 6 }}>
            <span className="muted">Sort</span>
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value as FamilySort)} aria-label="Sort library">
              <option value="updated">Last updated</option>
              <option value="title">Title</option>
            </select>
          </label>
        </div>
        {loading && !families.length && <p className="muted">Loading the library…</p>}
        {!loading && !families.length && (
          <Empty title="No uploaded documents yet">Sample entries appear once loaded. Upload an RBI or SEBI PDF, or an internal policy, to add your own.</Empty>
        )}
        {families.length > 0 && !shown.length && <Empty title="No matches">Try a different search or clear filters.</Empty>}
        {defaultScope === 'internal' ? (
          <div className="policy-card-grid">
            {shown.map((family) => <PolicyCard key={family.id} family={family} />)}
          </div>
        ) : (
          shown.map((family) => (
            <FamilyRow key={family.id} family={family} expanded={expanded === family.id} onToggle={() => setExpanded(expanded === family.id ? null : family.id)} />
          ))
        )}
      </section>
      {uploading && (
        <UploadDrawer
          defaultKind={defaultKind}
          onClose={async (uploaded?: LibraryDocument) => {
            setUploading(false);
            if (uploaded) {
              await reload();
              setExpanded(uploaded.family_id);
              setMessage(`Uploaded “${uploaded.metadata.title.value}” (${uploaded.visibility === 'shared' ? 'shared library' : 'visible to your organisation'}). It needs indexing before it can be used for answers.`);
            }
          }}
        />
      )}
    </>
  );
}