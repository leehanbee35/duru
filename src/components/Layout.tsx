import type { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useProject } from '../store/ProjectContext';
import { Button } from './ui';

/* ───── 상단 헤더: 로고 · 프로젝트 · 탭 · 조립 방식 · 버전 ───── */
export function AppHeader() {
  const { version, dirty, projectName, save } = useProject();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isPlan = pathname.startsWith('/plan') || pathname.startsWith('/page');
  const mode: 'task' | 'page' = pathname.startsWith('/page') ? 'page' : 'task';

  const tabs = [
    { to: '/plan/base', label: '기획', active: isPlan },
    { to: '/design', label: '디자인', active: pathname.startsWith('/design') },
    { to: '/preview', label: '미리보기 · 검증', active: pathname.startsWith('/preview') },
    { to: '/package', label: '자산 패키지', active: pathname.startsWith('/package') },
  ];

  return (
    <header className="app-header">
      <Link to="/" className="brand">
        <span className="brand-mark" />
        UIUX 제작 솔루션
      </Link>
      <button type="button" className="project-select" title="프로젝트 전환">
        {projectName} ▾
      </button>
      <nav className="top-tabs">
        {tabs.map((t) => (
          <Link key={t.to} to={t.to} className={`top-tab${t.active ? ' active' : ''}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="header-right">
        {isPlan && (
          <>
            <span>조립 방식</span>
            <div className="segmented" role="tablist" aria-label="조립 방식">
              <button type="button" className={mode === 'page' ? 'active' : ''} onClick={() => navigate('/page/sitemap')}>페이지 단위</button>
              <button type="button" className={mode === 'task' ? 'active' : ''} onClick={() => navigate('/plan/scenarios')}>업무 단위</button>
            </div>
          </>
        )}
        <span>원본 {version} · {dirty ? '변경됨' : '저장됨'}</span>
        {dirty ? (
          <Button variant="primary" size="sm" onClick={save}>변경 저장</Button>
        ) : (
          <Button size="sm">고객과 공유</Button>
        )}
      </div>
    </header>
  );
}

/* ───── 3단 워크스페이스 ───── */
export function Workspace({ side, aside, children }: { side?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  const cls = ['workspace', !side && !aside ? 'solo' : !aside ? 'no-aside' : !side ? 'no-side' : ''].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      {side && <aside className="side">{side}</aside>}
      <main className="main">{children}</main>
      {aside && <aside className="aside">{aside}</aside>}
    </div>
  );
}

/* ───── 사이드 내비 ───── */
export interface NavItem {
  to: string;
  label: ReactNode;
  sub?: boolean;
  subLabel?: string;
  end?: boolean;
}

export function NavGroup({ title, items, add, dashed }: { title: string; items: NavItem[]; add?: string; dashed?: { label: string; count: number } }) {
  return (
    <div className="nav-group">
      <div className="nav-group-title">{title}</div>
      {dashed && (
        <div className="nav-dashed" style={{ marginBottom: 8 }}>
          <span>{dashed.label}</span>
          <strong>{dashed.count}</strong>
        </div>
      )}
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.end}
          className={({ isActive }) => ['nav-item', it.sub ? 'sub' : '', it.subLabel ? 'two-line' : '', isActive ? 'active' : ''].filter(Boolean).join(' ')}
        >
          {it.subLabel ? (
            <>
              <span className="sub-label">{it.subLabel}</span>
              <span>{it.label}</span>
            </>
          ) : (
            it.label
          )}
        </NavLink>
      ))}
      {add && <button type="button" className="nav-add">+ {add}</button>}
    </div>
  );
}

/* 기획 · 업무 단위 사이드 */
export function TaskPlanSide({ extra }: { extra?: ReactNode }) {
  const { entities } = useProject();
  return (
    <>
      {extra}
      <NavGroup
        title="기획 시스템"
        items={[
          { to: '/plan/base', label: '베이스' },
          { to: '/plan/scenarios', label: '시나리오 맵' },
          { to: '/plan/entities', label: '엔티티 (업무 대상)', end: true },
          ...entities.map((e) => ({ to: `/plan/entities/${e.id}`, label: e.name, sub: true })),
          { to: '/plan/policies', label: '정책 카드' },
          { to: '/plan/permissions', label: '권한 매트릭스' },
          { to: '/plan/skills', label: '업무 스킬' },
          { to: '/plan/evals', label: '평가 시나리오' },
        ]}
      />
    </>
  );
}

/* 기획 · 페이지 단위 사이드 */
export function PagePlanSide() {
  return (
    <>
      <NavGroup
        title="화면 구조"
        items={[
          { to: '/plan/base', label: '베이스' },
          { to: '/page/sitemap', label: 'IA · 사이트맵' },
          { to: '/page/flows', label: '유저 플로우' },
          { to: '/page/screens', label: '화면 정의' },
          { to: '/page/qa', label: '검수 시나리오' },
        ]}
      />
      <NavGroup
        title="공통 바탕"
        items={[
          { to: '/plan/entities/ENT-APPROVAL', label: '엔티티 (업무 대상)' },
          { to: '/plan/policies', label: '정책 카드' },
          { to: '/plan/permissions', label: '권한 매트릭스' },
        ]}
      />
    </>
  );
}
