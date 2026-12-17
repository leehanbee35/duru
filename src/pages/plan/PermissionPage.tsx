import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, Field, FieldSelect, PageDetail, PageHead } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';

export default function PermissionPage() {
  const { permissions, scenarios, setPermissions, identity } = useProject();
  const roleOptions = (cur: string) => (cur && !identity.roles.includes(cur) ? [cur, ...identity.roles] : identity.roles);
  const missing = identity.roles.filter((r) => !permissions.some((p) => p.role === r));
  const orphans = permissions.filter((p) => p.role && !identity.roles.includes(p.role)).map((p) => p.role);
  const set = (i: number, key: 'role' | 'view' | 'act' | 'approve', v: string) =>
    setPermissions((rows) => rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)));

  return (
    <Workspace
      aside={null}
      side={<TaskPlanSide />}
    >
      <PageHead
        title="권한 매트릭스"
        meta={`역할 ${permissions.length}`}
        actions={<><Button>권한 문서에서 추출</Button><Button variant="primary" onClick={() => setPermissions((rows) => [...rows, { role: missing[0] ?? '', view: '', act: '', approve: '' }])}>+ 역할</Button></>}
      />
      {missing.length > 0 && <p className="legend" style={{ marginBottom: 12 }}>베이스의 내부 역할 중 아직 행이 없는 역할: {missing.join(' · ')}. "+ 역할"로 추가해요.</p>}
      {orphans.length > 0 && <p className="legend" style={{ marginBottom: 12 }}>베이스에 없는 역할의 행: {orphans.join(' · ')}. 베이스에서 역할을 지웠다면 이 행도 정리해요.</p>}
      <div className="table-scroll"><table className="table">
        <thead><tr><th className="fit">역할</th><th>볼 수 있는 것</th><th>할 수 있는 것</th><th>승인할 수 있는 것</th><th className="fit"></th></tr></thead>
        <tbody>
          {permissions.map((p, i) => (
            <tr key={i}>
              <td className="fit"><FieldSelect value={p.role} options={roleOptions(p.role)} onChange={(v) => set(i, 'role', v)} /></td>
              <td><Field value={p.view} onChange={(v) => set(i, 'view', v)} /></td>
              <td><Field value={p.act} onChange={(v) => set(i, 'act', v)} /></td>
              <td><Field value={p.approve} onChange={(v) => set(i, 'approve', v)} /></td>
              <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => setPermissions((rows) => rows.filter((_, j) => j !== i))}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <PageDetail>
        <h4>출처</h4>
        <div>[권한 체계 문서] · 수신 대기</div>
        <h4>역할별 시나리오 수</h4>
        {permissions.map((p) => (
          <div key={p.role} className="kv-row">
            <span>{p.role || '(이름 없음)'}</span>
            <span className="v strong">{scenarios.filter((s) => s.roles.includes(p.role)).length}</span>
          </div>
        ))}
        <h4>스킬에서 쓰는 법</h4>
        <div className="legend">스킬 1단계 "권한 확인"은 이 표의 "할 수 있는 것"을 기준으로 합니다. 권한이 없으면 공통 패턴 "권한 없음" 화면이 나갑니다.</div>
      </PageDetail>
    </Workspace>
  );
}
