import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/source-serif-4/latin-400.css';
import './styles.css';
import { SessionProvider, useSession } from './session';
import { Shell } from './components/Shell';
import { SignIn } from './pages/SignIn';
import { Home } from './pages/Home';
import { Library } from './pages/Library';
import { Ask } from './pages/Ask';
import { Changes } from './pages/Changes';
import { Gaps } from './pages/Gaps';
import { Audit } from './pages/Audit';
import { Assessments } from './pages/Assessments';
import { AssessmentDetail } from './pages/AssessmentDetail';
import { AssessmentNew } from './pages/AssessmentNew';
import { Review } from './pages/Review';
import { LibraryFamilyDetail } from './pages/LibraryFamilyDetail';

function App() {
  const { session } = useSession();
  if (!session) return <SignIn />;
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Home />} />
        <Route path="assessments" element={<Assessments />} />
        <Route path="assessments/new" element={<AssessmentNew />} />
        <Route path="assessments/workflow/changes" element={<Changes />} />
        <Route path="assessments/workflow/gaps" element={<Gaps />} />
        <Route path="assessments/:id" element={<AssessmentDetail />} />
        <Route path="library/regulatory" element={<Library defaultScope="regulatory" />} />
        <Route path="library/regulatory/:familyId" element={<LibraryFamilyDetail kind="regulatory" />} />
        <Route path="library/policies" element={<Library defaultScope="internal" />} />
        <Route path="library/policies/:familyId" element={<LibraryFamilyDetail kind="internal" />} />
        <Route path="research" element={<Ask />} />
        <Route path="review" element={<Review />} />
        <Route path="audit" element={<Audit />} />
        {/* Legacy paths */}
        <Route path="ask" element={<Navigate to="/research" replace />} />
        <Route path="changes" element={<Navigate to="/assessments/workflow/changes" replace />} />
        <Route path="gaps" element={<Navigate to="/assessments/workflow/gaps" replace />} />
        <Route path="library" element={<Navigate to="/library/regulatory" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </SessionProvider>
  </StrictMode>,
);