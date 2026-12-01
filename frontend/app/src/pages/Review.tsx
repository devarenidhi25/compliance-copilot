import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLoad } from '../hooks';
import { api, type AuditEntry } from '../lib/api';
import { isDemoAuditId, mergeAuditEntries } from '../lib/demo';
import { DemoNotice } from '../components/DemoNotice';
import { PlannedReviewSection } from '../components/review/PlannedReviewSection';
import { ReviewFindingCard } from '../components/review/ReviewFindingCard';
import { Empty, PageHead } from '../components/ui';
import { pendingReviewEntries, REVIEW_TABS, type ReviewTab } from '../lib/review';

function parseTab(value: string | null): ReviewTab {
  return REVIEW_TABS.some((t) => t.id === value) ? (value as ReviewTab) : 'pending';
}

function splitPending(entries: AuditEntry[]) {
  const pending = pendingReviewEntries(entries);
  const live = pending.filter((e) => !isDemoAuditId(e.id));
  const sample = pending.filter((e) => isDemoAuditId(e.id));
  return { live, sample, all: pending };
}

export function Review() {
  const [params, setParams] = useSearchParams();
  const tab = parseTab(params.get('tab'));
  const { data, loading } = useLoad(() => api.audit(100).then((r) => ({ entries: mergeAuditEntries(r.entries) })));
  const buckets = useMemo(() => (data ? splitPending(data.entries) : { live: [], sample: [], all: [] }), [data]);

  const setTab = (next: ReviewTab) => {
    setParams(next === 'pending' ? {} : { tab: next });
  };

  return (
    <>
      <PageHead
        title="Review and actions"
        intro="Central queue for human review of policy impact and checklist outputs. Only the pending queue is backed by data today; approve/reject and action lifecycle need new backend tables."
        actions={<Link className="button small" to="/assessments/workflow/gaps">Run policy impact</Link>}
      />
      <DemoNotice />

      <nav className="assessment-tabs" aria-label="Review sections">
        {REVIEW_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`assessment-tab${tab === item.id ? ' active' : ''}`}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.hint === 'Planned' && <span className="assessment-tab-hint">{item.hint}</span>}
            {item.id === 'pending' && buckets.all.length > 0 && (
              <span className="assessment-tab-hint">{buckets.live.length || buckets.all.length}</span>
            )}
          </button>
        ))}
      </nav>

      {tab === 'pending' && (
        <section className="stack" style={{ gap: 16 }}>
          <p className="notice info">
            Findings below are AI outputs with <strong>pending human review</strong> on each statement. Open audit evidence to verify quotations before treating anything as compliance fact.
          </p>
          {loading && <p className="muted">Loading review queue…</p>}
          {!loading && buckets.all.length === 0 && (
            <Empty title="Nothing pending review">
              Run a <Link to="/assessments/workflow/gaps">policy impact check</Link> or{' '}
              <Link to="/research">checklist research</Link>, then return here when the job completes.
            </Empty>
          )}
          {!loading && buckets.live.length > 0 && (
            <div className="review-card-grid" aria-label="Your organisation">
              <h2 className="visually-hidden">Pending — live runs</h2>
              {buckets.live.map((entry) => <ReviewFindingCard key={entry.id} entry={entry} />)}
            </div>
          )}
          {!loading && buckets.sample.length > 0 && (
            <>
              <h2 style={{ fontSize: 16, margin: buckets.live.length ? '16px 0 0' : 0 }}>Sample preview</h2>
              <div className="review-card-grid">
                {buckets.sample.map((entry) => <ReviewFindingCard key={entry.id} entry={entry} />)}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'approved' && (
        <PlannedReviewSection
          title="No approved findings store"
          body="Reviewer accept/reject decisions are not saved. After reviewing evidence in Audit, your team must track approvals outside the app until a findings table exists."
        />
      )}
      {tab === 'open' && (
        <PlannedReviewSection
          title="No action tracker"
          body="Recommended actions from gap checks are shown inside each result but cannot be assigned owners or due dates yet."
        />
      )}
      {tab === 'evidence' && (
        <PlannedReviewSection
          title="No completion evidence workflow"
          body="Uploading proof that an action was completed and routing it for sign-off is not implemented."
        />
      )}
      {tab === 'closed' && (
        <PlannedReviewSection
          title="No closed actions archive"
          body="Closed actions would appear here once action state transitions are persisted."
        />
      )}

      <details className="details" style={{ marginTop: 28 }}>
        <summary>Backend work needed for full review lifecycle</summary>
        <ul className="small-text" style={{ marginTop: 8 }}>
          <li>Findings table keyed to audit items with reviewer id, decision, timestamp, and optional notes</li>
          <li>Actions table with status: open → evidence_submitted → closed (or rejected)</li>
          <li>Link actions to regulatory obligations when obligation extraction ships</li>
          <li>API: list queues by status, assign owner, transition with audit trail</li>
        </ul>
      </details>
    </>
  );
}