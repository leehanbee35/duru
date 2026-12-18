/**
 * 브라우저 저장소(localStorage) 자동 저장.
 * 서버가 생기기 전까지의 임시 보관. 나중에 서버 API로 바꿀 때 이 파일의 load/save만 교체하면 된다.
 * - 함수 값(엔티티 aiSuggestion.apply)은 JSON에 남지 않으므로 복원 시 시드에서 다시 붙인다.
 */
import { commonEntities, designComponents as seedComponents, designTokens as seedTokens, entities as seedEntities, identity as seedIdentity } from '../data/project';
import type { Entity, Screen } from '../data/project';
import { ensureSkills } from '../agent/draftSkill';

export const STORAGE_KEY = 'duru:project:v1';

export interface PersistedState<Snapshot> {
  schema: 1;
  savedAt: string;
  version: string;
  dirty: boolean;
  live: Snapshot;
  saved: Snapshot;
  history: { version: string; at: string; changed: string[] }[];
  resolved: Record<string, '추가' | '무시'>;
}

function rehydrateEntities(list: Entity[]): Entity[] {
  // 공통 엔티티가 생기기 전 저장본이면 시드의 공통 엔티티를 붙인다
  // 공통 엔티티는 시드 순서(담당자 · 조직 · 첨부 · 코멘트 · 이력 · 코드값)로 뒤에 모은다
  const own = list.filter((e) => !commonEntities.some((c) => c.id === e.id));
  const common = commonEntities.map((c) => list.find((e) => e.id === c.id) ?? c);
  return [...own, ...common].map((e) => {
    const seed = seedEntities.find((s) => s.id === e.id);
    // JSON을 거치면 apply 함수가 빠진다. 제안이 남아 있으면 시드의 함수를 다시 붙이고, 시드에 없으면 제안을 버린다.
    const aiSuggestion = e.aiSuggestion && seed?.aiSuggestion && seed.aiSuggestion.id === e.aiSuggestion.id ? seed.aiSuggestion : undefined;
    // 공통 엔티티는 확정 전까지 에이전트 초안(노란 점)이고, 시드가 바뀌면(이름 · 항목 쪼개기 등) 시드로 갈아끼운다
    if (seed?.common && !e.review?.confirmedAt) return { ...seed };
    return { ...e, aiSuggestion, review: e.review };
  });
}

/** 조립 결과(a2ui)는 저장하지 않는다. 자산으로 그때그때 조립하므로 옛 저장본에 남은 건 버린다 */
function rehydrateScreens(list: Screen[]): Screen[] {
  return list.map(({ a2ui: _a, ...s }) => s);
}

export function loadPersisted<S extends { entities: Entity[]; screens: Screen[]; identity: { name?: string; contexts?: unknown[] } }>(): PersistedState<S> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as PersistedState<S>;
    if (data.schema !== 1 || !data.live || !data.saved) return null;
    data.live = { ...data.live, entities: rehydrateEntities(data.live.entities), screens: rehydrateScreens(data.live.screens ?? []) };
    data.saved = { ...data.saved, entities: rehydrateEntities(data.saved.entities), screens: rehydrateScreens(data.saved.screens ?? []) };
    // 스킬 · 평가 없는 시나리오는 에이전트가 채운다 (live · saved 둘 다 → 저장 안 된 변경으로 안 잡힘)
    data.live = ensureSkills(data.live as unknown as Parameters<typeof ensureSkills>[0]) as unknown as S;
    data.saved = ensureSkills(data.saved as unknown as Parameters<typeof ensureSkills>[0]) as unknown as S;
    // 예전 저장본엔 프로젝트명이 없을 수 있다.
    for (const snap of [data.live, data.saved]) {
      // 런타임 CSS가 쓰는 토큰이 생기기 전 저장본: 시드에 있는 토큰을 이름 기준으로 채운다(값은 사용자가 고친 것 유지)
      const tk = (snap as unknown as { tokens?: Record<string, { name: string }[]> }).tokens;
      if (tk) for (const g of Object.keys(seedTokens) as (keyof typeof seedTokens)[]) { const list = tk[g] ?? []; tk[g] = [...list, ...seedTokens[g].filter((s) => !list.some((x) => x.name === s.name))]; }
      if (!snap.identity.name) snap.identity = { ...snap.identity, name: seedIdentity.name };
      // 카탈로그에 새 공통 컴포넌트(입력 폼 등)가 생겼으면 디자인 컴포넌트 목록에도 붙인다
      const cmp = (snap as unknown as { components?: { key: string }[] }).components;
      if (cmp) (snap as unknown as { components: unknown[] }).components = [...cmp, ...seedComponents.filter((s) => !cmp.some((x) => x.key === s.key))];
      // 이름이 바뀐 공통 컴포넌트: "빈 상태" → "데이터 없음"
      for (const c of (cmp ?? []) as { key: string; name: string }[]) if (c.key === 'EmptyState' && c.name === '빈 상태') c.name = '데이터 없음';
      // 항목별 확정이 생기기 전 저장본: 베이스 전체 확정자 · 날짜를 모든 항목에 옮긴다
      const idn = snap.identity as { fieldReview?: Record<string, unknown>; fixedBy?: string; fixedAt?: string; agentDraft?: { fields: string[] } };
      const drafted = new Set(idn.agentDraft?.fields ?? []);
      const fr = { ...(idn.fieldReview ?? {}) };
      for (const k of Object.keys(seedIdentity.fieldReview ?? {})) if (!fr[k] && !drafted.has(k)) fr[k] = { origin: 'human', confirmedBy: idn.fixedBy, confirmedAt: idn.fixedAt };
      idn.fieldReview = fr;
      // 첨부 파일 형태(size · mime)가 아닌 옛 저장본이면 예시 자료로 되돌린다.
      const ctx = snap.identity.contexts;
      if (!Array.isArray(ctx) || ctx.some((c) => typeof (c as { size?: unknown }).size !== 'number' || 'source' in (c as object))) snap.identity = { ...snap.identity, contexts: seedIdentity.contexts };
      else snap.identity = { ...snap.identity, contexts: (ctx as { id: string; analyzedAt?: string; sample?: boolean }[]).map((c) => c.sample && !c.analyzedAt ? { ...c, analyzedAt: seedIdentity.contexts?.find((x) => x.id === c.id)?.analyzedAt ?? c.analyzedAt } : c) };
    }
    return data;
  } catch {
    return null;
  }
}

export function savePersisted<S>(state: Omit<PersistedState<S>, 'schema' | 'savedAt'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schema: 1, savedAt: new Date().toISOString(), ...state }));
  } catch {
    /* 저장소가 가득 찼거나 비공개 모드. 조용히 넘어간다. */
  }
}

export function clearPersisted() {
  localStorage.removeItem(STORAGE_KEY);
}
