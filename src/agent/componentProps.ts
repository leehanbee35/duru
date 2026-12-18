/**
 * 컴포넌트 프로퍼티는 손으로 적는 자산이 아니다.
 * - 이름: A2UI 카탈로그 스키마(런타임 코드)가 정한다.
 * - 출처: 조립 결과(화면 JSON)에서 어떤 값이 들어오는지 읽는다 → 엔티티 항목 · 표시 규칙(정책) · 상태 액션 · 이벤트 · 조립 시 지정.
 * 디자인 탭은 이 결과를 읽기 전용으로 보여 준다. prop을 늘리고 싶다면 엔티티 항목이나 카탈로그 코드를 고치는 게 맞다.
 */
import type { DesignComponent, Entity, Policy, Scenario, ScreenA2ui, Skill } from '../data/project';
import { CATALOG_PROPS } from '../runtime/catalog';
import { policiesOfEntity } from './entityLinks';

export interface PropInfo {
  name: string;
  /** 어디서 오는 값인지 한 줄 */
  source: string;
  /** 출처 페이지 */
  to?: string;
  /** 조립 결과가 실제로 넘기는 prop인지 */
  used: boolean;
  /** 카탈로그 스키마에 없는 prop (조립이 쓰는데 코드엔 없음) */
  unknown: boolean;
}

export interface PropContext {
  screens: { id: string; title: string; a2ui?: ScreenA2ui }[];
  entities: Entity[]; policies: Policy[]; scenarios: Scenario[]; skills: Skill[];
}

type Usage = { screens: Set<string>; paths: Set<string>; events: Set<string> };

const SKIP = new Set(['id', 'component', 'weight']);

export function propsOfComponent(c: Pick<DesignComponent, 'key' | 'entity'>, ctx: PropContext): PropInfo[] {
  const catalog = CATALOG_PROPS[c.key];
  const entity = ctx.entities.find((e) => e.id === c.entity);
  const entityPolicies = entity ? policiesOfEntity(entity, ctx.scenarios, ctx.skills, ctx.policies) : [];

  /* 조립 결과에서 이 컴포넌트에 넘기는 prop과 그 값의 형태를 모은다 */
  const used = new Map<string, Usage>();
  for (const s of ctx.screens) {
    for (const m of s.a2ui?.messages ?? []) {
      const comps = (m as { updateComponents?: { components?: Record<string, unknown>[] } }).updateComponents?.components ?? [];
      for (const comp of comps) {
        if (comp.component !== c.key) continue;
        for (const [k, v] of Object.entries(comp)) {
          if (SKIP.has(k)) continue;
          const u = used.get(k) ?? { screens: new Set(), paths: new Set(), events: new Set() };
          u.screens.add(s.title);
          if (v && typeof v === 'object') {
            const o = v as Record<string, unknown>;
            if (typeof o['@path'] === 'string') u.paths.add(o['@path']);
            const ev = (o.event as { name?: string } | undefined)?.name;
            if (ev) u.events.add(ev);
          }
          used.set(k, u);
        }
      }
    }
  }

  const describe = (name: string, u: Usage | undefined): { source: string; to?: string } => {
    const field = entity?.fields.find((f) => f.id === name);
    if (field) return { source: `엔티티 항목 · ${field.label}`, to: `/plan/entities/${entity!.id}` };
    if ((name === 'status' || name === 'state') && entity?.states.length) return { source: `엔티티 상태 · ${entity.states.map((st) => st.label).join(' · ')}`, to: `/plan/entities/${entity.id}` };
    if (/^on[A-Z]/.test(name)) return { source: u?.events.size ? `이벤트 · ${[...u.events].join(' · ')}` : '이벤트 · 조립 시 연결' };
    if (/^can[A-Z]/.test(name) && entity) {
      const want = /Withdraw|Cancel/i.test(name) ? /회수|취소|철회/ : /승인|반려|결정|처리/;
      const roles = [...new Set(entity.states.flatMap((st) => st.actions.filter((a) => want.test(a.label)).map((a) => a.role)))];
      return { source: `상태 액션 · ${roles.length ? roles.join(' · ') : '역할별'}`, to: `/plan/entities/${entity.id}` };
    }
    if (/Finance|Review|Soon|Due|Overdue|Urgent|Flag|needs|is[A-Z]/.test(name)) {
      const want = /Finance|Review/.test(name) ? /재무|금액|검토/ : /Soon|Due|Overdue|Urgent/.test(name) ? /마감|기한|임박/ : /./;
      const pol = entityPolicies.find((p) => want.test(p.title));
      if (pol) return { source: `표시 규칙 · ${pol.title}`, to: `/plan/policies/${pol.id}` };
      return entity ? { source: '표시 규칙', to: `/plan/entities/${entity.id}` } : { source: '표시 규칙' };
    }
    if (name === 'children' || name === 'child') return { source: '하위 컴포넌트' };
    if (u?.paths.size) return { source: `데이터 · ${[...u.paths].join(' · ')}` };
    if (u) return { source: '조립 시 지정' };
    return { source: catalog ? '카탈로그 · 아직 조립에 안 씀' : '조립 시 지정' };
  };

  const names = [...new Set([...(catalog ?? []), ...used.keys()])];
  return names.map((name) => {
    const u = used.get(name);
    return { name, used: !!u, unknown: !!catalog && !catalog.includes(name), ...describe(name, u) };
  });
}
