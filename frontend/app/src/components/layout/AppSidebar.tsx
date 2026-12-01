import { NavLink } from 'react-router-dom';
import { useSession, useSignedIn, ROLE_LABELS } from '../../session';
import { initials } from '../../lib/initials';

type NavItem = { to: string; label: string; end?: boolean };

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Workspace',
    items: [
      { to: '/', label: 'Overview', end: true },
      { to: '/assessments', label: 'Impact assessments' },
    ],
  },
  {
    title: 'Knowledge',
    items: [
      { to: '/library/regulatory', label: 'Regulatory library' },
      { to: '/library/policies', label: 'Internal policy library' },
      { to: '/research', label: 'Regulatory research' },
    ],
  },
  {
    title: 'Governance',
    items: [
      { to: '/review', label: 'Review and actions' },
      { to: '/audit', label: 'Audit history' },
    ],
  },
];

const ICONS: Record<string, string> = {
  Overview: '◫',
  'Impact assessments': '◎',
  'Regulatory library': '▣',
  'Internal policy library': '▤',
  'Regulatory research': '⌕',
  'Review and actions': '✓',
  'Audit history': '≡',
};

export function AppSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const session = useSignedIn();
  const { signOut } = useSession();

  return (
    <aside className={`app-sidebar${collapsed ? ' collapsed' : ''}`} aria-label="Product navigation">
      <div className="app-sidebar-head">
        <span className="app-sidebar-logo" aria-hidden="true" />
        {!collapsed && (
          <div className="app-sidebar-brand">
            <strong>Compliance Copilot</strong>
            <span className="app-sidebar-tagline">Regulatory intelligence</span>
          </div>
        )}
        <button type="button" className="app-sidebar-toggle" onClick={onToggle} aria-expanded={!collapsed}>
          {collapsed ? '»' : '«'}
        </button>
      </div>

      {!collapsed && (
        <div className="app-sidebar-org">
          <span className="label">Organization</span>
          <span className="app-sidebar-org-name">{session.organization}</span>
        </div>
      )}

      <nav className="app-sidebar-nav">
        {SECTIONS.map((section) => (
          <div key={section.title} className="app-sidebar-section">
            {!collapsed && <span className="app-sidebar-section-title">{section.title}</span>}
            <ul>
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className="app-sidebar-link" title={collapsed ? item.label : undefined}>
                    <span className="app-sidebar-icon" aria-hidden="true">{ICONS[item.label] ?? '·'}</span>
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="app-sidebar-foot">
        <div className="app-sidebar-user">
          <span className="avatar" aria-hidden="true">{initials(session.name)}</span>
          {!collapsed && (
            <div className="app-sidebar-user-meta">
              <span className="app-sidebar-user-name">{session.name}</span>
              <span className="label">{ROLE_LABELS[session.role]}{session.isAdmin ? ' · Admin' : ''}</span>
            </div>
          )}
        </div>
        {!collapsed && (
          <button type="button" className="link quiet" onClick={signOut}>Sign out</button>
        )}
      </div>
    </aside>
  );
}