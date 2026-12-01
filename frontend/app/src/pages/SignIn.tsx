import { useState, type FormEvent } from 'react';
import { api, type Role } from '../lib/api';
import { ROLE_LABELS, useSession } from '../session';
import { ErrorNote } from '../components/ui';

const ROLE_HINTS: Record<Role, string> = {
  compliance_officer: 'Ask questions, check policies, follow changes',
  legal: 'Read regulatory text and compare versions',
  risk: 'Find gaps and high-risk areas',
  executive: 'Short answers and the overall picture',
};

type Mode = 'signin' | 'signup';

export function SignIn() {
  const { signIn } = useSession();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('demo@local.dev');
  const [password, setPassword] = useState('demo');
  const [name, setName] = useState('Demo user');
  const [organization, setOrganization] = useState('demo-org');
  const [role, setRole] = useState<Role>('compliance_officer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const applySession = (session: Awaited<ReturnType<typeof api.signIn>>) => {
    signIn({
      token: session.token,
      name: session.name,
      role: session.role,
      organization: session.organization,
      isAdmin: session.is_admin,
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'signin') {
        applySession(
          await api.signIn({
            email: email.trim() || 'demo@local.dev',
            password: password || 'open',
            name: name.trim() || undefined,
            organization: organization.trim() || undefined,
            role,
          }),
        );
      } else {
        applySession(
          await api.signUp({
            email: email.trim() || 'demo@local.dev',
            password: password.length >= 8 ? password : 'demopass',
            name: name.trim() || 'Demo user',
            role,
            organization: organization.trim() || 'demo-org',
          }),
        );
      }
    } catch (exc) {
      // Local open-auth: if signup fails (e.g. email exists), fall through to login.
      if (mode === 'signup') {
        try {
          applySession(
            await api.signIn({
              email: email.trim() || 'demo@local.dev',
              password: password || 'open',
              name: name.trim() || 'Demo user',
              organization: organization.trim() || 'demo-org',
              role,
            }),
          );
          return;
        } catch {
          /* show original error below */
        }
      }
      setError(exc instanceof Error ? exc.message : String(exc));
    } finally {
      setBusy(false);
    }
  };

  const enterOpen = async () => {
    setBusy(true);
    setError('');
    try {
      applySession(
        await api.signIn({
          email: 'demo@local.dev',
          password: 'open',
          name: 'Demo user',
          organization: 'demo-org',
          role: 'compliance_officer',
        }),
      );
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : String(exc));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="signin">
      <div className="signin-inner">
        <section className="signin-intro">
          <span className="brand"><span className="logo" aria-hidden="true" />Compliance Copilot</span>
          <h1>Answers from RBI and SEBI regulation, on the record.</h1>
          <p className="lede">Ask a question and see the answer first, with the exact words from the circular that back it up, checked against the source page before you see it.</p>
          <figure className="signin-example" style={{ margin: 0 }} aria-label="Example answer">
            <span className="q">How quickly must a listed company disclose a material event?</span>
            <span className="a">Within <mark>30 minutes</mark> of a board decision, <mark>12 hours</mark> if it arises inside the company, <mark>24 hours</mark> if outside.</span>
            <figcaption className="src">SEBI LODR Master Circular · Annexure 18A · page 236</figcaption>
          </figure>
        </section>

        <form className="signin-form" onSubmit={submit}>
          <div className="notice info" style={{ marginBottom: 4 }}>
            Local open access is on — any email/password works, or use <strong>Enter workspace</strong> below.
          </div>

          <button className="button primary" type="button" onClick={() => void enterOpen()} disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Entering…' : 'Enter workspace'}
          </button>

          <div className="signin-tabs" role="tablist" aria-label="Account" style={{ marginTop: 8 }}>
            <button
              type="button"
              className={mode === 'signin' ? 'button primary' : 'button'}
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => setMode('signin')}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'button primary' : 'button'}
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => setMode('signup')}
            >
              Sign up
            </button>
          </div>

          <label className="field">
            <span>Email (anything accepted)</span>
            <input
              className="input"
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              placeholder="demo@local.dev"
            />
          </label>
          <label className="field">
            <span>Password (anything accepted)</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder="any password"
            />
          </label>

          {(mode === 'signup' || mode === 'signin') && (
            <>
              <label className="field">
                <span>Your name</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" />
              </label>
              <label className="field">
                <span>Organization</span>
                <input className="input" value={organization} onChange={(e) => setOrganization(e.target.value)} maxLength={200} autoComplete="organization" />
              </label>
              <fieldset className="role-options">
                <legend>Your role</legend>
                {(Object.keys(ROLE_LABELS) as Role[]).map((value) => (
                  <label key={value} className="role-option">
                    <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
                    <strong>{ROLE_LABELS[value]}</strong>
                    <span>{ROLE_HINTS[value]}</span>
                  </label>
                ))}
              </fieldset>
            </>
          )}

          {error && <ErrorNote>{error}</ErrorNote>}
          <button className="button" type="submit" disabled={busy}>
            {busy ? 'Working…' : mode === 'signin' ? 'Sign in with these details' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}
