import { Fragment } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../../components/Layout';
import { AiPanel, Button, LinkList, PageHead, SectionHead } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';

export default function FlowPage() {
  const { id } = useParams();
  const { flows, screens, policies } = useProject();

  if (!id) return <Navigate to={`/page/flows/${flows[0].id}`} replace />;
  const flow = flows.find((f) => f.id === id);
  if (!flow) return <Navigate to="/page/flows" replace />;

  const policy = policies.find((p) => p.id === flow.policy);
  const nodes = flow.screens.map((sid) => screens.find((s) => s.id === sid)).filter(Boolean);
  const isApproval = flow.id === 'FLW-001';

  return (
    <Workspace
      side={<NavGroup title="유저 플로우" items={flows.map((f) => ({ to: `/page/flows/${f.id}`, label: f.title }))} add="플로우" />}
      aside={
        <>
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
        </>
      }
    >
      <PageHead
        eyebrow={`유저 플로우 · 역할: ${flow.role}`}
        title={flow.title}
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

      <SectionHead title="검수 시나리오" action={<Button>+ 시나리오</Button>} />
      <table className="table">
        <thead><tr><th>ID</th><th>경로</th><th>조건</th><th>기대 화면</th><th>결과</th></tr></thead>
        <tbody>
          {flow.qa.map((q) => (
            <tr key={q.id}>
              <td className="mono">{q.id}</td>
              <td>{q.path}</td>
              <td>{q.condition}</td>
              <td>{q.expect}</td>
              <td>{q.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Workspace>
  );
}
