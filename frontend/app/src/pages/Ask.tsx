import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLibrary } from '../context';
import { useJob, useLoad } from '../hooks';
import { DemoNotice } from '../components/DemoNotice';
import { ResearchHistory } from '../components/research/ResearchHistory';
import { api } from '../lib/api';
import { DEMO_QA_RESULT, mergeAuditEntries, realDocIds } from '../lib/demo';
import { DocumentPicker } from '../components/DocumentPicker';
import { AnswerView, JobOutcome, ResearchJobFooter } from '../components/Results';
import { Empty, ErrorNote, PageHead } from '../components/ui';
import { SUGGESTED_RESEARCH_QUESTIONS, researchAuditEntries } from '../lib/research';

const MAX_DOCUMENTS = 4;

export function defaultRegulations(families: ReturnType<typeof useLibrary>['families']) {
  const live = families
    .filter((f) => f.kind === 'regulatory')
    .map((f) => f.latest)
    .filter((d) => d.indexed && !d.id.startsWith('demo-'))
    .slice(0, MAX_DOCUMENTS)
    .map((d) => d.id);
  if (live.length) return live;
  return families
    .filter((f) => f.kind === 'regulatory')
    .map((f) => f.latest)
    .filter((d) => d.indexed)
    .slice(0, MAX_DOCUMENTS)
    .map((d) => d.id);
}

async function loadResearchHistory() {
  const { entries } = await api.audit(40);
  return researchAuditEntries(mergeAuditEntries(entries)).filter((e) => e.status === 'completed');
}

export function Ask() {
  const { families, byId, library } = useLibrary();
  const [params] = useSearchParams();
  const { job, error, busy, start, forget, setError } = useJob('research');
  const history = useLoad(loadResearchHistory);
  const [question, setQuestion] = useState(params.get('q') ?? '');
  const [mode, setMode] = useState<'qa' | 'checklist'>('qa');
  const [olderVersions, setOlderVersions] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [choosing, setChoosing] = useState(false);

  const regulations = families.filter((f) => f.kind === 'regulatory');
  const choices = useMemo(() => regulations.flatMap((f) => (olderVersions ? f.versions : [f.latest])), [regulations, olderVersions]);
  const liveSelected = realDocIds(selected);
  const indexReady = library?.index.state === 'ready';

  useEffect(() => {
    try {
      const legacy = sessionStorage.getItem('compliance-copilot-job-ask');
      if (legacy && !sessionStorage.getItem('compliance-copilot-job-research')) {
        sessionStorage.setItem('compliance-copilot-job-research', legacy);
        sessionStorage.removeItem('compliance-copilot-job-ask');
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (selected.length || !families.length) return;
    const requested = params.get('doc');
    if (requested && byId.get(requested)?.indexed) {
      setSelected([requested]);
      if (!regulations.some((f) => f.latest.id === requested)) setOlderVersions(true);
      return;
    }
    setSelected(job?.document_ids.length ? job.document_ids : defaultRegulations(families));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [families.length, job?.id]);

  useEffect(() => {
    if (job && !question) {
      setQuestion(job.question);
      if (job.task === 'checklist') setMode('checklist');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  const scopeLabel = selected.length === 1
    ? (byId.get(selected[0])?.metadata.title.value ?? '1 document')
    : `${selected.length} documents`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const live = realDocIds(selected);
    if (!live.length) {
      setError('Sample documents are preview-only for layout. Select an uploaded indexed regulation, or keep browsing the sample answer below.');
      return;
    }
    try {
      setChoosing(false);
      start(await api.startJob(mode, question.trim(), live));
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : String(exc));
    }
  };

  if (!regulations.length) {
    return (
      <>
        <PageHead title="Regulatory research" intro="Ask questions against indexed regulations with verified citations." />
        <Empty title="No regulations yet">
          Upload an RBI or SEBI document in the <Link to="/library/regulatory">regulatory library</Link>, then index it.
        </Empty>
      </>
    );
  }

  return (
    <div className="research-page">
      <PageHead
        title="Regulatory research"
        intro="Ask questions against indexed regulations. Verified quotations are checked against the PDF before they appear."
        actions={<Link className="button small" to="/library/regulatory">Manage sources</Link>}
      />
      <DemoNotice />
      {!indexReady && (
        <div className="notice warn">
          Vector index not ready for live answers. Sample preview still works. As admin, open Library and run <strong>Index now</strong>, or from the repo root: <code>python -m backend.app.index_cli sync</code>.
        </div>
      )}
      {indexReady && liveSelected.length > 0 && (
        <div className="notice info">Index ready — {liveSelected.length} uploaded document(s) selected for live research.</div>
      )}

      <form className="stack" style={{ gap: 12 }} onSubmit={submit}>
        <div className="askbar">
          <label htmlFor="question" className="visually-hidden">{mode === 'qa' ? 'Research question' : 'Checklist topic'}</label>
          <input
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
            maxLength={4000}
            placeholder={mode === 'qa' ? 'Ask about RBI or SEBI regulation…' : 'What should the checklist cover?'}
          />
          <span className="scope" title={scopeLabel}>
            {scopeLabel}
            <button type="button" className="link quiet" onClick={() => setChoosing(!choosing)} aria-expanded={choosing}>Change</button>
          </span>
          <button className="button primary" type="submit" disabled={busy || !question.trim() || !selected.length}>
            {mode === 'qa' ? 'Research' : 'Draft checklist'}
          </button>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div className="segmented" role="group" aria-label="Output type">
            <button type="button" aria-pressed={mode === 'qa'} onClick={() => setMode('qa')}>Q&amp;A answer</button>
            <button type="button" aria-pressed={mode === 'checklist'} onClick={() => setMode('checklist')}>Action checklist</button>
          </div>
          <span className="small-text muted">
            {liveSelected.length ? `${liveSelected.length} live doc(s)` : 'Sample scope (preview only)'}
            {busy && ' · Working…'}
          </span>
        </div>
        {choosing && (
          <div className="panel soft stack" style={{ gap: 10 }}>
            <DocumentPicker documents={choices} selected={selected} onChange={setSelected} max={MAX_DOCUMENTS} label="Regulatory sources for this question" />
            <label className="row small-text">
              <input type="checkbox" checked={olderVersions} onChange={(e) => setOlderVersions(e.target.checked)} />
              Include older versions
            </label>
          </div>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>

      <div className="research-layout">
        <div className="research-main stack" style={{ gap: 20 }}>
          <JobOutcome job={job} onDismiss={forget}>
            {(result) => (
              <AnswerView
                showLegend
                result={result}
                label={result.task === 'checklist' ? 'Action checklist' : 'Research answer'}
                rowsHeading={result.task === 'checklist' ? 'Actions tied to source language' : 'Verified source quotations'}
                footer={job ? <ResearchJobFooter job={job} /> : null}
              />
            )}
          </JobOutcome>

          {!job && (
            <section className="stack overview-panel" style={{ gap: 12 }} aria-label="Sample answer">
              <div className="section-head">
                <h2 style={{ fontSize: 18, margin: 0 }}>Sample answer (preview)</h2>
                <span className="small-text muted">Layout demo — not live retrieval</span>
              </div>
              <AnswerView result={DEMO_QA_RESULT} label="Research answer" showLegend />
            </section>
          )}
        </div>

        <aside className="research-aside stack" style={{ gap: 16 }}>
          <section className="research-side-panel stack" style={{ gap: 10 }} aria-label="Suggested questions">
            <h2 style={{ fontSize: 15, margin: 0 }}>Suggested questions</h2>
            <ul className="research-suggestions">
              {SUGGESTED_RESEARCH_QUESTIONS.map((q) => (
                <li key={q}>
                  <button type="button" className="link research-suggestion" onClick={() => setQuestion(q)}>{q}</button>
                </li>
              ))}
            </ul>
          </section>
          <ResearchHistory
            entries={history.data ?? []}
            loading={history.loading}
            onPickQuestion={(q) => setQuestion(q)}
          />
        </aside>
      </div>
    </div>
  );
}