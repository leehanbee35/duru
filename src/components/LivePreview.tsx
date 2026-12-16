import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Tag } from './ui';
import { useProject } from '../store/ProjectContext';
import { A2uiPreview } from '../a2ui/A2uiPreview';
import { buildInboxMessages, PREVIEW_CASES } from '../a2ui/messages';

/**
 * 전 페이지 공통 우측 패널: 현재 자산(엔티티 · 정책 · 스킬 · 권한)으로 화면을 바로 조립해 보여준다.
 * - 규칙 조립: 코드가 A2UI 메시지를 만든다. 토큰 0, 저장 즉시 반영.
 * - 에이전트 생성: 버튼을 눌렀을 때만 호출한다(여기서는 시뮬레이션). 자산 버전별로 캐시.
 */

interface AgentRun { version: string; inputTokens: number; outputTokens: number; at: string }

function parseAmount(v: string) {
  const n = Number(v.replace(/[^0-9]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 10_000_000;
}

export function LivePreview() {
  const { version, dirty, entities, policies, skills } = useProject();
  const [caseId, setCaseId] = useState(PREVIEW_CASES[0].id);
  const [mode, setMode] = useState<'rules' | 'agent'>('rules');
  const [generating, setGenerating] = useState(false);
  const [runs, setRuns] = useState<Record<string, AgentRun>>({});

  const current = PREVIEW_CASES.find((c) => c.id === caseId) ?? PREVIEW_CASES[0];
  const financePolicy = policies.find((p) => p.id === 'POL-APPROVAL-001');
  const skill = skills.find((s) => s.id === 'approval-status-summary');
  const hasEmptyStep = skill?.steps.some((st) => st.text.includes('0건') || st.text.includes('빈 상태')) ?? false;

  const messages = useMemo(
    () => buildInboxMessages({
      surfaceId: `live-${current.id}`,
      role: current.role,
      items: current.items,
      financeThreshold: parseAmount(financePolicy?.condition.value ?? ''),
      emptyState: hasEmptyStep,
    }),
    [current, financePolicy, hasEmptyStep],
  );
  // 자산 버전 · 저장 상태가 바뀌면 다시 그린다.
  const renderKey = `${current.id}-${version}-${dirty ? 'd' : 's'}-${hasEmptyStep ? 'e' : 'n'}-${financePolicy?.condition.value ?? ''}`;

  const cacheKey = `${current.id}@${version}`;
  const run = runs[cacheKey];
  const stale = mode === 'agent' && !run;

  // 입력 추정: 엔티티 + 정책 + 스킬 원본 + 카탈로그 스키마. 출력 추정: 생성된 A2UI 메시지.
  const estimate = useMemo(() => {
    const input = Math.round((JSON.stringify(entities).length + JSON.stringify(policies).length + JSON.stringify(skills).length) / 3) + 1_500;
    const output = Math.round(JSON.stringify(messages).length / 3);
    return { input, output };
  }, [entities, policies, skills, messages]);

  useEffect(() => {
    if (!generating) return;
    const t = setTimeout(() => {
      setRuns((r) => ({ ...r, [cacheKey]: { version, inputTokens: estimate.input, outputTokens: estimate.output, at: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) } }));
      setGenerating(false);
      setMode('agent');
    }, 1200);
    return () => clearTimeout(t);
  }, [generating, cacheKey, version, estimate]);

  const generate = () => {
    if (run) { setMode('agent'); return; } // 같은 자산 버전이면 캐시 사용, 재호출 없음
    setGenerating(true);
  };

  return (
    <div className="live-preview">
      <div className="live-head">
        <h4>라이브 미리보기</h4>
        <span className="legend">{dirty ? `${version} · 변경 반영 중` : `${version} 기준`}</span>
      </div>

      <select className="textbox" value={caseId} onChange={(e) => { setCaseId(e.target.value); setMode('rules'); }} aria-label="발화 예시">
        {PREVIEW_CASES.map((c) => <option key={c.id} value={c.id}>{c.utterance} ({c.label})</option>)}
      </select>

      <div className="live-mode">
        <button type="button" className={mode === 'rules' ? 'active' : ''} onClick={() => setMode('rules')}>규칙 조립 · 토큰 0</button>
        <button type="button" className={mode === 'agent' ? 'active' : ''} onClick={generate} disabled={generating}>
          {generating ? '생성 중…' : run ? '에이전트 결과' : '에이전트로 생성'}
        </button>
      </div>

      {mode === 'agent' && run && (
        <div className="legend" style={{ marginBottom: 8 }}>
          <Tag tone="ok">캐시</Tag> {run.version} · {run.at} · 입력 {run.inputTokens.toLocaleString()} · 출력 {run.outputTokens.toLocaleString()} 토큰 (추정)
        </div>
      )}
      {stale && !generating && (
        <div className="legend" style={{ marginBottom: 8 }}>자산이 {version}(으)로 바뀌었어요. 다시 생성해야 반영돼요.</div>
      )}

      <div className="mini-screen tall">
        <div className="mini-screen-inner">
          {generating ? <div className="legend" style={{ padding: 24 }}>에이전트가 화면을 조립하고 있어요…</div> : <A2uiPreview key={renderKey} messages={messages} compact />}
        </div>
      </div>

      {!hasEmptyStep && current.items.length === 0 && (
        <div className="legend" style={{ marginTop: 8 }}>스킬에 0건 처리 단계가 없어서 빈 화면이 나가요. <Link to="/plan/skills/approval-status-summary">스킬에서 추가 →</Link></div>
      )}

      <div className="live-foot">
        <span className="legend">적용: 엔티티 결재 · {financePolicy?.id} ({financePolicy?.condition.value}) · 권한 {current.role}</span>
        <Link to={`/plan/evals?case=${current.id}`}><Button size="sm">크게 보기 · 판정</Button></Link>
      </div>
    </div>
  );
}
