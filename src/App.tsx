import { Navigate, Route, Routes } from 'react-router-dom';
import { AppHeader } from './components/Layout';
import { ProjectProvider } from './store/ProjectContext';
import HomePage from './pages/HomePage';
import BasePage from './pages/BasePage';
import ScenarioMapPage from './pages/plan/ScenarioMapPage';
import EntityPage from './pages/plan/EntityPage';
import PolicyPage from './pages/plan/PolicyPage';
import PermissionPage from './pages/plan/PermissionPage';
import SkillPage from './pages/plan/SkillPage';
import EvalPage from './pages/plan/EvalPage';
import SitemapPage from './pages/page/SitemapPage';
import FlowPage from './pages/page/FlowPage';
import ScreenDefPage from './pages/page/ScreenDefPage';
import QaPage from './pages/page/QaPage';
import DesignPage from './pages/DesignPage';
import PreviewPage from './pages/PreviewPage';
import PackagePage from './pages/PackagePage';

export default function App() {
  return (
    <ProjectProvider>
      <div className="app">
        <AppHeader />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/base" element={<BasePage />} />

          {/* 기획 · 업무 단위 */}
          <Route path="/plan" element={<Navigate to="/plan/scenarios" replace />} />
          <Route path="/plan/scenarios" element={<ScenarioMapPage />} />
          <Route path="/plan/entities" element={<EntityPage />} />
          <Route path="/plan/entities/:id" element={<EntityPage />} />
          <Route path="/plan/policies" element={<PolicyPage />} />
          <Route path="/plan/policies/:id" element={<PolicyPage />} />
          <Route path="/plan/permissions" element={<PermissionPage />} />
          <Route path="/plan/skills" element={<SkillPage />} />
          <Route path="/plan/skills/:id" element={<SkillPage />} />
          <Route path="/plan/evals" element={<EvalPage />} />

          {/* 기획 · 페이지 단위 */}
          <Route path="/page" element={<Navigate to="/page/sitemap" replace />} />
          <Route path="/page/sitemap" element={<SitemapPage />} />
          <Route path="/page/flows" element={<FlowPage />} />
          <Route path="/page/flows/:id" element={<FlowPage />} />
          <Route path="/page/screens" element={<ScreenDefPage />} />
          <Route path="/page/screens/:id" element={<ScreenDefPage />} />
          <Route path="/page/qa" element={<QaPage />} />

          <Route path="/design" element={<DesignPage />} />
          <Route path="/preview" element={<PreviewPage />} />
          <Route path="/package" element={<PackagePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </ProjectProvider>
  );
}
