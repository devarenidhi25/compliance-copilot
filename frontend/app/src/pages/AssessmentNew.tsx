import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLibrary } from '../context';
import { PageHead } from '../components/ui';

type Step = 1 | 2 | 3 | 4;

export function AssessmentNew() {
  const { families } = useLibrary();
  const [step, setStep] = useState<Step>(1);
  const comparable = families.filter((f) => f.kind === 'regulatory' && f.versions.length > 1);
  const regulations = families.filter((f) => f.kind === 'regulatory');
  const policies = families.filter((f) => f.kind === 'internal');

  const canGap = policies.length > 0 && regulations.length > 0;
  const canCompare = comparable.length > 0;

  return (
    <>
      <PageHead
        title="New impact assessment"
        intro="Guided setup for regulatory impact work. Persisted assessment entities and obligation extraction are not available yet—these steps route into the current analysis engines."
      />

      <ol className="wizard-steps">
        {(['Sources', 'Versions', 'Policies', 'Start'] as const).map((label, i) => (
          <li key={label} className={step === i + 1 ? 'current' : step > i + 1 ? 'done' : ''}>
            <span className="wizard-step-num">{i + 1}</span>
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <section className="overview-panel stack" style={{ gap: 16, marginTop: 16 }}>
        {step === 1 && (
          <>
            <h2 style={{ fontSize: 18 }}>Select regulatory sources</h2>
            <p className="muted">Upload RBI/SEBI PDFs or import official URLs in the regulatory library.</p>
            <p><strong>{regulations.length}</strong> regulatory document(s) in library.</p>
            <div className="row">
              <Link className="button primary" to="/library/regulatory">Open regulatory library</Link>
              <button className="button" type="button" onClick={() => setStep(2)} disabled={!regulations.length}>Continue</button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 style={{ fontSize: 18 }}>Regulatory versions</h2>
            <p className="muted">Keep version families updated when circulars change.</p>
            <p>{canCompare ? `${comparable.length} family(ies) have multiple versions.` : 'Upload a second version to enable comparison.'}</p>
            <div className="row">
              <button className="button" type="button" onClick={() => setStep(1)}>Back</button>
              <button className="button primary" type="button" onClick={() => setStep(3)}>Continue</button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 style={{ fontSize: 18 }}>Internal policies</h2>
            <p className="muted">Policy impact checks compare indexed internal evidence against regulations.</p>
            <p><strong>{policies.length}</strong> internal policy document(s).</p>
            <div className="row">
              <Link className="button" to="/library/policies">Open policy library</Link>
              <button className="button" type="button" onClick={() => setStep(2)}>Back</button>
              <button className="button primary" type="button" onClick={() => setStep(4)}>Continue</button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 style={{ fontSize: 18 }}>Start analysis</h2>
            <p className="muted">Results are stored in audit history and open in the assessment workspace.</p>
            <div className="row">
              <Link
                className="button primary"
                to="/assessments/workflow/gaps"
                style={!canGap ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
              >
                Policy impact (gap)
              </Link>
              <Link
                className="button"
                to={comparable[0] ? `/assessments/workflow/changes?family=${comparable[0].id}` : '/assessments/workflow/changes'}
                style={!canCompare ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
              >
                Version comparison
              </Link>
              <Link className="button" to="/research">Regulatory research</Link>
            </div>
            <button className="link" type="button" onClick={() => setStep(3)}>Back</button>
          </>
        )}
      </section>
    </>
  );
}