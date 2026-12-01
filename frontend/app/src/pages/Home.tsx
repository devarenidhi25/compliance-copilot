import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLibrary } from '../context';
import { rememberJob, useLoad } from '../hooks';
import { api, type AuditEntry } from '../lib/api';
import { formatDate, formatDateTime, libraryFamilyPath, title, versionName } from '../lib/library';
import { useSignedIn } from '../session';
import { ErrorNote } from '../components/ui';
import { DemoNotice } from '../components/DemoNotice';
import { isDemoAuditId, isDemoId, mergeAuditEntries, realDocIds } from '../lib/demo';
import { StatCard } from '../components/overview/StatCard';
import { defaultRegulations } from './Ask';

import { SUGGESTED_RESEARCH_QUESTIONS } from '../lib/research';

const EXAMPLES = SUGGESTED_RESEARCH_QUESTIONS.slice(0, 3);

const ASSESSMENT_TASKS = new Set(['gap_analysis', 'comparison', 'checklist']);

async function loadOverviewAudit() {
  const { entries } = await api.audit(60);
  return mergeAuditEntries(entries);
}

function workspaceEntries(entries: AuditEntry[]) {
  return entries.filter((e) => !isDemoAuditId(e.id));
}

export function Home() {
  const session = useSignedIn();
  const navigate = useNavigate();
  const { library, families } = useLibrary();
  const audit = useLoad(loadOverviewAudit);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const allDocuments = library?.documents ?? [];
  const realDocuments = useMemo(() => allDocuments.filter((d) => !isDemoId(d.id)), [allDocuments]);
  const regulatory = realDocuments.filter((d) => d.kind === 'regulatory');
  const policies = realDocuments.filter((d) => d.kind === 'internal');
  const indexedRegulatory = regulatory.filter((d) => d.indexed);
  const indexedPolicies = policies.filter((d) => d.indexed);

  const entries = audit.data ?? [];
  const workspace = workspaceEntries(entries);
  const assessments = workspace.filter((e) => ASSESSMENT_TASKS.has(e.task));
  const activeAssessments = workspace.filter((e) => ASSESSMENT_TASKS.has(e.task) && (e.status === 'queued' || e.status === 'failed'));
  const reviewQueue = workspace.filter((e) => e.status === 'completed' && (e.task === 'gap_analysis' || e.task === 'checklist'));

  const regulatoryFamilies = useMemo(
    () => [...families.filter((f) => f.kind === 'regulatory')].sort((a, b) => b.latest.uploaded_at.localeCompare(a.latest.uploaded_at)).slice(0, 6),
    [families],
  );

  const scope = defaultRegulations(families);
  const liveScope = realDocIds(scope);
  const comparable = families.find((f) => f.kind === 'regulatory' && f.versions.length > 1 && !f.versions.every((v) => isDemoId(v.id)));
  const lastGap = workspace.find((e) => e.task === 'gap_analysis' && e.status === 'completed');

  const ask = async (text: string) => {
    if (!text.trim() || !liveScope.length) {
      if (text.trim() && scope.length) setError('Sample documents are preview-only. Upload and index your own regulations in the Library to ask live questions.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const job = await api.startJob('qa', text.trim(), liveScope);
      rememberJob('research', job.id);
      navigate('/research');
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : String(exc));
      setBusy(false);
    }
  };

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <header className="overview-hero stack" style={{ gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div className="stack" style={{ gap: 6 }}>
            <span className="label">Workspace</span>
            <h1 id="hello">Compliance overview</h1>
            <p className="lede muted" style={{ maxWidth: '58ch' }}>
              Monitor regulatory changes, assess policy impact, and manage compliance reviews.
            </p>
            <p className="small-text muted">{session.organization} · {today}</p>
          </div>
          <div className="row overview-actions">
            <Link className="button primary" to="/assessments/new">New impact assessment</Link>
            <Link className="button" to="/library/regulatory">Add regulatory document</Link>
            <Link className="button" to="/library/policies">Add internal policy</Link>
            <Link className="button" to="/research">Research regulation</Link>
          </div>
        </div>
      </header>

      <DemoNotice />

      <section aria-label="Key metrics" className="stat-grid">
        <StatCard label="Regulatory documents" value={regulatory.length} hint={`${indexedRegulatory.length} indexed`} />
        <StatCard label="Internal policies" value={policies.length} hint={`${indexedPolicies.length} indexed`} />
        <StatCard
          label="Impact assessments"
          value={assessments.length}
          hint={activeAssessments.length ? `${activeAssessments.length} need attention` : 'From your audit history'}
        />
        <StatCard label="Findings to review" value={reviewQueue.length} hint="Completed outputs pending human review" />
        <StatCard label="Open actions" unavailable hint="Action lifecycle not implemented yet" />
      </section>

      {library?.index.state === 'unavailable' && library.index.message && (
        <div className="notice warn">{library.index.message}</div>
      )}

      <section className="overview-split">
        <section className="overview-panel stack" style={{ gap: 12 }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <h2 style={{ fontSize: 18 }}>Regulatory sources</h2>
            <Link className="link" to="/library/regulatory">View all</Link>
          </div>
          {regulatoryFamilies.length === 0 && <p className="muted small-text">No regulatory documents in the library yet.</p>}
          <ul className="overview-list">
            {regulatoryFamilies.map((family) => (
              <li key={family.id}>
                <div className="overview-list-main">
                  <strong><Link to={libraryFamilyPath(family)}>{title(family.latest)}</Link></strong>
                  <span className="label">
                    {family.regulator ?? 'Regulatory'}
                    {' · '}
                    {versionName(family.latest)}
                    {' · '}
                    {formatDate(family.latest.uploaded_at)}
                    {family.versions.some((v) => isDemoId(v.id)) && ' · Sample'}
                  </span>
                </div>
                <span className="badge dashed">{family.latest.indexed ? 'Indexed' : 'Not indexed'}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="overview-panel stack" style={{ gap: 12 }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <h2 style={{ fontSize: 18 }}>Assessment activity</h2>
            <Link className="link" to="/assessments">View all</Link>
          </div>
          {audit.loading && <p className="muted small-text">Loading activity…</p>}
          {!audit.loading && assessments.length === 0 && (
            <p className="muted small-text">No impact analyses recorded yet. Start from New impact assessment.</p>
          )}
          <ul className="overview-list">
            {workspace
              .filter((e) => ASSESSMENT_TASKS.has(e.task))
              .slice(0, 6)
              .map((entry) => (
                <li key={entry.id}>
                  <div className="overview-list-main">
                    <strong>{entry.task === 'gap_analysis' ? 'Policy impact' : entry.task === 'comparison' ? 'Version comparison' : 'Checklist'}</strong>
                    <span className="label">{entry.question}</span>
                  </div>
                  <div className="overview-list-meta">
                    <span className="badge dashed">{entry.status}</span>
                    <Link className="link" to={`/audit?open=${entry.id}`}>Open</Link>
                  </div>
                </li>
              ))}
          </ul>
        </section>
      </section>

      <section className="overview-panel stack" style={{ gap: 12 }}>
        <div className="section-head" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: 18 }}>Attention required</h2>
          <Link className="link" to="/review">Review queue</Link>
        </div>
        {reviewQueue.length === 0 ? (
          <p className="muted small-text">No completed gap or checklist results awaiting review.</p>
        ) : (
          <ul className="overview-list">
            {reviewQueue.slice(0, 5).map((entry) => (
              <li key={entry.id}>
                <div className="overview-list-main">
                  <strong>{entry.task === 'gap_analysis' ? 'Policy impact finding' : 'Checklist'}</strong>
                  <span className="label">{entry.question}</span>
                </div>
                <div className="overview-list-meta">
                  <Link className="link" to="/review">Review queue</Link>
                  <Link className="link" to={`/assessments/${entry.id}`}>Workspace</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {comparable && (
          <p className="small-text">
            Version pair ready:{' '}
            <Link to={`/assessments/workflow/changes?family=${comparable.id}`}>{title(comparable.latest)}</Link>
          </p>
        )}
        {lastGap && (
          <p className="small-text muted">
            Latest policy impact run: {formatDateTime(lastGap.created_at)} — see <Link to="/review">Review and actions</Link>.
          </p>
        )}
      </section>

      <section className="overview-panel stack" style={{ gap: 12 }}>
        <div className="section-head" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: 18 }}>Quick research</h2>
          <Link className="link" to="/research">Open research</Link>
        </div>
        <form
          className="askbar"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void ask(question);
          }}
        >
          <label htmlFor="home-q" className="visually-hidden">Ask about a regulation</label>
          <input id="home-q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about RBI or SEBI regulation…" maxLength={4000} />
          <button className="button primary" type="submit" disabled={busy || !question.trim() || !liveScope.length}>{busy ? 'Asking…' : 'Ask'}</button>
        </form>
        <div className="chips">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="chip" disabled={busy || !liveScope.length} onClick={() => { setQuestion(example); void ask(example); }}>{example}</button>
          ))}
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        <p className="status-line small-text muted">
          {liveScope.length
            ? `${liveScope.length} indexed regulation(s) available for live answers.`
            : scope.length
              ? 'Sample regulations are preview-only until you upload and index your own.'
              : 'Upload and index a regulation to ask live questions.'}
        </p>
      </section>

      <section className="overview-panel stack" style={{ gap: 12 }}>
        <div className="section-head" style={{ marginBottom: 0 }}>
          <h2 style={{ fontSize: 18 }}>Recent activity</h2>
          <Link className="link" to="/audit">Audit history</Link>
        </div>
        <ul className="overview-list">
          {entries.slice(0, 8).map((entry) => (
            <li key={entry.id}>
              <div className="overview-list-main">
                <span className="label">{formatDateTime(entry.created_at)}</span>
                <strong>{entry.user_name ?? 'User'} · {entry.task.replaceAll('_', ' ')}</strong>
                <span className="small-text muted">{entry.question}</span>
              </div>
              <Link className="link" to={`/audit?open=${entry.id}`}>Open</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}