import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Chip, SourceModal, Tag } from './ui';
import { useProject } from '../store/ProjectContext';
import { A2uiPreview, type AgentHandler } from '../a2ui/A2uiPreview';
import { buildConfirmMessages, buildInboxMessages, buildNoticeMessages, buildRestoreRootMessage, inboxRows, PREVIEW_CASES, type A2uiMessage } from '../a2ui/messages';
import { pretty } from '../a2ui/source';

interface LogEntry { dir: 'in' | 'out'; name: string; payload: unknown; t: number }

/**
 * 평가 케이스 하나를 기준 렌더러로 실행하는 영역.
 * 발화 → 화면 생성 → 사람이 기대 화면과 비교해 판정 → 카드 버튼으로 에이전트 왕복 확인.
 */
export function EvalRunner({ caseId, onClose }: { caseId: string; onClose?: () => void }) {
  const { evals, saved, dirty, setEvalResult } = useProject();
  const { skills, policies } = saved; // 평가는 저장된 원본 기준
  const current = PREVIEW_CASES.find((c) => c.id === caseId) ?? PREVIEW_CASES[0];
  const evalCase = evals.find((e) => e.id === current.id);
  const [runKey, setRunKey] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [showSource, setShowSource] = useState(false);

  const skill = skills.find((s) => s.id === 'approval-status-summary');
  const financePolicy = policies.find((p) => p.id === 'POL-APPROVAL-001');
  const hasEmptyStep = skill?.steps.some((st) => st.text.includes('0건') || st.text.includes('빈 상태')) ?? false;
  const surfaceId = `eval-${current.id}-${runKey}`;

  const messages = useMemo(
    () => buildInboxMessages({ surfaceId, role: current.role, items: current.items, emptyState: hasEmptyStep }),
    [surfaceId, current, hasEmptyStep],
  );

  const onEvent = useCallback((dir: 'in' | 'out', payload: unknown) => {
    const p = payload as Record<string, unknown>;
    const name = dir === 'out' ? String(p.name) : Object.keys(p).find((k) => k !== 'version') ?? 'message';
    setLog((l) => [...l.slice(-30), { dir, name, payload, t: Date.now() }]);
  }, []);

  /** 시뮬레이션 에이전트: 스킬 approval-decision의 "확인 패널 → 처리" 절차를 흉내 낸다. */
  const agent = useCallback<AgentHandler>((action, ctx) => {
    const id = String(action.context.id ?? '');
    const rows = inboxRows({ role: current.role, items: current.items });
    const idx = rows.findIndex((r) => r.id === id);
    const title = rows[idx]?.title ?? id;
    const summaryFirst = rows.length >= 5;
    const restore = () => ctx.send(buildRestoreRootMessage(surfaceId, summaryFirst));
    const setStatus = (status: string) => ctx.setData(surfaceId, `/approvals/${idx}/status`, status);

    switch (action.name) {
      case 'approve': ctx.send(buildConfirmMessages(surfaceId, 'approve', id, title)); break;
      case 'reject': ctx.send(buildConfirmMessages(surfaceId, 'reject', id, title)); break;
      case 'request_finance_review': ctx.send(buildConfirmMessages(surfaceId, 'finance', id, title)); break;
      case 'confirm_approve':
        restore(); setStatus('승인');
        ctx.send(buildNoticeMessages(surfaceId, `"${title}" 승인 처리됐어요.`, 'ok'));
        break;
      case 'confirm_reject':
        restore(); setStatus('반려');
        ctx.send(buildNoticeMessages(surfaceId, `"${title}" 반려 처리됐어요. 요청자에게 재상신 안내가 갑니다.`, 'info'));
        break;
      case 'confirm_finance':
        restore(); setStatus('재무 검토 중');
        ctx.send(buildNoticeMessages(surfaceId, `재무팀에 "${title}" 검토를 요청했어요 (${financePolicy?.id ?? 'POL-APPROVAL-001'}).`, 'info'));
        break;
      case 'withdraw':
        setStatus('회수');
        ctx.send(buildNoticeMessages(surfaceId, `"${title}"을(를) 회수했어요. 재상신 시 기존 결재선이 유지됩니다.`, 'info'));
        break;
      case 'cancel_confirm': restore(); break;
      case 'open_detail': ctx.send(buildNoticeMessages(surfaceId, `결재 상세(SCR-APV-002)로 이동 · ${title}`, 'info')); break;
      case 'change_filter': ctx.send(buildNoticeMessages(surfaceId, `필터 변경 수신: ${JSON.stringify(action.context)} · 에이전트가 목록을 다시 조회합니다.`, 'info')); break;
      default: break;
    }
  }, [current, surfaceId, financePolicy]);

  const rerun = () => { setLog([]); setRunKey((k) => k + 1); };

  return (
    <div className="eval-runner">
      {dirty && <div className="live-dirty" style={{ marginBottom: 12 }}><span>저장 안 된 변경이 있습니다. 평가는 마지막 저장본으로 실행됩니다.</span></div>}
      <div className="preview-toolbar">
        <strong>{current.id}</strong>
        <span className="utt">{current.utterance}</span>
        {(['승인권자', '요청자'] as const).map((r) => <Chip key={r} active={current.role === r}>{r}</Chip>)}
        <span className="legend">조건: {current.label}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <Button size="sm" view onClick={() => setShowSource(true)}>A2UI 메시지</Button>
          <Button size="sm" onClick={rerun}>다시 실행</Button>
          {onClose && <Button size="sm" onClick={onClose}>닫기</Button>}
        </span>
      </div>

      <div className="preview-stage">
        <A2uiPreview key={surfaceId} messages={messages} agent={agent} onEvent={onEvent} />
      </div>

      <div className="eval-verdict">
        <div>
          <h4>기대 화면</h4>
          <div className="quote-box">{evalCase?.expect ?? current.expect}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
            <Button variant="primary" size="sm" onClick={() => setEvalResult(current.id, '통과')}>기대와 같음</Button>
            <Button size="sm" onClick={() => setEvalResult(current.id, '실패')}>다름</Button>
            {evalCase && evalCase.result !== '실행 전' && <Tag tone={evalCase.result === '통과' ? 'ok' : 'danger'}>{evalCase.result}</Tag>}
          </div>
          <h4>적용된 것</h4>
          <div className="legend">
            스킬 <Link to={`/plan/skills/${skill?.id ?? ''}`} className="mono">{skill?.id}</Link> · 엔티티 <Link to="/plan/entities/ENT-APPROVAL">결재</Link> 표시 규칙 · 정책 <Link to="/plan/policies/POL-APPROVAL-001">POL-APPROVAL-001</Link>, <Link to="/plan/policies/POL-APPROVAL-003">003</Link> · 권한 {current.role}
          </div>
        </div>
        <div>
          <h4>에이전트 ↔ 렌더러 메시지</h4>
          <div className="event-log">
            {log.length === 0 && <div className="legend">카드의 버튼을 눌러 보십시오. 액션이 에이전트로 올라가고 확인 패널이 끼어드는 왕복이 여기 쌓입니다.</div>}
            {log.slice().reverse().map((e, i) => (
              <div key={i} className={`ev ${e.dir}`}>
                <span className="n">{e.dir === 'in' ? '← 에이전트' : '→ 렌더러'} · {e.name}</span>
                {e.dir === 'out' && <div>{JSON.stringify((e.payload as { context: unknown }).context)}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <SourceModal
        title={`A2UI 메시지 · ${current.id}`}
        open={showSource}
        onClose={() => setShowSource(false)}
        sources={[
          { label: '초기 메시지', text: pretty(messages) },
          { label: '수신 로그', text: pretty(log.filter((e) => e.dir === 'in').map((e) => e.payload as A2uiMessage)) },
        ]}
      />
    </div>
  );
}
