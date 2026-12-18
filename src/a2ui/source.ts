/**
 * "AI용 원본" 생성기.
 * 사람은 표·카드·다이어그램으로 일하고, 에이전트에게 주는 마크다운/JSON은 여기서 만든다.
 * (PPT: "마크다운은 뒤에서 자동 생성", "MD는 구조화된 데이터로 저장")
 */
import type { Entity, Policy, Skill, Screen, Scenario } from '../data/project';
import { policiesOfEntity, skillsOfEntity } from '../agent/entityLinks';

export function entityMarkdown(e: Entity, ctx: { scenarios: Scenario[]; skills: Skill[]; policies: Policy[] }): string {
  const skills = skillsOfEntity(e, ctx.scenarios, ctx.skills);
  const policies = policiesOfEntity(e, ctx.scenarios, ctx.skills, ctx.policies);
  const lines = [
    `# 엔티티 · ${e.name} (${e.id})`,
    '',
    '## 항목',
    '| id | 라벨 | 타입 | 필수 | 규칙 |',
    '|---|---|---|---|---|',
    ...e.fields.map((f) => `| ${f.id} | ${f.label} | ${f.type} | ${f.required ? '필수' : '선택'} | ${f.rule} |`),
    '',
    '## 상태와 행동',
    ...e.states.map((s) => {
      const acts = s.actions.map((a) => `${a.label} — ${a.role}`).join(', ');
      return `- **${s.label}** (\`${s.key}\`)${s.from ? ` ← ${s.from}` : ''}${acts ? `: ${acts}` : ''}${s.after ? ` · 이후: ${s.after}` : ''}`;
    }),
    '',
    '## 표시 규칙',
    ...e.displayRules.map((r) => `- ${r}`),
    '',
    '## 참조',
    `- 스킬: ${skills.map((k) => k.id).join(', ') || '없음'}`,
    `- 정책: ${policies.map((p) => p.id).join(', ') || '없음'}`,
  ];
  return lines.join('\n');
}

export function entityJson(e: Entity, ctx: { scenarios: Scenario[]; skills: Skill[]; policies: Policy[] }): string {
  return JSON.stringify(
    {
      id: e.id,
      name: e.name,
      fields: e.fields,
      states: e.states.map((s) => ({ key: s.key, label: s.label, actions: s.actions, after: s.after, from: s.from })),
      displayRules: e.displayRules,
      skills: skillsOfEntity(e, ctx.scenarios, ctx.skills).map((k) => k.id),
      policies: policiesOfEntity(e, ctx.scenarios, ctx.skills, ctx.policies).map((p) => p.id),
    },
    null,
    2,
  );
}

export function policyMarkdown(p: Policy): string {
  return [
    `# 정책 · ${p.title} (${p.id} ${p.version})`,
    `소유: ${p.owner} · 출처: ${p.source}`,
    '',
    '## 조건',
    `${p.condition.subject} ${p.condition.field}이(가) ${p.condition.value} ${p.condition.op}일 때`,
    '',
    '## 행동',
    p.action,
    '',
    '## 예외',
    p.exception,
    '',
    '## 적용 방식',
    `- 에이전트 안내: ${p.apply.agentNotice ? '예' : '아니요'}`,
    `- 시스템 강제: ${p.apply.systemEnforce ? '예' : '아니요'}`,
    '',
    '## 의사결정표',
    '| 금액 | 예산 코드 | 결과 |',
    '|---|---|---|',
    ...p.decisionTable.map((r) => `| ${r.amount} | ${r.budget} | ${r.strong ? `**${r.result}**` : r.result} |`),
    '',
    `## 화면에 미치는 영향`,
    p.screenEffect,
  ].join('\n');
}

export function skillMarkdown(s: Skill, scenario?: Scenario): string {
  return [
    `---`,
    `name: ${s.id}`,
    `description: ${s.when}`,
    `scenario: ${scenario?.title ?? s.scenarioId}`,
    `policies: [${s.policies.join(', ')}]`,
    `---`,
    '',
    `# ${s.id}`,
    '',
    '## 입력',
    ...s.inputs.map((i) => `- ${i}`),
    '',
    '## 절차',
    ...s.steps.map((st, i) => `${i + 1}. ${st.text}  _(${st.tagLabel}${st.tagValue ?? ''})_`),
    '',
    '## 확인이 필요한 지점',
    ...(s.checkpoints.length ? s.checkpoints.map((c) => `- ${c}`) : ['- 없음']),
    '',
    '## 하지 말 것',
    ...(s.donts.length ? s.donts.map((d) => `- ${d}`) : ['- 없음']),
  ].join('\n');
}

export function screenSpecMarkdown(sc: Screen): string {
  return [
    `# 화면 정의 · ${sc.title} (${sc.id})`,
    `메뉴: ${sc.menu} · 엔티티: ${sc.entities.join(', ')}`,
    '',
    `- 목적: ${sc.purpose}`,
    `- 진입 · 이동: ${sc.entry}`,
    `- 기본값: ${sc.defaults}`,
    '',
    '## 영역 구성',
    ...sc.sections.map((s, i) => `${i + 1}. **${s.name}** · ${s.component} · ${s.desc}`),
    '',
    '## 이벤트',
    '| 요소 | 이벤트 | 결과 | 정책 |',
    '|---|---|---|---|',
    ...sc.events.map((e) => `| ${e.element} | ${e.event} | ${e.result} | ${e.policy ?? ''} |`),
    '',
    '## 상태별 화면',
    ...sc.states.map((s) => `- ${s.label} · ${s.status}`),
  ].join('\n');
}

export function pretty(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}
