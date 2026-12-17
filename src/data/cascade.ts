/**
 * 베이스(아이덴티티)가 바뀌면 하위 자산이 따라 바뀐다.
 * - 핵심 업무 영역 추가 → 엔티티 · 시나리오 · 화면 초안이 생기고, 시나리오 맵 열 · 사이트맵 메뉴가 늘어난다
 * - 핵심 업무 영역 제거 → 그 영역의 엔티티는 지우지 않고 "베이스 제외"로 표시한다
 * - 내부 역할 추가 → 권한 매트릭스에 행이 생긴다
 * 모두 순수 함수. 스토어의 updateIdentity가 호출한다.
 */
import type { Entity, Identity, PermissionRow, Scenario, Screen } from './project';
import { IDENTITY_FIELDS } from './project';

export const EXCLUDED = '베이스 제외';

/** 한글 이름을 짧은 ID 조각으로. 같은 이름이면 같은 결과. */
export function codeOf(name: string) {
  let h = 0;
  for (const ch of name.trim()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h.toString(36).toUpperCase().slice(0, 4).padStart(4, '0');
}

export function diffList(prev: string[], next: string[]) {
  return { added: next.filter((x) => !prev.includes(x)), removed: prev.filter((x) => !next.includes(x)) };
}

export function entityStub(domain: string, version: string): Entity {
  return {
    id: `ENT-${codeOf(domain)}`,
    name: domain,
    status: '초안',
    fields: [],
    states: [],
    displayRules: [],
    history: [{ version, note: `베이스 핵심 업무 영역 "${domain}"에서 생성`, date: new Date().toISOString().slice(0, 10) }],
    component: { name: '미정' },
    skills: [],
    policies: [],
    review: { origin: 'agent' },
  };
}

export function scenarioStub(domain: string, entityId: string, roles: string[]): Scenario {
  return { id: `SCN-${codeOf(domain)}-001`, title: `${domain} 현황 조회`, domain, roles: roles.slice(0, 1), utterances: [], status: '초안', entityId, evalCount: 0, review: { origin: 'agent' } };
}

export function screenStub(domain: string, roles: string[]): Screen {
  return {
    id: `SCR-${codeOf(domain)}-001`, title: `${domain} 목록`, menu: domain, entities: [domain], status: 'none',
    purpose: '', entry: '', defaults: '', sections: [], events: [], states: [],
    outputs: { wireframe: '대기', design: '대기', publishing: '대기' }, roles: roles.slice(0, 1), policies: [], review: { origin: 'agent' },
  };
}

export function cascadeEntities(list: Entity[], prev: Identity, next: Identity, version: string): Entity[] {
  const { added, removed } = diffList(prev.domains, next.domains);
  let out = list.map((e) => (removed.includes(e.name) ? { ...e, status: EXCLUDED } : e));
  for (const d of added) {
    const existing = out.find((e) => e.name === d);
    if (existing) out = out.map((e) => (e === existing && e.status === EXCLUDED ? { ...e, status: '초안' } : e));
    else out = [...out, entityStub(d, version)];
  }
  return out;
}

export function cascadeScenarios(list: Scenario[], prev: Identity, next: Identity): Scenario[] {
  const { added } = diffList(prev.domains, next.domains);
  const out = [...list];
  for (const d of added) if (!out.some((s) => s.domain === d)) out.push(scenarioStub(d, `ENT-${codeOf(d)}`, next.roles));
  return out;
}

export function cascadeScreens(list: Screen[], prev: Identity, next: Identity): Screen[] {
  const { added } = diffList(prev.domains, next.domains);
  const out = [...list];
  for (const d of added) if (!out.some((s) => s.menu === d)) out.push(screenStub(d, next.roles));
  return out;
}

export function cascadePermissions(list: PermissionRow[], prev: Identity, next: Identity): PermissionRow[] {
  const { added } = diffList(prev.roles, next.roles);
  const out = [...list];
  for (const r of added) if (!out.some((p) => p.role === r)) out.push({ role: r, view: '', act: '', approve: '' });
  return out;
}

export interface ImpactLine { field: string; change: string; effects: string[]; where: { to: string; label: string }[] }

/** 저장 전 베이스 변경이 하위에 무엇을 바꾸는지 사람이 읽을 문장으로. */
export function identityImpact(saved: Identity, live: Identity): ImpactLine[] {
  const lines: ImpactLine[] = [];
  for (const f of IDENTITY_FIELDS) {
    const a = saved[f.key];
    const b = live[f.key];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    if (f.list) {
      const { added, removed } = diffList(a as string[], b as string[]);
      const change = [added.length ? `+ ${added.join(', ')}` : '', removed.length ? `− ${removed.join(', ')}` : ''].filter(Boolean).join('  ');
      const effects: string[] = [];
      if (f.key === 'domains') {
        for (const d of added) effects.push(`엔티티 "${d}" 초안, 시나리오 "${d} 현황 조회" 초안, 화면 "${d} 목록" 생성 · 시나리오 맵 열 · 사이트맵 메뉴 추가`);
        for (const d of removed) effects.push(`엔티티 "${d}"는 "${EXCLUDED}"로 표시 · 그 영역 시나리오 · 화면은 영역 없음으로 남음`);
      } else if (f.key === 'roles') {
        for (const r of added) effects.push(`권한 매트릭스에 "${r}" 행 추가 · 시나리오 맵 역할 필터 · 유저 플로우 선택지에 추가`);
        for (const r of removed) effects.push(`"${r}" 권한 행은 남고 베이스에 없는 역할로 표시`);
      } else {
        effects.push(f.effect);
      }
      lines.push({ field: f.label, change, effects, where: f.where });
    } else {
      lines.push({ field: f.label, change: `${a || '—'} → ${b || '—'}`, effects: [f.effect], where: f.where });
    }
  }
  const ca = saved.contexts ?? [];
  const cb = live.contexts ?? [];
  const addedCtx = cb.filter((x) => !ca.some((y) => y.id === x.id));
  const removedCtx = ca.filter((x) => !cb.some((y) => y.id === x.id));
  const editedCtx = cb.filter((x) => ca.some((y) => y.id === x.id && (y.content !== x.content || y.title !== x.title || y.kind !== x.kind)));
  if (addedCtx.length || removedCtx.length || editedCtx.length) {
    const change = [addedCtx.length ? `+ ${addedCtx.map((x) => x.title).join(', ')}` : '', removedCtx.length ? `− ${removedCtx.map((x) => x.title).join(', ')}` : '', editedCtx.length ? `✎ ${editedCtx.map((x) => x.title).join(', ')}` : ''].filter(Boolean).join('  ');
    lines.push({ field: 'AI 컨텍스트', change, effects: ['이후 에이전트 초안(엔티티 · 시나리오 · 화면 · 추천)이 이 자료를 근거로 씀. 이미 쓴 초안은 그대로'], where: [{ to: '/plan/scenarios', label: '시나리오 맵' }, { to: '/plan/entities', label: '엔티티' }] });
  }
  return lines;
}
