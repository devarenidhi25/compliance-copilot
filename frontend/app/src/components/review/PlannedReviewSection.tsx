import { Empty } from '../ui';

export function PlannedReviewSection({ title, body }: { title: string; body: string }) {
  return (
    <Empty title={title}>
      {body}
      <p className="small-text muted" style={{ marginTop: 12 }}>
        Needed backend: persisted reviewer decisions, action records, assignment, and state transitions (approve, reject, submit evidence, close).
      </p>
    </Empty>
  );
}