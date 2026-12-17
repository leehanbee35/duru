import { Fragment } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PagePlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, Field, FieldSelect, ItemStrip, LinkList, PageDetail, PageHead, SectionHead } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Flow } from '../../data/project';

export default function FlowPage() {
  const { id } = useParams();
  const { flows, screens, policies, updateFlow, identity } = useProject();

  if (!id) return <Navigate to={`/page/flows/${flows[0].id}`} replace />;
  const flow = flows.find((f) => f.id === id);
  if (!flow) return <Navigate to="/page/flows" replace />;

  const patch = (fn: (f: Flow) => Flow) => updateFlow(flow.id, fn);
  const setQa = (i: number, key: 'path' | 'condition' | 'expect', v: string) => patch((f) => ({ ...f, qa: f.qa.map((q, j) => (j === i ? { ...q, [key]: v } : q)) }));
  const policy = policies.find((p) => p.id === flow.policy);
  const nodes = flow.screens.map((sid) => screens.find((s) => s.id === sid)).filter(Boolean);
  const isApproval = flow.id === 'FLW-001';

  return (
    <Workspace
      side={<PagePlanSide />}
    >
      <ItemStrip title="유저 플로우" items={flows.map((f) => ({ to: `/page/flows/${f.id}`, label: f.title, sub: f.id }))} add="플로우" />
      <PageHead
        eyebrow={<span className="edit-row" style={{ marginBottom: 0 }}><span className="fixed">역할</span><FieldSelect value={flow.role} options={identity.roles.includes(flow.role) ? identity.roles : [flow.role, ...identity.roles]} onChange={(v) => patch((f) => ({ ...f, role: v }))} /></span>}
        title={<Field size="title" value={flow.title} onChange={(v) => patch((f) => ({ ...f, title: v }))} />}
        actions={<><Link to="/page/sitemap" className="btn">사이트맵에서 열기</Link><Button variant="primary">검수 실행</Button></>}
      />

      <div className="panel" style={{ padding: 0 }}>
        <div className="flow">
          <div className="flow-line">
            {nodes.map((s, i) => (
              <Fragment key={s!.id}>
                <div className="flow-node">
                  <div className="k">{s!.title}</div>
                  <div className="c">{s!.id}</div>
                </div>
                {i < nodes.length - 1 && <span className="flow-edge">{isApproval ? '카드 선택 →' : '이동 →'}</span>}
              </Fragment>
            ))}
            {policy && (
              <>
                <span className="flow-edge">{isApproval ? '금액 확인 →' : '조건 확인 →'}</span>
                <div className="flow-node decision">
                  <div className="k">{isApproval ? '1천만 원 초과?' : policy.condition.field}</div>
                  <div className="c">{policy.id}</div>
                </div>
              </>
            )}
          </div>
          {isApproval && (
            <div className="flow-line">
              <span className="flow-edge">아니요 →</span>
              <div className="flow-node thin"><div className="k">승인 확인 패널</div></div>
              <span className="flow-end">→ 결재함 복귀</span>
              <span className="flow-edge" style={{ marginLeft: 24 }}>예 →</span>
              <div className="flow-node thin"><div className="k">재무 검토 요청</div></div>
              <span className="flow-end">→ 상태: 재무 검토 중</span>
            </div>
          )}
        </div>
      </div>

      <SectionHead title="검수 시나리오" action={<Button onClick={() => patch((f) => ({ ...f, qa: [...f.qa, { id: `QA-${String(f.qa.length + 1).padStart(2, '0')}`, path: '', condition: '', expect: '', result: '실행 전' }] }))}>+ 시나리오</Button>} />
      <table className="table">
        <thead><tr><th className="fit">ID</th><th>경로</th><th>조건</th><th>기대 화면</th><th className="fit">결과</th><th className="fit"></th></tr></thead>
        <tbody>
          {flow.qa.map((q, i) => (
            <tr key={q.id}>
              <td className="mono fit">{q.id}</td>
              <td><Field value={q.path} onChange={(v) => setQa(i, 'path', v)} /></td>
              <td><Field value={q.condition} onChange={(v) => setQa(i, 'condition', v)} /></td>
              <td><Field value={q.expect} onChange={(v) => setQa(i, 'expect', v)} /></td>
              <td className="fit">{q.result}</td>
              <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => patch((f) => ({ ...f, qa: f.qa.filter((_, j) => j !== i) }))}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <PageDetail>
        <h4>이 플로우가 지나는 화면</h4>
        <LinkList items={nodes.map((s) => ({ to: `/page/screens/${s!.id}`, label: `${s!.id} ${s!.title}` }))} />
        {policy && (
          <>
            <h4>분기를 만드는 정책</h4>
            <LinkList items={[{ to: `/plan/policies/${policy.id}`, label: `${policy.id} ${policy.title}` }]} />
          </>
        )}
        {flow.aiCheck && (
          <div style={{ marginTop: 20 }}>
            <AiPanel eyebrow="AI 점검 · 빠진 경로" message={flow.aiCheck.message} primary="경로 추가" secondary="엔티티 열기" onPrimary={() => undefined} onSecondary={() => undefined} link={{ to: '/plan/entities/ENT-APPROVAL', label: '엔티티 "결재" 열기' }} />
          </div>
        )}
      </PageDetail>
    </Workspace>
  );
}
