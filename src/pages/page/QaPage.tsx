import { Link } from 'react-router-dom';
import { PagePlanSide, Workspace } from '../../components/Layout';
import { Button, PageDetail, PageHead } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';

export default function QaPage() {
  const { flows } = useProject();
  const rows = flows.flatMap((f) => f.qa.map((q) => ({ ...q, flow: f })));
  return (
    <Workspace
      side={<PagePlanSide />}
    >
      <PageHead title="검수 시나리오" meta={`${rows.length}개`} actions={<><Button>+ 시나리오</Button><Button variant="primary">검수 실행</Button></>} />
      <table className="table">
        <thead><tr><th className="fit">ID</th><th className="fit">플로우</th><th>경로</th><th>조건</th><th>기대 화면</th><th className="fit">결과</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="mono fit">{r.id}</td>
              <td className="fit"><Link to={`/page/flows/${r.flow.id}`}>{r.flow.title}</Link></td>
              <td>{r.path}</td>
              <td>{r.condition}</td>
              <td>{r.expect}</td>
              <td className="fit">{r.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <PageDetail>
        <h4>검수 기준</h4>
        <div className="legend">페이지 단위에서는 "화면 이동 경로와 상태별 화면이 맞는지"를 검수합니다. 각 행은 유저 플로우 하나에 속합니다.</div>
        <h4>건수</h4>
        <div className="kv-row"><span>전체</span><span className="v strong">{rows.length}</span></div>
        <div className="kv-row"><span>실행 전</span><span className="v">{rows.filter((r) => r.result === '실행 전').length}</span></div>
      </PageDetail>
    </Workspace>
  );
}
