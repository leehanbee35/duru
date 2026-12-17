import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, ConfirmControl, Field, FieldArea, FieldSelect, ItemStrip, LinkList, PageDetail, PageHead, SectionHead, SourceModal, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Policy } from '../../data/project';
import { policyMarkdown } from '../../a2ui/source';

export default function PolicyPage() {
  const { id } = useParams();
  const { policies, updatePolicyApply, updatePolicy, confirmItem } = useProject();
  const [showSource, setShowSource] = useState(false);

  if (!id) return <Navigate to={`/plan/policies/${policies[0].id}`} replace />;
  const policy = policies.find((p) => p.id === id);
  if (!policy) return <Navigate to="/plan/policies" replace />;

  const patch = (fn: (p: Policy) => Policy) => updatePolicy(policy.id, fn);
  const setRow = (i: number, key: 'amount' | 'budget' | 'result', v: string) => patch((p) => ({ ...p, decisionTable: p.decisionTable.map((r, j) => (j === i ? { ...r, [key]: v } : r)) }));

  return (
    <Workspace
      side={<TaskPlanSide />}
    >
      <ItemStrip title="정책 카드" items={policies.map((p) => ({ to: `/plan/policies/${p.id}`, label: <><StatusDot review={p.review} /> {p.title}</>, sub: p.id }))} add="정책 카드" />
      <PageHead
        eyebrow={<span className="edit-row" style={{ marginBottom: 0 }}><span className="fixed">{policy.id} · {policy.version} · 소유:</span><Field size="sm" width={120} value={policy.owner} onChange={(v) => patch((p) => ({ ...p, owner: v }))} /></span>}
        title={<><Field size="title" value={policy.title} onChange={(v) => patch((p) => ({ ...p, title: v }))} /> <ConfirmControl review={policy.review} onConfirm={() => confirmItem('policy', policy.id)} /></>}
        actions={
          <>
            <Button view onClick={() => setShowSource(true)}>AI용 원본 보기</Button>
          </>
        }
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

      <SectionHead title="의사결정표 · 고객 공유용 보기" action={<Button>고객에게 보내기</Button>} />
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

      <SourceModal title={`AI용 원본 · ${policy.id}`} open={showSource} onClose={() => setShowSource(false)} sources={[{ label: 'Markdown', text: policyMarkdown(policy) }]} />
      <PageDetail>
        {policy.aiCheck && (
          <AiPanel eyebrow={policy.aiCheck.title} message={policy.aiCheck.message} link={{ to: `/plan/policies/${policy.aiCheck.link}`, label: '두 정책 나란히 보기' }} />
        )}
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
