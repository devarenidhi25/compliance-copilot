import { Link, useLocation } from 'react-router-dom';
import { useSignedIn } from '../../session';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/assessments': 'Impact assessments',
  '/library/regulatory': 'Regulatory library',
  '/library/policies': 'Internal policy library',
  '/research': 'Regulatory research',
  '/review': 'Review and actions',
  '/audit': 'Audit history',
  '/assessments/new': 'New impact assessment',
};

function breadcrumbs(pathname: string) {
  const parts = pathname.split('/').filter(Boolean);
  const crumbs: { label: string; to: string }[] = [{ label: 'Overview', to: '/' }];
  if (!parts.length) return crumbs;
  let acc = '';
  for (const part of parts) {
    acc += `/${part}`;
    // Skip opaque ids in crumbs (assessment / family detail)
    const label = ROUTE_TITLES[acc] ?? (/^[0-9a-f-]{8,}$/i.test(part) ? 'Detail' : part.replace(/-/g, ' '));
    crumbs.push({ label, to: acc });
  }
  return crumbs;
}

export function AppHeader() {
  const session = useSignedIn();
  const { pathname } = useLocation();
  const crumbs = breadcrumbs(pathname || '/');

  return (
    <header className="app-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        {crumbs.map((crumb, i) => (
          <span key={`${crumb.to}-${i}`}>
            {i > 0 && <span className="breadcrumb-sep" aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page">{crumb.label}</span>
            ) : (
              <Link to={crumb.to}>{crumb.label}</Link>
            )}
          </span>
        ))}
      </nav>
      <div className="app-header-actions">
        <input className="app-header-search input" type="search" placeholder="Search workspace…" aria-label="Search workspace" disabled title="Global search coming soon" />
        <span className="label app-header-org">{session.organization}</span>
      </div>
    </header>
  );
}
