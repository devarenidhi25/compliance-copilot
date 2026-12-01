import { Link } from 'react-router-dom';
import { useLibrary } from '../context';
import { PageHead } from '../components/ui';

export function AssessmentNew() {
  const { families } = useLibrary();
  const comparable = families.filter((f) => f.kind === 'regulatory' && f.versions.length > 1);
  const regulations = families.filter((f) => f.kind === 'regulatory');
  const policies = families.filter((f) => f.kind === 'internal');

  return (
    <>
      <PageHead
        title="New impact assessment"
        intro="Choose how to start. Structured obligation extraction and persisted assessment records are planned; these paths use today’s working analysis APIs."
      />
      <section className="stack" style={{ gap: 16, marginTop: 8 }}>
        <h2 style={{ fontSize: 18 }}>Prepare sources</h2>
        <p className="muted">Upload regulations and internal policies before running an impact check.</p>
        <div className="row">
          <Link className="button" to="/library/regulatory">Regulatory library ({regulations.length})</Link>
          <Link className="button" to="/library/policies">Internal policies ({policies.length})</Link>
        </div>
      </section>
      <section className="stack" style={{ gap: 16, marginTop: 32 }}>
        <h2 style={{ fontSize: 18 }}>Start an analysis</h2>
        <div className="row">
          <Link
            className="button primary"
            to="/assessments/workflow/gaps"
            style={!policies.length || !regulations.length ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
          >
            Policy impact (gap analysis)
          </Link>
          <Link
            className="button"
            to={comparable[0] ? `/assessments/workflow/changes?family=${comparable[0].id}` : '/assessments/workflow/changes'}
            style={!comparable.length ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
          >
            Regulatory version comparison
          </Link>
          <Link className="button" to="/research">Regulatory research (Q&A)</Link>
        </div>
        {!policies.length && <p className="small-text muted">Upload an internal policy to run policy impact analysis.</p>}
        {!comparable.length && <p className="small-text muted">Add a second version of a regulation to compare versions.</p>}
        <p className="small-text muted">Obligation extraction and multi-tab assessment workspaces are not yet backed by dedicated APIs.</p>
      </section>
    </>
  );
}