import { Children, isValidElement, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { canEditPath, TAB_EDITORS, tabOfPath, useProject, VIEWER_ROLES, viewerLabel, type ViewerRole } from '../store/ProjectContext';
import { Button, PageDetail, ReadOnlyContext } from './ui';
import { LivePreview } from './LivePreview';

/* ───── 상단 헤더: 로고 · 프로젝트 · 탭 · 조립 방식 · 버전 ───── */
export function AppHeader() {
  const { dirty, projectName, save, viewerRole, setViewerRole, pendingDrafts } = useProject();
  const { pathname } = useLocation();
  const [alertOpen, setAlertOpen] = useState(false);

  const isPlan = pathname.startsWith('/plan') || pathname.startsWith('/page');

  const tabs = [
    { to: '/plan/base', label: '기획', active: isPlan },
    { to: '/design', label: '디자인', active: pathname.startsWith('/design') },
    { to: '/publish', label: '빌드', active: pathname.startsWith('/publish') },
  ];

  return (
    <header className="app-header">
      <Link to="/plan/base" className="brand">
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
        <span className="dot-legend" aria-label="점 색 설명">
          <span><span className="dot agent" />에이전트 초안</span>
          <span><span className="dot human" />사람 작성</span>
          <span><span className="dot confirmed" />확정</span>
        </span>
        {pendingDrafts.length > 0 && (
          <div className="alert-wrap">
            <button type="button" className="alert-btn" onClick={() => setAlertOpen((o) => !o)} aria-label="확정 대기 알림">
              <span className="dot agent" />확정 대기 {pendingDrafts.length}
            </button>
            {alertOpen && (
              <div className="alert-menu" onMouseLeave={() => setAlertOpen(false)}>
                <div className="legend">에이전트가 쓴 초안이에요. 눌러서 보고 확정하면 초록으로 바뀌어요.</div>
                {pendingDrafts.map((d) => (
                  <Link key={d.kind + d.id} to={d.to} onClick={() => setAlertOpen(false)}>
                    <span className="dot agent" /><span className="kind">{d.kindLabel}</span><span>{d.title}</span><span className="mono legend">{d.id}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
        {dirty && <Button variant="primary" size="sm" onClick={save}>변경 저장</Button>}
        <label className="role-select">
          <span>테스트 권한</span>
          <select value={viewerRole} onChange={(e) => setViewerRole(e.target.value as ViewerRole)} aria-label="현재 권한">
            {VIEWER_ROLES.map((r) => <option key={r} value={r}>{viewerLabel(r)}</option>)}
          </select>
        </label>
      </div>
    </header>
  );
}

/* ───── 3단 워크스페이스 ───── */
export function Workspace({ side, aside, children }: { side?: ReactNode; aside?: ReactNode | null; children: ReactNode }) {
  const right = aside === null ? null : aside ?? <LivePreview />;
  const cls = ['workspace', !side && !right ? 'solo' : !right ? 'no-aside' : !side ? 'no-side' : ''].filter(Boolean).join(' ');
  const kids = Children.toArray(children);
  const isDetail = (k: unknown) => isValidElement(k) && k.type === PageDetail;
  const detail = kids.filter(isDetail);
  const body = kids.filter((k) => !isDetail(k));
  const { pathname } = useLocation();
  const { viewerRole } = useProject();
  const ro = !canEditPath(viewerRole, pathname);
  const tab = tabOfPath(pathname);
  return (
    <ReadOnlyContext.Provider value={ro}>
      <div className={cls}>
        {side && <aside className="side">{side}</aside>}
        <main className={`main${ro ? ' readonly' : ''}`}>
          <div className="main-scroll">
            {ro && tab && (
              <div className="ro-bar" role="status">
                <span className="pill muted">읽기 전용</span>
                <span>{viewerLabel(viewerRole)}은(는) {tab} 탭을 보기만 해요 · 수정: {viewerRole === '검증자' ? '평가 시나리오만' : TAB_EDITORS[tab].join(' · ')}</span>
              </div>
            )}
            {body}
          </div>
          {detail}
        </main>
        {right && <aside className="aside">{right}</aside>}
      </div>
    </ReadOnlyContext.Provider>
  );
}

/* ───── 사이드 내비 ───── */
export interface NavItem {
  to: string;
  label: ReactNode;
  sub?: boolean;
  subLabel?: string;
  /** 노란 점: 이 메뉴 안에 확정 대기 에이전트 초안이 있다 */
  dot?: boolean;
  end?: boolean;
  /** 라우트 대신 직접 활성 여부를 정할 때 (같은 경로의 탭 메뉴 등) */
  active?: boolean;
  onClick?: () => void;
  /** 하위 묶음 제목 (링크 아님) */
  heading?: string;
}

export function NavGroup({ title, items, add, dashed }: { title?: string; items: NavItem[]; add?: string; dashed?: { label: string; count: number } }) {
  return (
    <div className="nav-group">
      {title && <div className="nav-group-title">{title}</div>}
      {dashed && (
        <div className="nav-dashed" style={{ marginBottom: 8 }}>
          <span>{dashed.label}</span>
          <strong>{dashed.count}</strong>
        </div>
      )}
      {items.map((it) => it.heading ? <div key={`h-${it.heading}`} className="nav-sub-heading">{it.heading}</div> : (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.end}
          onClick={it.onClick}
          className={({ isActive }) => ['nav-item', it.sub ? 'sub' : '', it.subLabel ? 'two-line' : '', (it.active ?? isActive) ? 'active' : ''].filter(Boolean).join(' ')}
        >
          {it.subLabel ? (
            <>
              <span className="sub-label">{it.subLabel}</span>
              <span>{it.label}{it.dot && <span className="dot agent nav-dot" />}</span>
            </>
          ) : (
            <>{it.label}{it.dot && <span className="dot agent nav-dot" />}</>
          )}
        </NavLink>
      ))}
      {add && <button type="button" className="nav-add">+ {add}</button>}
    </div>
  );
}

/* 기획 · 업무 단위 사이드 */
export function TaskPlanSide() {
  const { entities, pendingDrafts } = useProject();
  const has = (kind: string) => pendingDrafts.some((d) => d.kind === kind);
  return (
    <>
      <NavGroup
        items={[
          { to: '/plan/base', label: '베이스' },
          { to: '/plan/scenarios', label: '시나리오 맵', dot: has('scenario') },
          { to: '/plan/entities', label: '엔티티 (업무 대상)', end: true },
          ...entities.filter((e) => !e.common).map((e) => ({ to: `/plan/entities/${e.id}`, label: e.name, sub: true, subLabel: e.status === '베이스 제외' ? '제외' : e.status === '초안' ? '초안' : undefined, dot: pendingDrafts.some((d) => d.kind === 'entity' && d.id === e.id) })),
          { to: '#common', heading: '공통 (전 영역)' },
          ...entities.filter((e) => e.common).map((e) => ({ to: `/plan/entities/${e.id}`, label: e.name, sub: true, dot: pendingDrafts.some((d) => d.kind === 'entity' && d.id === e.id) })),
          { to: '/plan/policies', label: '정책 카드' },
          { to: '/plan/permissions', label: '권한 매트릭스' },
          { to: '/plan/skills', label: '업무 스킬', dot: has('skill') },
          { to: '/plan/evals', label: '평가 시나리오' },
        ]}
      />
      <NavGroup items={[{ to: '/history', label: '변경 이력' }]} />
    </>
  );
}

/* 기획 · 페이지 단위 사이드 */
/** 페이지 단위 화면도 같은 왼쪽 메뉴를 쓴다(메뉴 고정). */
export function PagePlanSide() {
  return <TaskPlanSide />;
}
