import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../../components/Layout';
import { AiPanel, Button, LinkList, PageHead, SectionHead, SourceModal } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import { policyMarkdown } from '../../a2ui/source';

export default function PolicyPage() {
  const { id } = useParams();
  const { policies, updatePolicyApply, save, dirty } = useProject();
  const [showSource, setShowSource] = useState(false);

  if (!id) return <Navigate to={`/plan/policies/${policies[0].id}`} replace />;
  const policy = policies.find((p) => p.id === id);
  if (!policy) return <Navigate to="/plan/policies" replace />;

  return (
    <Workspace
      side={
        <NavGroup
          title="정책 카드 · 결재"
          items={policies.map((p) => ({ to: `/plan/policies/${p.id}`, label: p.title, subLabel: p.id }))}
          add="정책 카드"
        />
      }
      aside={
        <>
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
        </>
      }
    >
      <PageHead
        eyebrow={`${policy.id} · ${policy.version} · 소유: ${policy.owner}`}
        title={policy.title}
        actions={
          <>
            <Button onClick={() => setShowSource(true)}>AI용 원본 보기</Button>
            <Button variant="primary" onClick={save} disabled={!dirty}>변경 저장</Button>
          </>
        }
      />

      <div className="panel">
        <h3>조건</h3>
        <div className="inline-form" style={{ marginBottom: 24 }}>
          <span>{policy.condition.subject}</span>
          <span className="select">{policy.condition.field} ▾</span>
          <span>이</span>
          <span className="select">{policy.condition.op} ▾</span>
          <input className="textbox" style={{ width: 180 }} defaultValue={policy.condition.value} readOnly />
          <span>일 때</span>
        </div>
        <h3>행동</h3>
        <textarea className="textbox" defaultValue={policy.action} rows={1} readOnly style={{ marginBottom: 24 }} />
        <h3>예외</h3>
        <textarea className="textbox" defaultValue={policy.exception} rows={1} readOnly />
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
              <td>{r.amount}</td>
              <td>{r.budget}</td>
              <td style={{ fontWeight: r.strong ? 700 : 400 }}>{r.result}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <SourceModal title={`AI용 원본 · ${policy.id}`} open={showSource} onClose={() => setShowSource(false)} sources={[{ label: 'Markdown', text: policyMarkdown(policy) }]} />
    </Workspace>
  );
}
