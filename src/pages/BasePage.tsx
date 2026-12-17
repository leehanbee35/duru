import { TaskPlanSide, Workspace } from '../components/Layout';
import { IdentityBlock, IdentityStatement } from '../components/IdentityBlock';
import { ContextBlock } from '../components/ContextBlock';
import { Field, PageDetail, PageHead, Pill } from '../components/ui';
import { useProject } from '../store/ProjectContext';

export default function BasePage() {
  const { projectName, version, identity, entities, policies, skills, evals, scenarios, canEditBase, viewerRole, updateIdentity } = useProject();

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
            <span className="k">마지막 확정</span>
            <span>{identity.fixedAt}</span><span>{identity.fixedBy}</span>
            <span className="legend">항목별 확정은 위 베이스 표의 "상태" 열에서 해요.</span>
          </div>
        </div>
      </PageDetail>
    </Workspace>
  );
}
