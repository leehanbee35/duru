import { Link, useSearchParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, PageHead, StatusTag } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';

export default function EvalPage() {
  const { evals, scenarios, runEvals } = useProject();
  const [params] = useSearchParams();
  const filter = params.get('scenario');
  const visible = filter ? evals.filter((e) => e.scenarioId === filter) : evals;
  const passed = visible.filter((e) => e.result === '통과').length;
  const failed = visible.filter((e) => e.result === '실패').length;

  return (
    <Workspace
      side={<TaskPlanSide />}
      aside={
        <>
          <h4>결과 요약</h4>
          <div className="kv-row"><span>통과</span><span className="v strong">{passed}</span></div>
          <div className="kv-row"><span>실패</span><span className="v strong">{failed}</span></div>
          <div className="kv-row"><span>실행 전</span><span className="v">{visible.length - passed - failed}</span></div>
          <h4>평가 방식</h4>
          <div className="legend">발화 예시를 에이전트에 넣고, 생성된 화면이 "기대 화면"과 맞는지 확인합니다. 업무 단위에서는 "요청 → 결과가 맞는지"가 검증 기준이에요.</div>
          {failed > 0 && (
            <>
              <h4>실패 원인</h4>
              <div className="quote-box">스킬 approval-status-summary에 0건 처리 단계가 없어요. <Link to="/plan/skills/approval-status-summary">스킬에서 AI 점검 제안을 적용 →</Link></div>
            </>
          )}
        </>
      }
    >
      <PageHead
        title="평가 시나리오"
        meta={filter ? scenarios.find((s) => s.id === filter)?.title : `${evals.length}개`}
        actions={<><Button>+ 시나리오</Button><Button variant="primary" onClick={() => runEvals(visible.map((e) => e.id))}>평가 실행</Button></>}
      />
      <table className="table">
        <thead><tr><th>ID</th><th>시나리오</th><th>발화</th><th>조건</th><th>기대 화면</th><th>결과</th></tr></thead>
        <tbody>
          {visible.map((e) => (
            <tr key={e.id}>
              <td className="mono">{e.id}</td>
              <td>{scenarios.find((s) => s.id === e.scenarioId)?.title}</td>
              <td>{e.utterance}</td>
              <td>{e.condition}</td>
              <td>{e.expect}</td>
              <td><StatusTag status={e.result} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="legend" style={{ marginTop: 16 }}>
        각 행은 <Link to={`/preview${filter ? `?scenario=${filter}` : ''}`}>미리보기 · 검증</Link>에서 실제 화면으로 열어 볼 수 있어요.
      </p>
    </Workspace>
  );
}
