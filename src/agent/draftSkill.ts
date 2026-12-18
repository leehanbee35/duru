/**
 * 시나리오가 생기면 에이전트가 스킬과 평가 시나리오도 같이 쓴다.
 * 시나리오 맵을 그리면서 "스킬 아직 없음 · 평가 0개"가 남지 않게 하는 게 목적.
 * 서버가 생기면 draftSkillForScenario 속만 Claude API 호출로 바꾼다. 입력(시나리오 · 엔티티 · 역할)과 출력(스킬 · 평가)은 그대로.
 */
import type { Entity, EvalCase, Scenario, Skill } from '../data/project';
import { codeOf } from '../data/cascade';

type Kind = 'summary' | 'create' | 'decision' | 'history' | 'detail';

/** 제목 · 발화로 시나리오가 어떤 종류인지 짐작한다 */
function kindOf(s: Scenario): Kind {
  const t = `${s.title} ${s.utterances.join(' ')}`;
  if (/승인|반려|처리|완료|확정|지급/.test(t)) return 'decision';
  if (/등록|수정|상신|작성|올려|신청|추가|지정|위임|넘겨/.test(t)) return 'create';
  if (/이력|변경|기록|어디까지/.test(t)) return 'history';
  if (/현황|목록|정리|조회|있어\?|보여/.test(t)) return 'summary';
  return 'detail';
}

const KIND_SLUG: Record<Kind, string> = { summary: 'status-summary', create: 'register', decision: 'decision', history: 'history', detail: 'detail' };

export function draftSkillForScenario(s: Scenario, opts: { entity?: Entity; /** 새 스킬이 참조할 정책 */ policyIds?: string[]; existingIds: string[]; /** 같은 영역 스킬이 쓰는 접두어 (approval-…) */ slug?: string }): { skill: Skill; evals: EvalCase[] } {
  const kind = kindOf(s);
  const domain = s.domain;
  const slug = opts.slug ?? codeOf(domain).toLowerCase();
  let id = `${slug}-${KIND_SLUG[kind]}`;
  for (let n = 2; opts.existingIds.includes(id); n++) id = `${slug}-${KIND_SLUG[kind]}-${n}`;
  const role = s.roles[0] ?? '담당자';
  const u0 = s.utterances[0] ?? `${s.title} 해줘`;
  const u1 = s.utterances[1] ?? u0;
  const entityName = opts.entity?.name ?? domain;
  const policies = opts.policyIds ?? [];
  const agent = { origin: 'agent' as const };

  const stepsByKind: Record<Kind, Skill['steps']> = {
    summary: [
      { text: '권한 확인', tagLabel: `권한 · ${domain} 조회` },
      { text: `${domain} 목록 조회`, tagLabel: '도구 · ', tagValue: `${slug}.list` },
      { text: '마감 임박 순 정렬, 2일 이내 강조', tagLabel: `엔티티 · ${entityName} 표시 규칙` },
      { text: '화면 조립, 5건 넘으면 요약 숫자 먼저', tagLabel: '컴포넌트 · MetricCard, FilterBar, Card' },
    ],
    create: [
      { text: '권한 확인', tagLabel: `권한 · ${domain} 등록` },
      { text: '입력 폼 조립 · 입력 필수(*) 항목 먼저', tagLabel: `엔티티 · ${entityName} 속성` },
      { text: '입력 규칙으로 검사, 어긋나면 그 항목 옆에 안내', tagLabel: `엔티티 · ${entityName} 입력 규칙` },
      { text: '저장', tagLabel: '도구 · ', tagValue: `${slug}.save` },
      { text: '저장 결과를 상세로 보여 주기', tagLabel: '컴포넌트 · RecordCard' },
    ],
    decision: [
      { text: '권한 확인 · 본인 건은 처리 불가', tagLabel: `권한 · ${domain} 처리` },
      { text: `${domain} 상세 조회`, tagLabel: '도구 · ', tagValue: `${slug}.get` },
      { text: '처리 전 확인 패널 (되돌릴 수 없음 안내)', tagLabel: '컴포넌트 · ConfirmPanel' },
      { text: '상태 전이 · 이력 기록', tagLabel: `엔티티 · ${entityName} 상태 · 액션` },
    ],
    history: [
      { text: '권한 확인', tagLabel: `권한 · ${domain} 조회` },
      { text: `${domain} 처리 이력 조회`, tagLabel: '도구 · ', tagValue: `${slug}.history` },
      { text: '최근 순 정렬, 상태 바뀐 줄 강조', tagLabel: '엔티티 · 처리 이력 표시 규칙' },
      { text: '화면 조립', tagLabel: '컴포넌트 · Timeline, FieldList' },
    ],
    detail: [
      { text: '권한 확인', tagLabel: `권한 · ${domain} 조회` },
      { text: `${domain} 상세 조회`, tagLabel: '도구 · ', tagValue: `${slug}.get` },
      { text: '화면 조립', tagLabel: `엔티티 · ${entityName} 표시 규칙` },
    ],
  };
  const inputsByKind: Record<Kind, string[]> = {
    summary: ['기간 · 없으면 이번 주', '범위 · 없으면 내 담당'],
    create: [`${domain} 입력값 · 입력 필수(*) 항목`],
    decision: [`${domain} 번호`, '처리 결과 · 반려 시 사유'],
    history: [`${domain} 번호`],
    detail: [`${domain} 번호`],
  };
  const expectByKind: Record<Kind, [string, string]> = {
    summary: ['요약 숫자 + 목록 카드, 마감 임박 상단', 'EmptyState 하나, 요약 숫자 없음'],
    create: ['입력 폼, 필수 항목에 * 표시', '입력 규칙 어긋난 항목 옆에 안내, 저장 안 됨'],
    decision: ['확인 패널 후 처리, 상태 바뀜', '권한 없음 안내, 처리 버튼 없음'],
    history: ['최근 순 이력 목록', '이력 없음 안내'],
    detail: ['상세 카드, 표시 규칙대로 항목 배치', '권한 없음 안내'],
  };
  const condByKind: Record<Kind, [string, string]> = {
    summary: [`${role} · 대기 4건`, `${role} · 대기 0건`],
    create: [`${role} · 정상 입력`, `${role} · 필수 항목 비움`],
    decision: [`${role} · 처리 가능 건`, `${s.roles[1] ?? '다른 역할'} · 권한 없음`],
    history: [`${role} · 이력 3건`, `${role} · 이력 없음`],
    detail: [`${role} · 조회 가능 건`, `${s.roles[1] ?? '다른 역할'} · 권한 없음`],
  };

  const skill: Skill = {
    id, scenarioId: s.id,
    when: `사용자가 "${s.title}"을 요청할 때 (예: "${u0}")`,
    inputs: inputsByKind[kind],
    steps: stepsByKind[kind],
    policies,
    checkpoints: kind === 'decision' || kind === 'create' ? ['저장 · 처리 전 한 번 더 확인 (되돌릴 수 없음)'] : [],
    donts: [`다른 담당자의 ${domain}을 섞지 않는다`],
    evalCount: 2, lastRun: '실행 전', review: agent,
  };
  const code = codeOf(domain);
  const evals: EvalCase[] = [
    { id: `EV-${code}-${s.id.slice(-3)}-1`, scenarioId: s.id, utterance: u0, condition: condByKind[kind][0], expect: expectByKind[kind][0], result: '실행 전' },
    { id: `EV-${code}-${s.id.slice(-3)}-2`, scenarioId: s.id, utterance: u1, condition: condByKind[kind][1], expect: expectByKind[kind][1], result: '실행 전' },
  ];
  return { skill, evals };
}

/** 스킬이나 평가가 없는 시나리오를 에이전트가 채운다. 이미 있는 건 그대로. */
export function ensureSkills<T extends { scenarios: Scenario[]; skills: Skill[]; evals: EvalCase[]; entities: Entity[] }>(snap: T): T {
  let { scenarios, skills, evals } = snap;
  const { entities } = snap;
  let changed = false;
  // 영역에 사람이 읽을 접두어(approval-)가 있는데 에이전트 초안이 해시 접두어(ugvw-)로 들어갔으면 바꿔 단다 (확정 전 것만)
  for (const k of skills) {
    if (k.review?.confirmedAt) continue;
    const domain = scenarios.find((x) => x.id === k.scenarioId)?.domain;
    if (!domain) continue;
    const hash = codeOf(domain).toLowerCase();
    if (!k.id.startsWith(`${hash}-`)) continue;
    const sibling = skills.find((o) => o !== k && !o.id.startsWith(`${hash}-`) && scenarios.find((x) => x.id === o.scenarioId)?.domain === domain && o.id.includes('-'));
    if (!sibling) continue;
    let next = `${sibling.id.slice(0, sibling.id.indexOf('-'))}${k.id.slice(hash.length)}`;
    for (let n = 2; skills.some((o) => o.id === next); n++) next = `${sibling.id.slice(0, sibling.id.indexOf('-'))}${k.id.slice(hash.length)}-${n}`;
    const old = k.id;
    skills = skills.map((o) => (o.id === old ? { ...o, id: next } : o));
    scenarios = scenarios.map((x) => (x.skillId === old ? { ...x, skillId: next } : x));
    changed = true;
  }
  for (const s of scenarios) {
    const hasSkill = !!s.skillId && skills.some((k) => k.id === s.skillId);
    const hasEvals = evals.some((e) => e.scenarioId === s.id);
    if (hasSkill && hasEvals) continue;
    const entity = entities.find((e) => e.id === s.entityId) ?? entities.find((e) => e.name === s.domain);
    // 같은 영역에 이미 스킬이 있으면 그 접두어(approval-)를 따른다
    const sibling = skills.find((k) => scenarios.find((x) => x.id === k.scenarioId)?.domain === s.domain && k.id.includes('-'));
    const d = draftSkillForScenario(s, { entity, policyIds: sibling?.policies, existingIds: skills.map((k) => k.id), slug: sibling ? sibling.id.slice(0, sibling.id.indexOf('-')) : undefined });
    if (!hasSkill) {
      skills = [...skills, d.skill];
      scenarios = scenarios.map((x) => (x.id === s.id ? { ...x, skillId: d.skill.id } : x));
    }
    if (!hasEvals) evals = [...evals, ...d.evals];
    changed = true;
  }
  if (!changed) return snap;
  scenarios = scenarios.map((s) => ({ ...s, evalCount: evals.filter((e) => e.scenarioId === s.id).length }));
  return { ...snap, scenarios, skills, evals, entities };
}
