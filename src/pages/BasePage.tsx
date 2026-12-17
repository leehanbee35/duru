import { TaskPlanSide, Workspace } from '../components/Layout';
import { IdentityBlock, IdentityStatement } from '../components/IdentityBlock';
import { ContextBlock } from '../components/ContextBlock';
import { Field, PageDetail, PageHead, Pill } from '../components/ui';
import { useProject } from '../store/ProjectContext';

export default function BasePage() {
  const { projectName, version, identity, entities, policies, skills, evals, scenarios, canEditBase, viewerRole, updateIdentity, history } = useProject();
  // 이 페이지(베이스)를 마지막으로 바꾼 사람 · 시각. 변경 이력에서 베이스가 포함된 가장 최근 항목. 없으면 확정 기록.
  const lastChange = history.find((h) => h.changed.some((c) => c.includes('베이스')));
  const lastBy = lastChange?.by ?? identity.fixedBy;
  const lastAt = lastChange?.at ?? identity.fixedAt;

  return (
    <Workspace side={<TaskPlanSide />} aside={null}>
      <PageHead
        title={canEditBase ? <Field size="title" value={projectName} onChange={(v) => updateIdentity((i) => ({ ...i, name: v }))} placeholder="프로젝트명" /> : projectName}
        meta={canEditBase ? <Pill>✏️ {viewerRole} · 수정 가능</Pill> : <Pill muted>🔒 수정 불가</Pill>}
      />

      <IdentityStatement />
      <ContextBlock />
      <IdentityBlock />


      <PageDetail>
        <div className="base-foot">
          <div className="base-foot-row">
            <span className="k">현재 원본</span>
            <strong>{version}</strong>
            <span>시나리오 {scenarios.length}</span><span>엔티티 {entities.length}</span><span>정책 {policies.length}</span><span>스킬 {skills.length}</span><span>평가 {evals.length}</span>
          </div>
          <div className="base-foot-row">
            <span className="k">마지막 변경</span>
            <span>{lastBy}</span><span>{lastAt}</span>{lastChange && <span className="legend">{lastChange.version} · {lastChange.changed.join(' · ')}</span>}
          </div>
        </div>
      </PageDetail>
    </Workspace>
  );
}
