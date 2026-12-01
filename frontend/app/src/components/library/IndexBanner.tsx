import { useEffect, useState } from 'react';
import { useLibrary } from '../../context';
import { api, type IndexJob } from '../../lib/api';
import { formatIndexMessage, hasUploadedDocuments } from '../../lib/demo';
import { useSignedIn } from '../../session';

export function IndexBanner() {
  const session = useSignedIn();
  const { library, reload } = useLibrary();
  const [job, setJob] = useState<IndexJob | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (job?.state !== 'running') return;
    const timer = setTimeout(async () => {
      try {
        const next = await api.indexJob();
        setJob(next);
        if (next.state === 'complete') await reload();
        if (next.state === 'failed') setError(next.error ?? 'Indexing failed');
      } catch (exc) {
        setError(exc instanceof Error ? exc.message : String(exc));
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [job, reload]);

  const uploaded = hasUploadedDocuments(library?.documents ?? []);
  if (!library || !uploaded || (library.index.state === 'ready' && job?.state !== 'running')) return null;
  const indexNote = formatIndexMessage(library.index.message);
  const start = async () => {
    setError('');
    try {
      setJob(await api.startIndexSync());
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : String(exc));
    }
  };
  return (
    <div className="notice warn" style={{ marginBottom: 16, alignItems: 'center' }}>
      <div className="grow">
        {job?.state === 'running'
          ? 'Indexing your uploads for search and AI. Large documents take several minutes on a laptop.'
          : library.index.state === 'pending'
            ? indexNote ?? 'Some of your uploads are still waiting to be indexed.'
            : indexNote ?? 'Build the search index before your uploads can be used for live answers.'}
        {!session.isAdmin && ' An administrator can index them.'}
        {error && <div style={{ marginTop: 6, color: 'var(--bad)' }}>{error}</div>}
      </div>
      {session.isAdmin && (
        <button className="button primary small" onClick={start} disabled={job?.state === 'running'}>
          {job?.state === 'running' ? 'Indexing…' : 'Index now'}
        </button>
      )}
    </div>
  );
}