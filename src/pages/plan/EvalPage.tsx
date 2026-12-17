import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, Field, PageDetail, PageHead, StatusTag } from '../../components/ui';
import { EvalRunner } from '../../components/EvalRunner';
import { useProject } from '../../store/ProjectContext';
import { PREVIEW_CASES } from '../../a2ui/messages';

export default function EvalPage() {
  const { evals, scenarios, runEvals, updateEval, setPreviewCase, identity } = useProject();
  const [params] = useSearchParams();
  const filter = params.get('scenario');
  const visible = filter ? evals.filter((e) => e.scenarioId === filter) : evals;
  const passed = visible.filter((e) => e.result === '통과').length;
  const failed = visible.filter((e) => e.result === '실패').length;
  const runnable = new Set(PREVIEW_CASES.map((c) => c.id));
  const [openId, setOpenId] = useState<string | null>(() => {
    const c = params.get('case');
    return c && runnable.has(c) ? c : null;
  });
  useEffect(() => { if (openId) setPreviewCase(openId); }, [openId, setPreviewCase]);

  return (
    <Workspace side={<TaskPlanSide />}>
      <PageHead
        title="평가 시나리오"
        meta={`${filter ? scenarios.find((s) => s.id === filter)?.title : `${evals.length}개`} · ${identity.user} 관점 · ${identity.locale}`}
        actions={<><Button>+ 시나리오</Button><Button variant="primary" onClick={() => runEvals(visible.map((e) => e.id))}>전체 자동 실행</Button></>}
      />
      <div className="table-scroll"><table className="table">
        <thead><tr><th className="fit">ID</th><th className="fit">시나리오</th><th>발화</th><th>조건</th><th>기대 화면</th><th className="fit">결과</th><th className="fit"></th></tr></thead>
        <tbody>
          {visible.map((e) => (
            <tr key={e.id} className={e.id === openId ? 'selected' : undefined}>
              <td className="mono fit">{e.id}</td>
              <td className="fit">{scenarios.find((s) => s.id === e.scenarioId)?.title}</td>
              <td><Field value={e.utterance} onChange={(v) => updateEval(e.id, (x) => ({ ...x, utterance: v }))} /></td>
              <td><Field value={e.condition} onChange={(v) => updateEval(e.id, (x) => ({ ...x, condition: v }))} /></td>
              <td><Field value={e.expect} onChange={(v) => updateEval(e.id, (x) => ({ ...x, expect: v }))} /></td>
              <td className="fit"><StatusTag status={e.result} /></td>
              <td className="fit" style={{ textAlign: 'right' }}>
                {runnable.has(e.id) ? (
                  <Button size="sm" view variant={e.id === openId ? 'primary' : undefined} onClick={() => setOpenId(e.id === openId ? null : e.id)}>{e.id === openId ? '실행 중' : '실행'}</Button>
                ) : (
                  <span className="legend">스킬 연결 후</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>

      {openId && (
        <div style={{ marginTop: 24 }}>
          <EvalRunner key={openId} caseId={openId} onClose={() => setOpenId(null)} />
        </div>
      )}

      <PageDetail>
        <h4>결과 요약</h4>
        <div className="kv-row"><span>통과</span><span className="v strong">{passed}</span></div>
        <div className="kv-row"><span>실패</span><span className="v strong">{failed}</span></div>
        <div className="kv-row"><span>실행 전</span><span className="v">{visible.length - passed - failed}</span></div>
        <h4>평가 방식</h4>
        <div className="legend">"실행"을 누르면 발화를 기준 렌더러에 넣어 화면을 만들고, 기대 화면과 비교해 사람이 판정합니다. "전체 자동 실행"은 규칙 검사로 한 번에 판정합니다.</div>
        {failed > 0 && (
          <>
            <h4>실패 원인</h4>
            <div className="quote-box">스킬 approval-status-summary에 0건 처리 단계가 없습니다. <Link to="/plan/skills/approval-status-summary">스킬에서 AI 점검 제안을 적용 →</Link></div>
          </>
        )}
      </PageDetail>
    </Workspace>
  );
}
