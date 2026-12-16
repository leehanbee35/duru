import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../components/Layout';
import { Button, Chip, PageDetail, PageHead, SourceModal, Tag } from '../components/ui';
import { useProject } from '../store/ProjectContext';
import { A2uiPreview, type AgentHandler } from '../a2ui/A2uiPreview';
import { buildConfirmMessages, buildInboxMessages, buildNoticeMessages, buildRestoreRootMessage, inboxRows, PREVIEW_CASES, type A2uiMessage } from '../a2ui/messages';
import { pretty } from '../a2ui/source';

interface LogEntry { dir: 'in' | 'out'; name: string; payload: unknown; t: number }

export default function PreviewPage() {
  const [params] = useSearchParams();
  const { scenarios, skills } = useProject();
  const [caseId, setCaseId] = useState(PREVIEW_CASES.find((c) => c.id === params.get('case'))?.id ?? PREVIEW_CASES[0].id);
  const [runKey, setRunKey] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [showSource, setShowSource] = useState(false);
  const [verdict, setVerdict] = useState<Record<string, '통과' | '실패'>>({});

  const current = PREVIEW_CASES.find((c) => c.id === caseId) ?? PREVIEW_CASES[0];
  const scenario = scenarios.find((s) => s.id === (params.get('scenario') ?? 'SCN-APV-001')) ?? scenarios[0];
  const skill = skills.find((s) => s.scenarioId === scenario.id);
  const surfaceId = `preview-${current.id}-${runKey}`;

  const messages = useMemo(
    () => buildInboxMessages({ surfaceId, role: current.role, items: current.items }),
    [surfaceId, current],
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
      case 'approve':
        ctx.send(buildConfirmMessages(surfaceId, 'approve', id, title));
        break;
      case 'reject':
        ctx.send(buildConfirmMessages(surfaceId, 'reject', id, title));
        break;
      case 'request_finance_review':
        ctx.send(buildConfirmMessages(surfaceId, 'finance', id, title));
        break;
      case 'confirm_approve':
        restore();
        setStatus('승인');
        ctx.send(buildNoticeMessages(surfaceId, `"${title}" 승인 처리됐어요.`, 'ok'));
        break;
      case 'confirm_reject':
        restore();
        setStatus('반려');
        ctx.send(buildNoticeMessages(surfaceId, `"${title}" 반려 처리됐어요. 요청자에게 재상신 안내가 갑니다.`, 'info'));
        break;
      case 'confirm_finance':
        restore();
        setStatus('재무 검토 중');
        ctx.send(buildNoticeMessages(surfaceId, `재무팀에 "${title}" 검토를 요청했어요 (POL-APPROVAL-001).`, 'info'));
        break;
      case 'withdraw':
        setStatus('회수');
        ctx.send(buildNoticeMessages(surfaceId, `"${title}"을(를) 회수했어요. 재상신 시 기존 결재선이 유지됩니다.`, 'info'));
        break;
      case 'cancel_confirm':
        restore();
        break;
      case 'open_detail':
        ctx.send(buildNoticeMessages(surfaceId, `결재 상세(SCR-APV-002)로 이동 · ${title}`, 'info'));
        break;
      case 'change_filter':
        ctx.send(buildNoticeMessages(surfaceId, `필터 변경 수신: ${JSON.stringify(action.context)} · 에이전트가 목록을 다시 조회합니다.`, 'info'));
        break;
      default:
        break;
    }
  }, [current, surfaceId]);

  const rerun = () => { setLog([]); setRunKey((k) => k + 1); };
  const pick = (id: string) => { setLog([]); setCaseId(id); setRunKey((k) => k + 1); };

  return (
    <Workspace
      side={
        <>
          <NavGroup title="시나리오" items={[{ to: `/preview?scenario=${scenario.id}`, label: scenario.title }]} />
          <div className="nav-group">
            <div className="nav-group-title">평가 케이스 · 발화 예시</div>
            {PREVIEW_CASES.map((c) => (
              <button key={c.id} type="button" className={`nav-item two-line${c.id === current.id ? ' active' : ''}`} style={{ width: '100%', border: 0, background: c.id === current.id ? undefined : 'transparent', textAlign: 'left' }} onClick={() => pick(c.id)}>
                <span className="sub-label">{c.id} · {c.label}</span>
                <span>{c.utterance}</span>
              </button>
            ))}
          </div>
        </>
      }
      aside={null}
    >
      <PageHead
        eyebrow={`미리보기 · 검증 · ${scenario.title}`}
        title="기준 렌더러"
        meta={`A2UI v1.0 · @a2ui/react`}
        actions={<><Button onClick={() => setShowSource(true)}>A2UI 메시지 보기</Button><Button onClick={rerun}>다시 실행</Button><Button variant="primary">고객 합의 요청</Button></>}
      />

      <div className="preview-toolbar">
        <span className="legend">발화</span>
        <span className="utt">{current.utterance}</span>
        <span className="legend">역할</span>
        {(['승인권자', '요청자'] as const).map((r) => <Chip key={r} active={current.role === r}>{r}</Chip>)}
        <span className="legend" style={{ marginLeft: 'auto' }}>조건: {current.label}</span>
      </div>

      <div className="preview-stage">
        <A2uiPreview key={surfaceId} messages={messages} agent={agent} onEvent={onEvent} />
      </div>

      <p className="legend" style={{ marginTop: 16 }}>
        이 화면은 코드로 그린 게 아니라, 에이전트가 보낸 A2UI 메시지(컴포넌트 트리 + 데이터 모델)를 카탈로그 컴포넌트로 조립한 결과예요. 카드의 버튼을 눌러 보면 액션이 에이전트로 올라가고, 에이전트가 확인 패널을 끼워 넣는 왕복을 볼 수 있어요.
      </p>

      <SourceModal
        title={`A2UI 메시지 · ${current.id}`}
        open={showSource}
        onClose={() => setShowSource(false)}
        sources={[
          { label: '초기 메시지', text: pretty(messages) },
          { label: '수신 로그', text: pretty(log.filter((e) => e.dir === 'in').map((e) => e.payload as A2uiMessage)) },
        ]}
      />
      <PageDetail>
        <h4>기대 화면</h4>
        <div className="quote-box">{current.expect}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <Button variant="primary" size="sm" onClick={() => setVerdict((v) => ({ ...v, [current.id]: '통과' }))}>기대와 같음</Button>
          <Button size="sm" onClick={() => setVerdict((v) => ({ ...v, [current.id]: '실패' }))}>다름</Button>
          {verdict[current.id] && <Tag tone={verdict[current.id] === '통과' ? 'ok' : 'danger'}>{verdict[current.id]}</Tag>}
        </div>

        <h4>적용된 것</h4>
        <div className="legend">
          스킬 <Link to={`/plan/skills/${skill?.id ?? ''}`} className="mono">{skill?.id}</Link> · 엔티티 <Link to="/plan/entities/ENT-APPROVAL">결재</Link> 표시 규칙 · 정책 <Link to="/plan/policies/POL-APPROVAL-001">POL-APPROVAL-001</Link>, <Link to="/plan/policies/POL-APPROVAL-003">003</Link> · 권한 {current.role}
        </div>

        <h4>에이전트 ↔ 렌더러 메시지</h4>
        <div className="event-log">
          {log.length === 0 && <div className="legend">아직 없음</div>}
          {log.slice().reverse().map((e, i) => (
            <div key={i} className={`ev ${e.dir}`}>
              <span className="n">{e.dir === 'in' ? '← 에이전트' : '→ 렌더러'} · {e.name}</span>
              {e.dir === 'out' && <div>{JSON.stringify((e.payload as { context: unknown }).context)}</div>}
            </div>
          ))}
        </div>
      </PageDetail>
    </Workspace>
  );
}
