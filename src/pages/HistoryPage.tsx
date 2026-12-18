import { TaskPlanSide, Workspace } from '../components/Layout';
import { PageHead } from '../components/ui';
import { useProject } from '../store/ProjectContext';

/** 변경 이력: 변경 저장마다 쌓이는 버전 기록. */
export default function HistoryPage() {
  const { history, version, saved } = useProject();
  return (
    <Workspace side={<TaskPlanSide />} aside={null}>
      <PageHead title="변경 이력" meta={`현재 ${version} · 저장 ${history.length}회`} />
      <table className="table history-table">
        <thead>
          <tr><th className="fit">버전</th><th className="fit">일시</th><th className="fit">저장한 사람</th><th>바뀐 자산</th></tr>
        </thead>
        <tbody>
          {history.map((h, i) => (
            <tr key={h.version + h.at} className={i === 0 ? 'current' : undefined}>
              <td className="fit"><strong>{h.version}</strong>{i === 0 && <span className="pill muted" style={{ marginLeft: 8 }}>현재</span>}</td>
              <td className="fit">{h.at}</td>
              <td className="fit">{h.by ?? saved.identity.fixedBy}</td>
              <td>{h.details?.length ? h.details.map((d) => <div key={d}>{d}</div>) : h.changed.join(' · ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Workspace>
  );
}
