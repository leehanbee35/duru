import { TaskPlanSide, Workspace } from '../components/Layout';
import { IdentityBlock, IdentityStatement } from '../components/IdentityBlock';
import { ContextBlock } from '../components/ContextBlock';
import { Field, PageDetail, PageHead, Pill } from '../components/ui';
import { useProject } from '../store/ProjectContext';
import { diffList, identityImpact } from '../data/cascade';
import { Link } from 'react-router-dom';

export default function BasePage() {
  const { projectName, version, identity, entities, policies, skills, evals, scenarios, canEditBase, viewerRole, saved, updateIdentity } = useProject();
  // 새로 추가된 업무 영역 중 아직 에이전트 초안이 없는 것(엔티티 항목이 비어 있음)
  const addedDomains = diffList(saved.identity.domains, identity.domains).added.filter((d) => (entities.find((e) => e.name === d)?.fields.length ?? 0) === 0);
  const addedRoles = diffList(saved.identity.roles, identity.roles).added;
  const impact = identityImpact(saved.identity, identity);

  return (
    <Workspace side={<TaskPlanSide />} aside={null}>
      <PageHead
        title={canEditBase ? <Field size="title" value={projectName} onChange={(v) => updateIdentity((i) => ({ ...i, name: v }))} placeholder="프로젝트명" /> : projectName}
        meta={canEditBase ? <Pill>✏️ {viewerRole} · 수정 가능</Pill> : <Pill muted>🔒 수정 불가</Pill>}
      />

      {impact.length > 0 && canEditBase && (
        <div className="impact-panel">
          <div className="impact-head">
            <strong>저장 전 · 이 변경이 바꾸는 것</strong>
            <span className="chip-row">
            </span>
          </div>
          {(addedDomains.length > 0 || addedRoles.length > 0) && <div className="legend"><span className="dot agent" /> 저장하면 에이전트가 {addedDomains.length > 0 && <>새 영역 {addedDomains.length}개의 엔티티 · 시나리오 · 화면 · 정책 · 스킬 · 평가 초안</>}{addedDomains.length > 0 && addedRoles.length > 0 && '과 '}{addedRoles.length > 0 && <>새 역할 {addedRoles.length}개의 권한 행</>}을 써요. 헤더 "확정 대기"에서 확인해요.</div>}
          {impact.map((l) => (
            <div key={l.field} className="impact-row">
              <div className="k">{l.field}</div>
              <div className="v">
                <div className="change">{l.change}</div>
                <ul>{l.effects.map((e) => <li key={e}>{e}</li>)}</ul>
                <div className="where">{l.where.map((w) => <Link key={w.to} to={w.to}>{w.label}</Link>)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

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
            <span className="k">확정</span>
            {canEditBase ? (
              <>
                <Field size="sm" width={140} type="date" value={identity.fixedAt} onChange={(v) => updateIdentity((i) => ({ ...i, fixedAt: v }))} />
                <Field size="sm" width={120} value={identity.fixedBy} onChange={(v) => updateIdentity((i) => ({ ...i, fixedBy: v }))} placeholder="확정한 사람" />
              </>
            ) : (
              <><span>{identity.fixedAt}</span><span>{identity.fixedBy}</span></>
            )}
          </div>
        </div>
      </PageDetail>
    </Workspace>
  );
}
