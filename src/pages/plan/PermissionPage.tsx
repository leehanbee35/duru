import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, PageHead } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';

export default function PermissionPage() {
  const { permissions, scenarios } = useProject();
  return (
    <Workspace
      side={<TaskPlanSide />}
      aside={
        <>
          <h4>출처</h4>
          <div>[권한 체계 문서] · 수신 대기</div>
          <h4>역할별 시나리오 수</h4>
          {permissions.map((p) => (
            <div key={p.role} className="kv-row">
              <span>{p.role}</span>
              <span className="v strong">{scenarios.filter((s) => s.roles.includes(p.role)).length}</span>
            </div>
          ))}
          <h4>스킬에서 쓰는 법</h4>
          <div className="legend">스킬 1단계 "권한 확인"은 이 표의 "할 수 있는 것"을 기준으로 합니다. 권한이 없으면 공통 패턴 "권한 없음" 화면이 나갑니다.</div>
        </>
      }
    >
      <PageHead title="권한 매트릭스" meta={`역할 ${permissions.length}`} actions={<><Button>권한 문서에서 추출</Button><Button variant="primary">+ 역할</Button></>} />
      <table className="table">
        <thead><tr><th>역할</th><th>볼 수 있는 것</th><th>할 수 있는 것</th><th>승인할 수 있는 것</th></tr></thead>
        <tbody>
          {permissions.map((p) => (
            <tr key={p.role}>
              <td style={{ fontWeight: 700 }}>{p.role}</td>
              <td>{p.view}</td>
              <td>{p.act}</td>
              <td>{p.approve}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Workspace>
  );
}
