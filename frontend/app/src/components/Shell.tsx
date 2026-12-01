import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { LibraryProvider, SourceProvider, useSource } from '../context';
import { useSignedIn } from '../session';
import { SourcePane } from './SourceViewer';
import { AppHeader } from './layout/AppHeader';
import { AppSidebar } from './layout/AppSidebar';

function Workspace() {
  const { target } = useSource();
  return (
    <div className={`workspace${target ? ' with-source' : ''}`}>
      <AppHeader />
      <main className="main app-main" id="main">
        <div className="page app-page">
          <Outlet />
        </div>
      </main>
      <SourcePane />
    </div>
  );
}

export function Shell() {
  useSignedIn();
  // Keep expanded by default so every workspace page stays discoverable in the nav.
  const [collapsed, setCollapsed] = useState(false);

  return (
    <LibraryProvider>
      <SourceProvider>
        <div className="app-shell">
          <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
          <Workspace />
        </div>
      </SourceProvider>
    </LibraryProvider>
  );
}