import { useEffect, useMemo } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { PREVIEW_CASES } from '../../a2ui/messages';
import { LivePreview } from '../../components/LivePreview';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { AiPanel, ConfirmControl, Field, FieldArea, FieldSelect, LinkList, PageDetail, PageHead, SectionHead } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Policy } from '../../data/project';
import { AssetList, DetailNav, reviewStatus } from '../../components/AssetList';

export default function PolicyPage() {
  const { id } = useParams();
  const { policies, entities, identity, skills, scenarios, evals, setPreviewCase, updatePolicyApply, updatePolicy, confirmItem } = useProject();
  /* 우측 미리보기: 이 정책을 참조하는 스킬의 시나리오 발화. 정책의 적용 방식(에이전트 안내)을 바꾸면 안내 줄이 바로 생기고 없어진다 */
  const previewId = useMemo(() => {
    const p = policies.find((x) => x.id === id);
    if (!p) return null;
    const skill = skills.find((k) => p.skills.includes(k.id) || k.policies.includes(p.id));
    const sid = skill?.scenarioId;
    if (!sid) return null;
    return evals.find((e) => e.scenarioId === sid && PREVIEW_CASES.some((c) => c.id === e.id))?.id ?? evals.find((e) => e.scenarioId === sid)?.id ?? sid;
  }, [id, policies, skills, evals]);
  useEffect(() => { if (id) setPreviewCase(previewId); }, [id, previewId, setPreviewCase]);
  /* 정책의 영역: ID 가운데 토막(POL-APPROVAL-001 → ENT-APPROVAL)의 엔티티 이름 */
  const groupOf = (p: Policy) => entities.find((e) => e.id === `ENT-${p.id.split('-')[1]}`)?.name ?? '기타';

  if (!id) {
    return (
      <Workspace side={<TaskPlanSide />} aside={<LivePreview empty={{ title: '항목을 고르면 그 화면이 여기 뜹니다' }} />}>
        <PageHead title="정책 카드" meta={`정책 카드 ${policies.length}`} />
        <AssetList
          storageKey="policies"
          groupOrder={identity.domains}
          rows={policies.map((p) => ({ id: p.id, title: <strong>{p.title}</strong>, text: `${p.title} ${p.condition.subject} ${p.condition.field} ${p.action}`, group: groupOf(p), status: reviewStatus(p.review), review: p.review, to: `/plan/policies/${p.id}`, meta: `${p.condition.subject} ${p.condition.field} ${p.condition.op} ${p.condition.value} → ${p.action}` }))}
          metaLabel="조건 → 행동"
        />
      </Workspace>
    );
  }
  const policy = policies.find((p) => p.id === id);
  if (!policy) return <Navigate to="/plan/policies" replace />;

  const patch = (fn: (p: Policy) => Policy) => updatePolicy(policy.id, fn);
  const setRow = (i: number, key: 'amount' | 'budget' | 'result', v: string) => patch((p) => ({ ...p, decisionTable: p.decisionTable.map((r, j) => (j === i ? { ...r, [key]: v } : r)) }));

  return (
    <Workspace
      side={<TaskPlanSide />}
      aside={<LivePreview empty={{ title: '이 정책을 참조하는 스킬이 없어 보여줄 화면이 없습니다', note: '업무 스킬의 참조 정책에 이 카드를 넣으면 그 스킬의 화면이 여기 뜹니다.' }} />}
    >
      <DetailNav list={{ to: '/plan/policies', label: '정책 카드' }} storageKey="policies" crumbs={[groupOf(policy), policy.title]} ids={policies.map((p) => p.id)} current={policy.id} toOf={(x) => `/plan/policies/${x}`} />
      <PageHead
        eyebrow={<span className="edit-row" style={{ marginBottom: 0 }}><span className="fixed">{policy.id} · {policy.version} · 소유:</span><Field size="sm" width={120} value={policy.owner} onChange={(v) => patch((p) => ({ ...p, owner: v }))} /></span>}
        title={<><Field size="title" value={policy.title} onChange={(v) => patch((p) => ({ ...p, title: v }))} /> <ConfirmControl review={policy.review} onConfirm={() => confirmItem('policy', policy.id)} /></>}
      />

      <div className="panel">
        <h3>조건</h3>
        <div className="inline-form" style={{ marginBottom: 24 }}>
          <Field width={90} value={policy.condition.subject} onChange={(v) => patch((p) => ({ ...p, condition: { ...p.condition, subject: v } }))} />
          <FieldSelect value={policy.condition.field} options={['금액', '요청자', '마감일', '예산 코드', '결재선', '상태']} onChange={(v) => patch((p) => ({ ...p, condition: { ...p.condition, field: v } }))} />
          <span>이</span>
          <FieldSelect value={policy.condition.op} options={['초과', '이상', '이하', '미만', '이내', '같음', '포함', '부재']} onChange={(v) => patch((p) => ({ ...p, condition: { ...p.condition, op: v } }))} />
          <Field width={180} value={policy.condition.value} onChange={(v) => patch((p) => ({ ...p, condition: { ...p.condition, value: v } }))} />
          <span>일 때</span>
        </div>
        <h3>행동</h3>
        <div style={{ marginBottom: 24 }}><FieldArea value={policy.action} rows={2} onChange={(v) => patch((p) => ({ ...p, action: v }))} /></div>
        <h3>예외</h3>
        <FieldArea value={policy.exception} rows={2} onChange={(v) => patch((p) => ({ ...p, exception: v }))} />
      </div>

      <div className="panel">
        <h3>적용 방식</h3>
        <label className="checkline">
          <input type="checkbox" checked={policy.apply.agentNotice} onChange={(e) => updatePolicyApply(policy.id, 'agentNotice', e.target.checked)} />
          <span>에이전트 안내: 상신 전에 조건에 해당한다고 알림</span>
        </label>
        <label className="checkline">
          <input type="checkbox" checked={policy.apply.systemEnforce} onChange={(e) => updatePolicyApply(policy.id, 'systemEnforce', e.target.checked)} />
          <span>시스템 강제: 조건을 어기면 API가 거부 (개발 확인 필요)</span>
        </label>
      </div>

      <SectionHead title="의사결정표" />
      <table className="table">
        <thead><tr><th>{policy.id.startsWith('POL-APPROVAL-004') ? '금액' : policy.id === 'POL-APPROVAL-002' ? '요청자' : policy.id === 'POL-APPROVAL-003' ? '마감' : '금액'}</th><th>{policy.id === 'POL-APPROVAL-001' ? '예산 코드' : '조건'}</th><th>결과</th></tr></thead>
        <tbody>
          {policy.decisionTable.map((r, i) => (
            <tr key={i}>
              <td><Field value={r.amount} onChange={(v) => setRow(i, 'amount', v)} /></td>
              <td><Field value={r.budget} onChange={(v) => setRow(i, 'budget', v)} /></td>
              <td style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <Field value={r.result} onChange={(v) => setRow(i, 'result', v)} />
                <button type="button" className="row-del" aria-label="삭제" onClick={() => patch((p) => ({ ...p, decisionTable: p.decisionTable.filter((_, j) => j !== i) }))}>×</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 8 }}><button type="button" className="strip-add" onClick={() => patch((p) => ({ ...p, decisionTable: [...p.decisionTable, { amount: '', budget: '', result: '' }] }))}>+ 행 추가</button></div>

      {policy.aiCheck && (
        <AiPanel floating key={policy.id} eyebrow={policy.aiCheck.title} message={policy.aiCheck.message} link={{ to: `/plan/policies/${policy.aiCheck.link}`, label: '두 정책 나란히 보기' }} />
      )}
      <PageDetail>
        <h4>출처</h4>
        <div>{policy.source}</div>
        <h4>이 정책을 쓰는 스킬</h4>
        <LinkList items={policy.skills.map((s) => ({ to: `/plan/skills/${s}`, label: s, mono: true }))} />
        <h4>화면에 미치는 영향</h4>
        <div>{policy.screenEffect}</div>
        <h4>변경 이력</h4>
        {policy.history.map((h) => (
          <div key={h.version} style={{ marginBottom: 4 }}>{h.version} {h.note} · {h.date}</div>
        ))}
      </PageDetail>
    </Workspace>
  );
}
