import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { LibraryProvider, SourceProvider, useSource } from '../context';
import { useSignedIn } from '../session';
import { SourcePane } from './SourceViewer';
import { AppHeader } from './layout/AppHeader';
import { AppSidebar } from './layout/AppSidebar';

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join('') || '?';
}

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
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 1100 : false));

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1100) setCollapsed(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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