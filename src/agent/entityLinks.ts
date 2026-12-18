import type { Entity, Policy, Scenario, Skill } from '../data/project';

/**
 * 엔티티 ↔ 스킬 · 정책 연결은 저장하지 않고 그때그때 집계한다.
 * 스킬은 시나리오를 통해 엔티티에 붙고(scenario.entityId), 정책은 스킬을 통해 붙는다(skill.policies · policy.skills).
 * 그래서 시나리오나 스킬을 고치면 엔티티 상세 · 패키지가 바로 따라온다.
 */
export function skillsOfEntity(entity: Pick<Entity, 'id'>, scenarios: Scenario[], skills: Skill[]): Skill[] {
  const ids = new Set(scenarios.filter((s) => s.entityId === entity.id).map((s) => s.skillId).filter(Boolean));
  return skills.filter((k) => ids.has(k.id) || scenarios.some((s) => s.id === k.scenarioId && s.entityId === entity.id));
}

export function policiesOfEntity(entity: Pick<Entity, 'id'>, scenarios: Scenario[], skills: Skill[], policies: Policy[]): Policy[] {
  const own = skillsOfEntity(entity, scenarios, skills);
  const ownIds = new Set(own.map((k) => k.id));
  const fromSkills = new Set(own.flatMap((k) => k.policies));
  return policies.filter((p) => fromSkills.has(p.id) || p.skills.some((id) => ownIds.has(id)));
}
