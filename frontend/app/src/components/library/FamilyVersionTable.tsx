import { Link } from 'react-router-dom';
import { useSource } from '../../context';
import { isDemoId } from '../../lib/demo';
import { formatDate, versionName, type Family } from '../../lib/library';
import { IndexBadge } from '../ui';

export function FamilyVersionTable({ family, researchBase = '/research' }: { family: Family; researchBase?: string }) {
  const { open } = useSource();
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Version</th>
            <th>Effective</th>
            <th>Pages</th>
            <th>Uploaded</th>
            <th>Status</th>
            <th><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {family.versions.map((v) => (
            <tr key={v.id}>
              <td>
                {versionName(v)}
                {v.metadata.source_url?.status === 'verified' && <div className="small-text muted">Fetched from the official site</div>}
              </td>
              <td>{formatDate(v.metadata.effective_date?.value) || <span className="muted">Not given</span>}</td>
              <td>{v.page_count}</td>
              <td>{formatDate(v.uploaded_at)}</td>
              <td><IndexBadge doc={v} /></td>
              <td>
                <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
                  <button
                    className="button small"
                    disabled={isDemoId(v.id)}
                    title={isDemoId(v.id) ? 'Sample document — upload a PDF to read source pages' : undefined}
                    onClick={() => open({ documentId: v.id, page: 1 })}
                  >
                    Preview PDF
                  </button>
                  {v.indexed && family.kind === 'regulatory' && (
                    <Link className="button small" to={`${researchBase}?doc=${v.id}`}>Research</Link>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}