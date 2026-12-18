import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clearPersisted, loadPersisted, savePersisted } from './persist';
import { cascadeEntities, cascadePermissions, cascadeScenarios, cascadeScreens } from '../data/cascade';
import { draftDomain, draftIdentity, fillPermissions } from '../agent/draftFromBase';
import { composeScreen } from '../agent/composeScreen';
import { ensureSkills } from '../agent/draftSkill';
import { reviewDot, stampNow } from '../data/project';
import type React from 'react';
import {
  entities as seedEntities,
  scenarios as seedScenarios,
  skills as seedSkills,
  policies as seedPolicies,
  screens as seedScreens,
  flows as seedFlows,
  evalCases as seedEvals,
  permissions as seedPermissions,
  designTokens as seedTokens,
  designPatterns as seedPatterns,
  designComponents as seedComponents,
  customerAssets,
  project,
  identity as seedIdentity,
  type Entity,
  type Scenario,
  type Skill,
  type Policy,
  type Screen,
  type Flow,
  type EvalCase,
  type PermissionRow,
  type DesignTokens,
  type DesignComponent,
  type Identity,
} from '../data/project';

/** 마지막으로 "변경 저장"한 원본. 미리보기 · 평가는 이것만 본다. */
const AREA_LABEL: Record<keyof Snapshot, string> = { identity: '베이스', scenarios: '시나리오', entities: '엔티티', policies: '정책 카드', skills: '업무 스킬', screens: '화면 정의', flows: '유저 플로우', evals: '평가 시나리오', permissions: '권한', tokens: '토큰', patterns: '공통 패턴', components: '컴포넌트' };

/** 항목 안의 키를 기획자 말로. 없는 키는 그대로 보인다 */
const PART_LABEL: Record<string, string> = {
  fields: '속성', states: '상태 · 액션', displayRules: '화면 표시 규칙', review: '확정', name: '이름', title: '제목', desc: '설명', description: '설명',
  utterances: '발화 예시', roles: '사용자', domain: '영역', status: '상태', steps: '단계', rules: '규칙', apply: '적용 대상', a2ui: '화면 JSON', layout: '레이아웃',
  variants: '변형', tokens: '토큰', trigger: '트리거', input: '입력', output: '출력', expected: '기대 결과', notes: '메모', entity: '엔티티', skill: '스킬', screen: '화면',
  domains: '업무 영역', locale: '언어', tone: '톤', agentDraft: '에이전트 초안', agentProposals: '에이전트 제안', history: '이력', common: '공통',
};
const itemName = (x: unknown) => { const o = x as Record<string, unknown>; return String(o?.name ?? o?.title ?? o?.label ?? o?.role ?? o?.id ?? ''); };
/** 두 스냅샷의 한 영역을 비교해 "담당자 · 속성 · 화면 표시 규칙" 같은 줄을 만든다. 배열은 id(없으면 순서)로 짝을 맞춘다 */
function describeChange(area: keyof Snapshot, next: unknown, prev: unknown): string[] {
  // 속성 · 상태처럼 항목 배열이면 어느 항목인지까지: "속성(연락처)"
  const sub = (a: unknown, b: unknown) => {
    if (!Array.isArray(a) || !Array.isArray(b)) return '';
    const key = (x: unknown, i: number) => { const o = x as Record<string, unknown>; return String(o?.id ?? o?.key ?? i); };
    const bm = new Map(b.map((x, i) => [key(x, i), JSON.stringify(x)] as const));
    const names = a.filter((x, i) => bm.get(key(x, i)) !== JSON.stringify(x)).map(itemName).filter(Boolean);
    const removed = b.length - a.length;
    const list = [...names, ...(removed > 0 ? [`${removed}개 삭제`] : [])];
    return list.length ? `(${list.slice(0, 3).join(', ')}${list.length > 3 ? ` 외 ${list.length - 3}` : ''})` : '';
  };
  const parts = (a: Record<string, unknown>, b: Record<string, unknown>) => Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => `${PART_LABEL[k] ?? k}${sub(a[k], b[k])}`);
  if (Array.isArray(next) && Array.isArray(prev)) {
    const key = (x: unknown, i: number) => { const o = x as Record<string, unknown>; return String(o?.id ?? o?.role ?? o?.key ?? i); };
    const pm = new Map(prev.map((x, i) => [key(x, i), x] as const));
    const nm = new Map(next.map((x, i) => [key(x, i), x] as const));
    const out: string[] = [];
    for (const [k, n] of nm) {
      const p = pm.get(k);
      if (p === undefined) out.push(`${itemName(n) || k} 추가`);
      else if (JSON.stringify(n) !== JSON.stringify(p)) {
        const ps = typeof n === 'object' && n && typeof p === 'object' && p ? parts(n as Record<string, unknown>, p as Record<string, unknown>) : [];
        out.push([itemName(n) || k, ...ps].join(' · '));
      }
    }
    for (const [k, p] of pm) if (!nm.has(k)) out.push(`${itemName(p) || k} 삭제`);
    return out;
  }
  if (next && prev && typeof next === 'object' && typeof prev === 'object') return parts(next as Record<string, unknown>, prev as Record<string, unknown>);
  return [AREA_LABEL[area]];
}

export interface Snapshot {
  scenarios: Scenario[]; entities: Entity[]; policies: Policy[]; skills: Skill[]; screens: Screen[]; flows: Flow[];
  evals: EvalCase[]; permissions: PermissionRow[]; tokens: DesignTokens; patterns: string[]; components: DesignComponent[]; identity: Identity;
}

export type ReviewKind = 'scenario' | 'entity' | 'screen' | 'skill' | 'policy';
export interface PendingDraft { kind: ReviewKind; kindLabel: string; id: string; title: string; to: string }

/** "변경 저장" 한 번이 한 줄. 어떤 자산이 바뀌었는지 기록한다. */
export interface HistoryEntry { version: string; at: string; changed: string[]; /** 영역 안에서 바뀐 항목. "엔티티 · 담당자 · 속성" */ details?: string[]; by?: string }

interface ProjectState {
  version: string;
  dirty: boolean;
  saved: Snapshot;
  history: HistoryEntry[];
  /** 우측 미리보기가 보여줄 평가 케이스. 왼쪽에서 시나리오 · 스킬 · 화면을 고르면 정해진다. */
  previewCaseId: string | null;
  setPreviewCase: (id: string | null) => void;
  /** 화면 정의 페이지처럼 특정 화면을 그대로 보여 줘야 할 때. 없으면 케이스의 시나리오에 맞는 화면을 고른다 */
  previewScreenId: string | null;
  setPreviewScreen: (id: string | null) => void;
  scenarios: Scenario[];
  entities: Entity[];
  policies: Policy[];
  skills: Skill[];
  screens: Screen[];
  flows: Flow[];
  evals: EvalCase[];
  permissions: PermissionRow[];
  tokens: DesignTokens;
  patterns: string[];
  components: DesignComponent[];
  customerAssets: typeof customerAssets;
  projectName: string;
  identity: Identity;
  /** 베이스(아이덴티티)를 고칠 수 있는가. PM만. */
  canEditBase: boolean;
  updateIdentity: (fn: (i: Identity) => Identity) => void;
  /** 지금 이 솔루션을 보는 사람의 권한 */
  viewerRole: ViewerRole;
  setViewerRole: (r: ViewerRole) => void;
  /** 처리된 AI 제안 id → 결과 */
  resolved: Record<string, '추가' | '무시'>;
  /** 브라우저에 저장된 작업을 지우고 초기 데이터로 돌아간다 */
  resetProject: () => void;
  /** 저장 안 한 변경을 전부 버리고 마지막 확정본으로 되돌린다 */
  discardChanges: () => void;
  /** 검토 상태: 항목 확정(초록). 확정자는 현재 권한. */
  confirmItem: (kind: ReviewKind, id: string) => void;
  /** 에이전트 초안인데 아직 확정 안 된 항목. 헤더 알림 · 왼쪽 메뉴 점의 근거. */
  pendingDrafts: PendingDraft[];
  /** 저장 안 된 변경이 있는 영역 이름(베이스 · 엔티티 …). 반영 팝업이 보여준다 */
  changedAreas: string[];
  changedDetails: { area: string; items: string[] }[];
  /** 에이전트가 초안을 쓰는 중(시뮬레이션) */
  agentBusy: boolean;
  /** 에이전트가 화면 JSON을 (다시) 쓴다. 결과는 에이전트 초안(노란 점)으로 들어오고 저장 안 된 변경이 된다. */
  /** 베이스 항목 하나 확정: 그 항목에 확정자 · 날짜를 찍고 에이전트 초안 표시를 거둔 뒤 바로 저장한다 */
  confirmBase: (key: keyof Identity) => void;
  /** AI 컨텍스트를 읽고 베이스 표를 에이전트가 쓴다(PM) */
  draftBase: () => void;
  /** 베이스에 새로 들어온 업무 영역의 엔티티 · 시나리오 · 화면 초안을 에이전트가 쓴다 */
  draftDomains: (domains: string[]) => void;
  save: () => void;
  addUtterance: (scenarioId: string, text: string) => void;
  addEntityState: (entityId: string, key: string, label: string, after: string) => void;
  addSkillStep: (skillId: string, text: string, tagLabel: string) => void;
  updatePolicyApply: (policyId: string, key: 'agentNotice' | 'systemEnforce', value: boolean) => void;
  resolveSuggestion: (id: string, result: '추가' | '무시') => void;
  runEvals: (ids: string[]) => void;
  setEvalResult: (id: string, result: EvalCase['result']) => void;
  /** 범용 수정: 항목 하나를 함수로 바꾼다. 모두 dirty 처리. */
  updateEntity: (id: string, fn: (e: Entity) => Entity) => void;
  updatePolicy: (id: string, fn: (p: Policy) => Policy) => void;
  updateSkill: (id: string, fn: (s: Skill) => Skill) => void;
  updateScenario: (id: string, fn: (s: Scenario) => Scenario) => void;
  updateScreen: (id: string, fn: (s: Screen) => Screen) => void;
  updateFlow: (id: string, fn: (f: Flow) => Flow) => void;
  updateEval: (id: string, fn: (e: EvalCase) => EvalCase) => void;
  setPermissions: (fn: (rows: PermissionRow[]) => PermissionRow[]) => void;
  updateToken: (group: keyof DesignTokens, index: number, value: string) => void;
  setTokens: (fn: (t: DesignTokens) => DesignTokens) => void;
  updateComponent: (id: string, fn: (c: DesignComponent) => DesignComponent) => void;
  setComponents: (fn: (list: DesignComponent[]) => DesignComponent[]) => void;
  setPatterns: (fn: (p: string[]) => string[]) => void;
  markDirty: () => void;
}

export type ViewerRole = '기획 PL' | '디자인 PL' | '기획자' | '디자이너' | '검증자' | '고객';
export const VIEWER_ROLES: ViewerRole[] = ['기획 PL', '디자인 PL', '기획자', '디자이너', '검증자', '고객'];
/** 베이스를 고칠 수 있는 권한: 기획 PL만. 베이스는 기획 탭이라 디자인 PL은 읽기 전용. */
export const BASE_EDITORS: ViewerRole[] = ['기획 PL'];
/** 탭별 수정 권한. 기획 탭은 기획 쪽, 디자인 탭은 디자인 쪽, 빌드는 두 PL. 검증자는 평가 시나리오만, 고객은 전부 읽기 전용. */
export type EditTab = '기획' | '디자인' | '빌드';
export const TAB_EDITORS: Record<EditTab, ViewerRole[]> = { 기획: ['기획 PL', '기획자'], 디자인: ['디자인 PL', '디자이너'], 빌드: ['기획 PL', '디자인 PL'] };
export function tabOfPath(pathname: string): EditTab | null {
  if (pathname.startsWith('/design')) return '디자인';
  if (pathname.startsWith('/publish') || pathname.startsWith('/package')) return '빌드';
  if (pathname.startsWith('/plan') || pathname.startsWith('/page')) return '기획';
  return null;
}
export function canEditPath(role: ViewerRole, pathname: string): boolean {
  const tab = tabOfPath(pathname);
  if (!tab) return true;
  if (role === '검증자') return pathname.startsWith('/plan/evals');
  return TAB_EDITORS[tab].includes(role);
}
/** 테스트용 사용자. 나중에 로그인 아이디로 바뀐다. */
export const VIEWER_USERS: Record<ViewerRole, string> = { '기획 PL': '이민호', '디자인 PL': '정우진', 기획자: '김미정', 디자이너: '박서연', 검증자: '최준영', 고객: '고객' };
export const viewerLabel = (r: ViewerRole) => (r === '고객' ? '고객' : `${r} · ${VIEWER_USERS[r]}`);

const Ctx = createContext<ProjectState | null>(null);

function bump(version: string) {
  const [major, minor] = version.replace('v', '').split('.').map(Number);
  return `v${major}.${minor + 1}`;
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  // 브라우저 저장소에 남은 작업이 있으면 거기서 시작한다(서버가 생기기 전까지의 임시 보관).
  const persisted = useMemo(() => loadPersisted<Snapshot>(), []);
  // 저장본이 없으면 시드로 시작. 시드도 시나리오마다 스킬 · 평가가 있게 채운다
  const init = useMemo(() => persisted?.live ?? (ensureSkills({ scenarios: seedScenarios, skills: seedSkills, evals: seedEvals, entities: seedEntities }) as Partial<Snapshot> & Pick<Snapshot, 'scenarios' | 'skills' | 'evals' | 'entities'>), [persisted]);
  const [version, setVersion] = useState(persisted?.version ?? project.version);
  const [dirty, setDirty] = useState(persisted?.dirty ?? false);
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty;
  const [viewerRole, setViewerRoleState] = useState<ViewerRole>('기획자');
  const viewerRoleRef = useRef(viewerRole);
  viewerRoleRef.current = viewerRole;
  const [scenarios, setScenarios] = useState(init.scenarios);
  const [entities, setEntities] = useState(init.entities);
  const [policies, setPolicies] = useState(init?.policies ?? seedPolicies);
  const [skills, setSkills] = useState(init.skills);
  /* 화면은 자산이 아니라 조립 자리. 저장되는 건 자리(id · 영역 · 제목)뿐이고, A2UI JSON은 지금 자산으로 그때그때 조립한다 */
  const [screensRaw, setScreens] = useState<Screen[]>(() => (init?.screens ?? seedScreens).map(({ a2ui: _a, ...s }) => s));
  const [flows, setFlows] = useState(init?.flows ?? seedFlows);
  const [permissions, setPermissionsState] = useState(init?.permissions ?? seedPermissions);
  const [tokens, setTokensState] = useState(init?.tokens ?? seedTokens);
  const [patterns, setPatternsState] = useState(init?.patterns ?? seedPatterns);
  const [components, setComponentsState] = useState(init?.components ?? seedComponents);
  const [identity, setIdentity] = useState<Identity>(init?.identity ?? seedIdentity);
  const [evals, setEvals] = useState(init.evals);
  const [resolved, setResolved] = useState<Record<string, '추가' | '무시'>>(persisted?.resolved ?? {});

  const markDirty = useCallback(() => setDirty(true), []);

  const live = useMemo<Snapshot>(
    () => ({ scenarios, entities, policies, skills, screens: screensRaw, flows, evals, permissions, tokens, patterns, components, identity }),
    [scenarios, entities, policies, skills, screensRaw, flows, evals, permissions, tokens, patterns, components, identity],
  );
  /** 실시간 조립: 엔티티 · 스킬 · 정책이 바뀌면 미리보기 · 빌드가 바로 따라온다. 사람이 누르는 "다시 만들기"는 없다 */
  const screens = useMemo<Screen[]>(
    () => screensRaw.map((s) => (s.status === 'none' ? s : { ...s, a2ui: composeScreen(s, { entities, skills, scenarios, policies }) })),
    [screensRaw, entities, skills, scenarios, policies],
  );
  const [saved, setSaved] = useState<Snapshot>(persisted?.saved ?? live);
  const [history, setHistory] = useState<HistoryEntry[]>(persisted?.history ?? [{ version: project.version, at: '2026-12-11', changed: ['초기 원본'] }]);

  /* 되돌려서 원본과 같아지면 저장할 게 없다. */
  useEffect(() => {
    if (dirty && JSON.stringify(live) === JSON.stringify(saved)) setDirty(false);
  }, [dirty, live, saved]);

  /* 바뀔 때마다 브라우저 저장소에 쓴다(300ms 모아서). */
  useEffect(() => {
    const t = setTimeout(() => savePersisted<Snapshot>({ version, dirty, live, saved, history, resolved }), 300);
    return () => clearTimeout(t);
  }, [version, dirty, live, saved, history, resolved]);

  const resetProject = useCallback(() => {
    clearPersisted();
    window.location.reload();
  }, []);

  const discardChanges = useCallback(() => {
    const b = savedRef.current;
    setScenarios(b.scenarios); setEntities(b.entities); setPolicies(b.policies); setSkills(b.skills); setScreens(b.screens);
    setFlows(b.flows); setEvals(b.evals); setPermissionsState(b.permissions); setTokensState(b.tokens); setPatternsState(b.patterns);
    setComponentsState(b.components); setIdentity(b.identity); identityRef.current = b.identity;
    setDirty(false);
  }, []);

  /* ── 검토 상태 ── */
  const confirmItem = useCallback((kind: ReviewKind, id: string) => {
    const stamp = { confirmedBy: `${viewerRoleRef.current} ${VIEWER_USERS[viewerRoleRef.current]}`, confirmedAt: stampNow() };
    const mark = <T extends { id: string; review?: { origin: 'agent' | 'human' } }>(list: T[]) => list.map((x) => (x.id === id ? { ...x, review: { origin: x.review?.origin ?? 'human', ...stamp } } : x));
    if (kind === 'scenario') setScenarios(mark);
    if (kind === 'entity') setEntities(mark);
    if (kind === 'screen') setScreens(mark);
    if (kind === 'skill') setSkills(mark);
    if (kind === 'policy') setPolicies(mark);
    setDirty(true);
  }, []);

  const pendingDrafts = useMemo<PendingDraft[]>(() => [
    ...scenarios.filter((x) => reviewDot(x.review) === 'agent').map((x) => ({ kind: 'scenario' as const, kindLabel: '시나리오', id: x.id, title: x.title, to: `/plan/scenarios?select=${x.id}` })),
    ...entities.filter((x) => reviewDot(x.review) === 'agent').map((x) => ({ kind: 'entity' as const, kindLabel: '엔티티', id: x.id, title: x.name, to: `/plan/entities/${x.id}` })),
    ...skills.filter((x) => reviewDot(x.review) === 'agent').map((x) => ({ kind: 'skill' as const, kindLabel: '스킬', id: x.id, title: x.id, to: `/plan/skills/${x.id}` })),
    ...policies.filter((x) => reviewDot(x.review) === 'agent').map((x) => ({ kind: 'policy' as const, kindLabel: '정책', id: x.id, title: x.title, to: `/plan/policies/${x.id}` })),
  ], [scenarios, entities, skills, policies]);

  /* ── 에이전트 초안 작성(시뮬레이션: 1.2초 뒤 템플릿 초안이 들어온다) ── */
  const [agentBusy, setAgentBusy] = useState(false);
  const draftBase = useCallback(() => {
    setAgentBusy(true);
    setTimeout(() => {
      const { next } = draftIdentity(identityRef.current);
      updateIdentity(() => next);
      setAgentBusy(false);
    }, 1200);
  }, []);
  /** 에이전트 초안이 들어온 직후 한 번: 초안을 원본에 바로 넣고(저장 안 된 변경으로 남기지 않음) 이력을 남긴다 */
  const autoCommitRef = useRef<string | null>(null);
  const draftDomains = useCallback((domains: string[], opts?: { auto?: string; refresh?: boolean }) => {
    setAgentBusy(true);
    setTimeout(() => {
      if (opts?.auto) autoCommitRef.current = opts.auto;
      const drafts = domains.map((d) => draftDomain(d, identityRef.current, versionRef.current));
      /* refresh: 확정 안 된 에이전트 초안은 새 초안으로 바꾼다(사람이 확정한 것은 그대로) */
      const stale = (x: { review?: { origin?: string; confirmedAt?: string } }) => !!opts?.refresh && x.review?.origin === 'agent' && !x.review.confirmedAt;
      const merge = <T extends { id: string; review?: { origin?: string; confirmedAt?: string } }>(list: T[], add: T[]) => {
        let out = list;
        for (const x of add) {
          const cur = out.find((e) => e.id === x.id);
          if (!cur) out = [...out, x];
          else if (stale(cur)) out = out.map((e) => (e.id === x.id ? x : e));
        }
        return out;
      };
      setEntities((list) => {
        let out = list;
        for (const { entity } of drafts) out = out.some((e) => e.id === entity.id) ? out.map((e) => (e.id === entity.id && (!opts?.refresh || stale(e)) ? entity : e)) : [...out, entity];
        return out;
      });
      setScenarios((list) => {
        // 빈 자리표시자(발화 0 · 에이전트)는 치우고 초안으로 바꾼다
        const out = list.filter((s) => !(domains.includes(s.domain) && s.utterances.length === 0 && s.review?.origin === 'agent' && !s.review.confirmedAt));
        return merge(out, drafts.flatMap((d) => d.scenarios));
      });
      setScreens((list) => {
        const out = list.filter((s) => !(domains.includes(s.menu) && s.sections.length === 0 && s.review?.origin === 'agent' && !s.review.confirmedAt));
        return merge(out, drafts.flatMap((d) => d.screens));
      });
      setPolicies((list) => merge(list, drafts.flatMap((d) => d.policies)));
      setSkills((list) => merge(list, drafts.flatMap((d) => d.skills)));
      setEvals((list) => { let out = list; for (const { evals: es } of drafts) for (const x of es) if (!out.some((e) => e.id === x.id)) out = [...out, x]; return out; });
      setPermissionsState((rows) => fillPermissions(rows, identityRef.current.domains));
      if (!opts?.auto) setDirty(true);
      setAgentBusy(false);
    }, 1200);
  }, []);
  /**
   * 영역 지식이 생기기 전에 만든 초안(번호 · 제목 · 상태 · 담당자 · 마감일 템플릿)은 사람이 확정하지 않았으면 한 번 다시 쓴다.
   * 일정 · 수수료 · 정산이 전부 같은 화면이던 것을 그 업무에 맞는 항목으로 바꾸는 것.
   */
  const refreshedRef = useRef(false);
  useEffect(() => {
    if (refreshedRef.current || agentBusy) return;
    refreshedRef.current = true;
    const GENERIC = ['id', 'title', 'status', 'owner', 'dueDate', 'updatedAt'];
    const stale = entities.filter((e) => e.review?.origin === 'agent' && !e.review.confirmedAt && e.fields.length === GENERIC.length && e.fields.every((f, i) => f.id === GENERIC[i]) && identityRef.current.domains.includes(e.name));
    if (!stale.length) return;
    /* 편집 중(저장 안 된 변경)이면 자동 커밋하지 않고 그 변경과 같이 저장되게 둔다 */
    draftDomains(stale.map((e) => e.name), { refresh: true, auto: dirtyRef.current ? undefined : `에이전트가 영역 지식으로 초안 갱신: ${stale.map((e) => e.name).join(' · ')}` });
  }, [entities, agentBusy, draftDomains]);
  useEffect(() => {
    const note = autoCommitRef.current;
    if (!note) return;
    autoCommitRef.current = null;
    setSaved(live);
    setDirty(false);
    setHistory((h) => [{ version: versionRef.current, at: stampNow(), changed: [note], by: '에이전트' }, ...h]);
  }, [live]);
  const [previewCaseId, setPreviewCase] = useState<string | null>(null);
  const [previewScreenId, setPreviewScreen] = useState<string | null>(null);

  const changedAreas = useMemo(() => dirty ? (Object.keys(AREA_LABEL) as (keyof Snapshot)[]).filter((k) => JSON.stringify(live[k]) !== JSON.stringify(saved[k])).map((k) => AREA_LABEL[k]) : [], [dirty, live, saved]);
  /** 영역 안에서 무엇이 바뀌었는지: "담당자 · 속성 · 화면 표시 규칙" 같은 한 줄씩. 반영하기 팝업과 변경 이력이 보여준다. */
  const changedDetails = useMemo(() => dirty ? (Object.keys(AREA_LABEL) as (keyof Snapshot)[]).filter((k) => JSON.stringify(live[k]) !== JSON.stringify(saved[k])).map((k) => ({ area: AREA_LABEL[k], items: describeChange(k, live[k], saved[k]) })) : [], [dirty, live, saved]);

  /** 변경 저장: 지금 편집 중인 값을 원본으로 확정한다. 미리보기와 평가는 이 시점에 바뀐다. */
  const save = useCallback(() => {
    if (!dirty) return;
    const changed = changedAreas;
    const next = bump(version);
    setHistory((h) => [{ version: next, at: stampNow(), changed: changed.length ? changed : ['변경 없음'], details: changedDetails.flatMap((d) => d.items.map((i) => `${d.area} · ${i}`)), by: `${viewerRoleRef.current} ${VIEWER_USERS[viewerRoleRef.current]}` }, ...h]);
    const clean: Snapshot = live.identity.agentDraft ? { ...live, identity: { ...live.identity, agentDraft: undefined } } : live;
    if (clean !== live) { setIdentity(clean.identity); identityRef.current = clean.identity; }
    setSaved(clean);
    setVersion(next);
    setDirty(false);
    /* 베이스가 바뀌었으면 에이전트가 영향 범위의 초안을 자동으로 쓴다 */
    const addedDomains = clean.identity.domains.filter((d) => !saved.identity.domains.includes(d));
    const addedRoles = clean.identity.roles.filter((r) => !saved.identity.roles.includes(r));
    if (addedDomains.length || addedRoles.length) {
      const note = [addedDomains.length ? `영역 ${addedDomains.join(' · ')} 초안` : '', addedRoles.length ? `역할 ${addedRoles.join(' · ')} 권한` : ''].filter(Boolean).join(' · ');
      draftDomains(addedDomains, { auto: `에이전트 초안 · ${note}` });
    }
  }, [dirty, live, saved, version, draftDomains, changedAreas, changedDetails]);

  const confirmPendingRef = useRef(false);
  const confirmBase = useCallback((key: keyof Identity) => {
    const cur = identityRef.current;
    const at = stampNow();
    const by = `${viewerRoleRef.current} ${VIEWER_USERS[viewerRoleRef.current]}`;
    const fields = (cur.agentDraft?.fields ?? []).filter((k) => k !== key);
    const stamped: Identity = {
      ...cur, fixedAt: at, fixedBy: by,
      fieldReview: { ...cur.fieldReview, [key]: { origin: 'human', confirmedBy: by, confirmedAt: at } },
      agentDraft: cur.agentDraft && fields.length ? { ...cur.agentDraft, fields } : undefined,
    };
    identityRef.current = stamped;
    setIdentity(stamped);
    setDirty(true);
    confirmPendingRef.current = true;
  }, []);
  useEffect(() => {
    if (!confirmPendingRef.current || !dirty) return;
    confirmPendingRef.current = false;
    save();
  }, [dirty, live, save]);

  const addUtterance = useCallback((scenarioId: string, text: string) => {
    setScenarios((list) => list.map((s) => (s.id === scenarioId ? { ...s, utterances: [...s.utterances, text] } : s)));
    setDirty(true);
  }, []);

  const addEntityState = useCallback((entityId: string, key: string, label: string, after: string) => {
    setEntities((list) =>
      list.map((e) =>
        e.id === entityId && !e.states.some((s) => s.key === key)
          ? { ...e, states: [...e.states, { key, label, actions: [], after, from: e.states[0]?.key }] }
          : e,
      ),
    );
    setDirty(true);
  }, []);

  const addSkillStep = useCallback((skillId: string, text: string, tagLabel: string) => {
    setSkills((list) => list.map((s) => (s.id === skillId ? { ...s, steps: [...s.steps, { text, tagLabel }] } : s)));
    setDirty(true);
  }, []);

  const updatePolicyApply = useCallback((policyId: string, key: 'agentNotice' | 'systemEnforce', value: boolean) => {
    setPolicies((list) => list.map((p) => (p.id === policyId ? { ...p, apply: { ...p.apply, [key]: value } } : p)));
    setDirty(true);
  }, []);

  const resolveSuggestion = useCallback((id: string, result: '추가' | '무시') => {
    setResolved((r) => ({ ...r, [id]: result }));
  }, []);

  const setEvalResult = useCallback((id: string, result: EvalCase['result']) => {
    setEvals((list) => list.map((e) => (e.id === id ? { ...e, result } : e)));
  }, []);

  function byId<T extends { id: string }>(set: React.Dispatch<React.SetStateAction<T[]>>) {
    return (id: string, fn: (x: T) => T) => { set((list) => list.map((x) => (x.id === id ? fn(x) : x))); setDirty(true); };
  }
  const updateEntity = useCallback(byId<Entity>(setEntities), []);
  const updatePolicy = useCallback(byId<Policy>(setPolicies), []);
  const updateSkill = useCallback(byId<Skill>(setSkills), []);
  const updateScenario = useCallback(byId<Scenario>(setScenarios), []);
  const updateScreen = useCallback(byId<Screen>(setScreens), []);
  const updateFlow = useCallback(byId<Flow>(setFlows), []);
  const updateEval = useCallback(byId<EvalCase>(setEvals), []);
  const setPermissions = useCallback((fn: (rows: PermissionRow[]) => PermissionRow[]) => { setPermissionsState(fn); setDirty(true); }, []);
  const updateToken = useCallback((group: keyof DesignTokens, index: number, value: string) => {
    setTokensState((t) => ({ ...t, [group]: t[group].map((tk, i) => (i === index ? { ...tk, value } : tk)) }));
    setDirty(true);
  }, []);
  /** 베이스 수정. 업무 영역 · 역할이 바뀌면 엔티티 · 시나리오 · 화면 · 권한이 따라 바뀐다(cascade.ts). */
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const versionRef = useRef(version);
  versionRef.current = version;
  const updateIdentity = useCallback((fn: (i: Identity) => Identity) => {
    const prev = identityRef.current;
    const next = fn(prev);
    identityRef.current = next;
    setIdentity(next);
    setEntities((list) => cascadeEntities(list, prev, next, versionRef.current));
    setScenarios((list) => cascadeScenarios(list, prev, next));
    setScreens((list) => cascadeScreens(list, prev, next));
    setPermissionsState((list) => cascadePermissions(list, prev, next));
    setDirty(true);
  }, []);
  const canEditBase = BASE_EDITORS.includes(viewerRole);

  /** PL이 베이스를 고치다 저장 없이 권한을 넘기면 그 변경은 버린다. 베이스가 만든 초안(영역 · 역할)도 같이 걷는다. */
  const setViewerRole = useCallback((r: ViewerRole) => {
    const leavingPm = BASE_EDITORS.includes(viewerRoleRef.current) && !BASE_EDITORS.includes(r);
    setViewerRoleState(r);
    if (!leavingPm) return;
    const cur = identityRef.current;
    const base = savedRef.current.identity;
    if (JSON.stringify(cur) === JSON.stringify(base)) return;
    const addedDomains = cur.domains.filter((d) => !base.domains.includes(d));
    const addedRoles = cur.roles.filter((x) => !base.roles.includes(x));
    const unconfirmedAgent = (x: { review?: { origin: 'agent' | 'human'; confirmedAt?: string } }) => x.review?.origin === 'agent' && !x.review.confirmedAt;
    setEntities((list) => list.filter((e) => !(addedDomains.includes(e.name) && unconfirmedAgent(e))).map((e) => (e.status === '베이스 제외' && base.domains.includes(e.name) ? { ...e, status: '초안' } : e)));
    setScenarios((list) => list.filter((x) => !(addedDomains.includes(x.domain) && unconfirmedAgent(x))));
    setScreens((list) => list.filter((x) => !(addedDomains.includes(x.menu) && unconfirmedAgent(x))));
    setPermissionsState((list) => list.filter((p) => !(addedRoles.includes(p.role) && !p.view && !p.act && !p.approve)));
    identityRef.current = base;
    setIdentity(base);
  }, []);
  const setTokens = useCallback((fn: (t: DesignTokens) => DesignTokens) => { setTokensState(fn); setDirty(true); }, []);
  const updateComponent = useCallback(byId<DesignComponent>(setComponentsState), []);
  const setComponents = useCallback((fn: (list: DesignComponent[]) => DesignComponent[]) => { setComponentsState(fn); setDirty(true); }, []);
  const setPatterns = useCallback((fn: (p: string[]) => string[]) => { setPatternsState(fn); setDirty(true); }, []);

  const runEvals = useCallback((ids: string[]) => {
    setEvals((list) =>
      list.map((e) => {
        if (!ids.includes(e.id)) return e;
        // 데모: 빈 상태 처리(EV-05)는 스킬에 빈 상태 단계가 없으면 실패로 본다.
        const skill = saved.skills.find((s) => s.scenarioId === e.scenarioId);
        const hasEmptyStep = skill?.steps.some((st) => st.text.includes('0건') || st.text.includes('빈 상태'));
        const result: EvalCase['result'] = e.id === 'EV-05' && !hasEmptyStep ? '실패' : '통과';
        return { ...e, result };
      }),
    );
  }, [saved]);

  const value = useMemo<ProjectState>(
    () => ({
      version, dirty, saved, history, previewCaseId, setPreviewCase, previewScreenId, setPreviewScreen, scenarios, entities, policies, skills, screens, flows, evals, permissions, tokens, patterns, components, customerAssets,
      projectName: identity.name ?? project.name, identity, canEditBase, updateIdentity, viewerRole, setViewerRole, resolved, resetProject, discardChanges, confirmItem, pendingDrafts, changedAreas, agentBusy, confirmBase, draftDomains, draftBase, changedDetails,
      save, addUtterance, addEntityState, addSkillStep, updatePolicyApply, resolveSuggestion, runEvals, setEvalResult, markDirty,
      updateEntity, updatePolicy, updateSkill, updateScenario, updateScreen, updateFlow, updateEval, setPermissions, updateToken, setTokens, updateComponent, setComponents, setPatterns,
    }),
    [version, dirty, saved, history, previewCaseId, previewScreenId, viewerRole, identity, canEditBase, updateIdentity, setViewerRole, resetProject, discardChanges, confirmItem, pendingDrafts, changedAreas, changedDetails, agentBusy, confirmBase, draftDomains, draftBase, scenarios, entities, policies, skills, screens, flows, evals, permissions, tokens, patterns, components, resolved, save, addUtterance, addEntityState, addSkillStep, updatePolicyApply, resolveSuggestion, runEvals, setEvalResult, markDirty, updateEntity, updatePolicy, updateSkill, updateScenario, updateScreen, updateFlow, updateEval, setPermissions, updateToken, setTokens, updateComponent, setComponents, setPatterns],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProject() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useProject must be used inside ProjectProvider');
  return ctx;
}
