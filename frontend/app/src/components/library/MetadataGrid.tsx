import type { ReactNode } from 'react';
import type { LibraryDocument } from '../../lib/api';
import { formatDate, formatDateTime, versionName } from '../../lib/library';
import { IndexBadge, VisibilityBadge } from '../ui';

function metaValue(doc: LibraryDocument, key: string): string | null {
  const field = doc.metadata[key];
  if (!field || field.value == null || field.value === '') return null;
  return String(field.value);
}

function MetaRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="meta-row">
      <dt>{label}</dt>
      <dd>{value ?? <span className="muted">Not recorded</span>}</dd>
    </div>
  );
}

export function MetadataGrid({ doc, kind }: { doc: LibraryDocument; kind: LibraryDocument['kind'] }) {
  const department = metaValue(doc, 'department');
  const owner = metaValue(doc, 'owner');
  const jurisdiction = metaValue(doc, 'jurisdiction');

  return (
    <dl className="meta-grid">
      <MetaRow label="Title" value={doc.metadata.title.value} />
      {kind === 'regulatory' && (
        <>
          <MetaRow label="Issuing authority" value={metaValue(doc, 'regulator')} />
          <MetaRow label="Document type" value={metaValue(doc, 'document_type')} />
          <MetaRow label="Jurisdiction" value={jurisdiction} />
        </>
      )}
      {kind === 'internal' && (
        <>
          <MetaRow label="Policy type" value={metaValue(doc, 'document_type')} />
          <MetaRow label="Department" value={department} />
          <MetaRow label="Owner" value={owner} />
          <MetaRow label="Review status" value={<span className="muted">Not tracked yet</span>} />
        </>
      )}
      <MetaRow label="Version" value={versionName(doc)} />
      <MetaRow label="Publication date" value={formatDate(doc.metadata.publication_date?.value) || null} />
      <MetaRow label="Effective date" value={formatDate(doc.metadata.effective_date?.value) || null} />
      <MetaRow label="Last updated" value={formatDateTime(doc.uploaded_at)} />
      <MetaRow label="Pages" value={String(doc.page_count)} />
      <MetaRow label="Visibility" value={<VisibilityBadge doc={doc} />} />
      <MetaRow label="Ingestion" value={<IndexBadge doc={doc} />} />
      {metaValue(doc, 'source_url') && (
        <MetaRow
          label="Official source"
          value={
            doc.metadata.source_url?.status === 'verified' ? (
              <a href={metaValue(doc, 'source_url')!} target="_blank" rel="noreferrer">
                {metaValue(doc, 'source_url')}
              </a>
            ) : (
              metaValue(doc, 'source_url')
            )
          }
        />
      )}
    </dl>
  );
}