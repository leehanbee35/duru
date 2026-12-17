import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AppHeader } from './components/Layout';
import { TokensStyle } from './components/TokensStyle';
import { UnsavedGuard } from './components/UnsavedGuard';
import { ProjectProvider } from './store/ProjectContext';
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
import PublishPage from './pages/PublishPage';
import HistoryPage from './pages/HistoryPage';

/** 모든 페이지의 바깥 틀. 스토어 · 헤더 · 이동 확인창. */
function Shell() {
  return (
    <ProjectProvider>
      <div className="app">
      <TokensStyle />
      <AppHeader />
        <UnsavedGuard />
        <Outlet />
      </div>
    </ProjectProvider>
  );
}

/* 데이터 라우터: 저장 안 한 변경이 있을 때 이동을 막으려면(useBlocker) 이 형태여야 한다. */
export const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Navigate to="/plan/base" replace /> },

      /* 기획 · 업무 단위 */
      { path: '/plan', element: <Navigate to="/plan/base" replace /> },
      { path: '/plan/base', element: <BasePage /> },
      { path: '/plan/scenarios', element: <ScenarioMapPage /> },
      { path: '/plan/entities', element: <EntityPage /> },
      { path: '/plan/entities/:id', element: <EntityPage /> },
      { path: '/plan/policies', element: <PolicyPage /> },
      { path: '/plan/policies/:id', element: <PolicyPage /> },
      { path: '/plan/permissions', element: <PermissionPage /> },
      { path: '/plan/skills', element: <SkillPage /> },
      { path: '/plan/skills/:id', element: <SkillPage /> },
      { path: '/plan/evals', element: <EvalPage /> },

      /* 기획 · 페이지 단위 */
      { path: '/page', element: <Navigate to="/page/sitemap" replace /> },
      { path: '/page/sitemap', element: <SitemapPage /> },
      { path: '/page/flows', element: <FlowPage /> },
      { path: '/page/flows/:id', element: <FlowPage /> },
      { path: '/page/screens', element: <ScreenDefPage /> },
      { path: '/page/screens/:id', element: <ScreenDefPage /> },
      { path: '/page/qa', element: <QaPage /> },

      { path: '/design', element: <DesignPage /> },
      { path: '/publish', element: <PublishPage /> },
      { path: '/package', element: <Navigate to="/publish?tab=패키지" replace /> },
      { path: '/history', element: <HistoryPage /> },
      { path: '*', element: <Navigate to="/plan/base" replace /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') });
