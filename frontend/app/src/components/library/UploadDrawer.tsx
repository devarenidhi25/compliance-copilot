import { useState, type FormEvent } from 'react';
import { useLibrary } from '../../context';
import { api, type LibraryDocument } from '../../lib/api';
import { joinableFamilies, type Family } from '../../lib/library';
import { useSignedIn } from '../../session';
import { ErrorNote } from '../ui';

export function UploadDrawer({
  onClose,
  defaultKind = 'regulatory',
  defaultFamilyId = '',
}: {
  onClose: (uploaded?: LibraryDocument) => void;
  defaultKind?: 'regulatory' | 'internal';
  defaultFamilyId?: string;
}) {
  const session = useSignedIn();
  const { families } = useLibrary();
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<'regulatory' | 'internal'>(defaultKind);
  const [form, setForm] = useState({
    title: '',
    regulator: 'RBI',
    document_type: '',
    version: '',
    effective_date: '',
    publication_date: '',
    family_id: defaultFamilyId,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const joinable = joinableFamilies(families, kind, session.isAdmin);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const chooseFile = (chosen: File | null) => {
    setFile(chosen);
    if (chosen && !form.title) setForm((f) => ({ ...f, title: chosen.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError('');
    const family = families.find((f) => f.id === form.family_id);
    try {
      const uploaded = await api.upload(file, {
        title: form.title.trim(),
        kind,
        regulator: kind === 'regulatory' ? (family?.regulator ?? form.regulator) : null,
        document_type: form.document_type || null,
        version: form.version || null,
        effective_date: form.effective_date || null,
        publication_date: form.publication_date || null,
        family_id: form.family_id || null,
      });
      onClose(uploaded);
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : String(exc));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="drawer" onSubmit={submit} aria-label="Upload a document">
        <div className="row">
          <h2 className="grow">{form.family_id ? 'Upload new version' : 'Upload a document'}</h2>
          <button type="button" className="link" onClick={() => onClose()}>Close</button>
        </div>
        <label className="field">
          <span>PDF file</span>
          <input className="input" type="file" accept="application/pdf" onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} required />
          <small>Up to 20 MB. Scanned PDFs need OCR first so their text can be read.</small>
        </label>
        {!defaultFamilyId && (
          <div className="field">
            <span>This document is</span>
            <div className="segmented" role="group">
              <button type="button" aria-pressed={kind === 'regulatory'} onClick={() => { setKind('regulatory'); setForm((f) => ({ ...f, family_id: '' })); }}>A regulation or circular</button>
              <button type="button" aria-pressed={kind === 'internal'} onClick={() => { setKind('internal'); setForm((f) => ({ ...f, family_id: '' })); }}>Our internal policy</button>
            </div>
            <small>
              {kind === 'internal' ? 'Internal policies are only visible to your organisation.'
                : session.isAdmin ? 'As an administrator, your upload joins the shared library.'
                  : 'Your upload is visible to your organisation only. Administrators add documents to the shared library.'}
            </small>
          </div>
        )}
        <label className="field">
          <span>Title</span>
          <input className="input" value={form.title} onChange={set('title')} required maxLength={500} />
        </label>
        {joinable.length > 0 && !defaultFamilyId && (
          <label className="field">
            <span>Is this a new version of an existing document?</span>
            <select className="select" value={form.family_id} onChange={set('family_id')}>
              <option value="">No, it is a new document</option>
              {joinable.map((f: Family) => <option key={f.id} value={f.id}>{f.latest.metadata.title.value} ({f.versions.length} version{f.versions.length > 1 ? 's' : ''})</option>)}
            </select>
          </label>
        )}
        <div className="grid-2">
          {kind === 'regulatory' && !form.family_id && (
            <label className="field">
              <span>Regulator</span>
              <select className="select" value={form.regulator} onChange={set('regulator')}><option>RBI</option><option>SEBI</option></select>
            </label>
          )}
          <label className="field">
            <span>{kind === 'internal' ? 'Policy type' : 'Document type'}</span>
            <input className="input" value={form.document_type} onChange={set('document_type')} placeholder={kind === 'internal' ? 'Policy, SOP, manual' : 'Master direction, circular'} />
          </label>
          <label className="field">
            <span>Version label</span>
            <input className="input" value={form.version} onChange={set('version')} placeholder="e.g. Amended Jan 2026" />
          </label>
          <label className="field">
            <span>Effective date</span>
            <input className="input" type="date" value={form.effective_date} onChange={set('effective_date')} />
          </label>
          <label className="field">
            <span>Publication date</span>
            <input className="input" type="date" value={form.publication_date} onChange={set('publication_date')} />
          </label>
        </div>
        <p className="small-text muted">Dates decide which version counts as newer when comparing. What you enter is recorded as supplied by you.</p>
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="row">
          <button className="button primary" type="submit" disabled={busy || !file || !form.title.trim()}>{busy ? 'Uploading…' : 'Upload'}</button>
          <button className="button" type="button" onClick={() => onClose()}>Cancel</button>
        </div>
      </form>
    </div>
  );
}