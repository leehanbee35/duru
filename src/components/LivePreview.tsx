import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './ui';
import { useProject } from '../store/ProjectContext';
import { A2uiPreview } from '../a2ui/A2uiPreview';
import { previewOptions, resolvePreviewCase, screenForCase, type A2uiMessage } from '../a2ui/messages';
import { REVIEW_LABEL, reviewDot } from '../data/project';

/**
 * 전 페이지 공통 우측 패널.
 * - 왼쪽에서 시나리오 · 스킬 · 화면 · 평가 케이스를 고르면 그 시나리오의 화면을 보여준다. 고르기 전엔 비어 있다.
 * - 보여 주는 건 화면에 저장된 A2UI JSON(screen.a2ui) 하나뿐이다. 없으면 "AI로 화면 만들기" 버튼 하나.
 * - 에이전트가 쓴 화면은 노란 점(초안)으로 들어오고, 사람이 확정해야 실제 화면이 된다.
 * - 화면 속 컴포넌트를 누르면 개발자 도구처럼 "어떤 자산 때문에 이렇게 나왔는지"와 변경 이력을 팝업으로 보여준다.
 */

/** 미리보기 DOM 클래스 → 컴포넌트 코드명 (앞에 있는 것이 우선) */
const CLASS_TO_KEY: [string, string][] = [['a2-record', 'RecordCard'], ['a2-approval', 'ApprovalCard'], ['a2-metric', 'MetricCard'], ['a2-filter', 'FilterBar'], ['a2-fields', 'FieldList'], ['a2-empty', 'EmptyState'], ['a2-confirm', 'ConfirmPanel'], ['a2-notice', 'Notice']];

export function LivePreview() {
  const {
    version, dirty, history, previewCaseId, setPreviewCase, previewScreenId, components, permissions,
    entities, policies, skills, screens, scenarios, evals, agentBusy, composeScreens, confirmItem,
  } = useProject();
  const [inspect, setInspect] = useState<{ key: string; x: number; y: number } | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<Element | null>(null);

  const current = useMemo(() => resolvePreviewCase(previewCaseId, scenarios, evals), [previewCaseId, scenarios, evals]);
  const screen = useMemo(() => (previewScreenId ? screens.find((s) => s.id === previewScreenId) ?? null : current ? screenForCase(current, scenarios, screens) : null), [previewScreenId, current, scenarios, screens]);
  const a2ui = screen?.a2ui;
  const messages = useMemo(() => (a2ui?.messages ?? []) as A2uiMessage[], [a2ui]);
  const renderKey = `${screen?.id ?? ''}-${a2ui?.at ?? ''}-${version}`;
  const financePolicy = policies.find((p) => p.id === 'POL-APPROVAL-001');

  // 화면이 없을 때: 에이전트가 무엇을 읽고 쓸지 미리 보여준다
  const entity = screen ? entities.find((e) => screen.entities.includes(e.name)) : undefined;
  const scenario = scenarios.find((s) => s.id === current?.scenarioId);
  const skill = skills.find((s) => s.scenarioId === scenario?.id);
  const basisPreview = [
    scenario ? `시나리오 ${scenario.title} · 발화 ${scenario.utterances.length}개` : null,
    entity ? `엔티티 ${entity.name} · 항목 ${entity.fields.length}개 · 상태 ${entity.states.length}개` : '엔티티 없음 · 공통 패턴으로 그립니다',
    skill ? `스킬 ${skill.id} · 절차 ${skill.steps.length}단계` : '스킬 없음 · 조회만 되는 화면이 됩니다',
  ].filter(Boolean) as string[];

  /* ── 인스펙터: 화면 속 컴포넌트 클릭 ── */
  const clearMark = () => { markedRef.current?.classList.remove('inspected'); markedRef.current = null; };
  const closeInspect = () => { clearMark(); setInspect(null); };
  useEffect(() => () => clearMark(), []);
  useEffect(() => { closeInspect(); }, [previewCaseId, version, a2ui]); // eslint-disable-line react-hooks/exhaustive-deps

  const onScreenClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const hit = CLASS_TO_KEY.map(([cls, key]) => ({ el: target.closest(`.${cls}`), key })).find((h) => h.el);
    if (!hit?.el || !hostRef.current) { closeInspect(); return; }
    e.preventDefault(); e.stopPropagation();
    clearMark();
    hit.el.classList.add('inspected');
    markedRef.current = hit.el;
    const host = hostRef.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(e.clientX - host.left - 150, host.width - 308));
    const y = Math.min(e.clientY - host.top + 12, host.height - 60);
    setInspect({ key: hit.key, x, y });
  };

  if (!current) {
    return (
      <div className="live-preview" ref={hostRef}>
        <div className="live-head"><h4>라이브 미리보기</h4><span className="legend">{version} 기준</span></div>
        <div className="live-empty">
          <strong>아직 고른 화면이 없습니다</strong>
          <span>왼쪽에서 선택하면 화면이 출력됩니다.</span>
          <span className="legend">예: <Link to="/plan/scenarios">시나리오 맵</Link>에서 "결재 현황 확인" 카드 클릭</span>
        </div>
      </div>
    );
  }

  const dot = reviewDot(screen?.review);
  return (
    <div className="live-preview" ref={hostRef}>
      <div className="live-head">
        <h4>라이브 미리보기</h4>
        <span className="legend">{version} 기준</span>
      </div>
      {dirty && <div className="live-dirty"><span>저장 안 된 변경이 있습니다. 우측 아래 "반영하기"로 저장합니다.</span></div>}

      <select className="textbox" value={current.id} onChange={(e) => setPreviewCase(e.target.value)} aria-label="발화 예시">
        {previewOptions(current, scenarios, evals).map((c) => <option key={c.id} value={c.id}>{c.utterance} ({c.label})</option>)}
      </select>

      {!screen && (
        <div className="live-empty">
          <strong>이 시나리오에 연결된 화면이 없습니다</strong>
          <span>영역 "{scenario?.domain ?? current.label}"에 화면 정의가 없습니다.</span>
          <Link to="/page/screens">화면 정의 열기 →</Link>
        </div>
      )}

      {screen && !a2ui && (
        <div className="live-empty">
          <strong>{screen.title} · {agentBusy ? '에이전트가 조립하는 중…' : '아직 화면이 없습니다'}</strong>
          <span>에이전트가 아래를 읽고 화면(A2UI JSON)을 자동으로 씁니다. 보고 고치고 확정하면 실제 화면이 됩니다.</span>
          <ul className="live-basis">{basisPreview.map((b) => <li key={b}>{b}</li>)}</ul>
          <Button variant="primary" disabled={agentBusy} onClick={() => composeScreens([screen.id])}>{agentBusy ? '화면 만드는 중…' : 'AI로 화면 만들기'}</Button>
          <Link to={`/page/screens/${screen.id}`} className="legend">화면 정의 열기 →</Link>
        </div>
      )}

      {screen && a2ui && (
        <>
          <div className="live-screen-head">
            <span className={`pill ${dot}`}><span className={`dot ${dot}`} />{REVIEW_LABEL[dot]}</span>
            <span className="legend">{screen.title} · {a2ui.by} 작성 · {a2ui.at}</span>
            <span className="spacer" />
            {dot !== 'confirmed' && <Button size="sm" variant="primary" onClick={() => confirmItem('screen', screen.id)}>확정</Button>}
            <Button size="sm" disabled={agentBusy} onClick={() => composeScreens([screen.id])}>{agentBusy ? '만드는 중…' : 'AI로 다시 만들기'}</Button>
          </div>

          <div className="mini-screen tall inspect" onClickCapture={onScreenClick}>
            <div className="mini-screen-inner">
              {agentBusy ? <div className="legend" style={{ padding: 24 }}>에이전트가 자산을 읽고 화면을 쓰고 있습니다…</div> : <A2uiPreview key={renderKey} messages={messages} compact />}
            </div>
          </div>
          <div className="inspect-hint">화면 속 컴포넌트를 누르면 근거와 변경 이력이 뜹니다.</div>

          <details className="live-basis-wrap">
            <summary className="legend">무엇을 읽고 썼나 · {a2ui.basis.length}</summary>
            <ul className="live-basis">{a2ui.basis.map((b) => <li key={b}>{b}</li>)}</ul>
          </details>

          <div className="live-foot">
            <Link to={`/page/screens/${screen.id}`} className="legend">화면 정의 · {screen.id} →</Link>
            <Link to={`/plan/evals?case=${current.id}`}><Button size="sm" view>크게 보기 · 판정</Button></Link>
          </div>

          {inspect && (
            <InspectPopup
              cmpKey={inspect.key}
              x={inspect.x}
              y={inspect.y}
              role={current.role}
              onClose={closeInspect}
              data={{ components, skills, screens, policies, entities, permissions, history, financeValue: financePolicy?.condition.value ?? '' }}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ───── 인스펙터 팝업: 이 컴포넌트가 왜 여기 나왔나 + 변경 이력 ───── */
function InspectPopup({ cmpKey, x, y, role, onClose, data }: {
  cmpKey: string; x: number; y: number; role: string; onClose: () => void;
  data: {
    components: { id: string; name: string; key: string; entity?: string; tokens: string[] }[];
    skills: { id: string; steps: { text: string; tagValue?: string }[]; policies: string[] }[];
    screens: { id: string; title: string; sections: { name: string; component: string }[] }[];
    policies: { id: string; title: string }[];
    entities: { id: string; name: string; displayRules: string[] }[];
    permissions: { role: string; act: string }[];
    history: { version: string; at: string; changed: string[] }[];
    financeValue: string;
  };
}) {
  const cmp = data.components.find((c) => c.key === cmpKey);
  const skillHits = data.skills.flatMap((s) => s.steps.filter((st) => (st.tagValue ?? '').includes(cmpKey) || st.text.includes(cmpKey) || (cmp && st.text.includes(cmp.name))).map((st) => ({ skill: s, step: st })));
  const screenHits = data.screens.flatMap((s) => s.sections.filter((sec) => sec.component.includes(cmpKey)).map((sec) => ({ screen: s, section: sec })));
  const policyIds = new Set(skillHits.flatMap((h) => h.skill.policies));
  if (cmpKey === 'ApprovalCard' || cmpKey === 'Notice' || cmpKey === 'ConfirmPanel') policyIds.add('POL-APPROVAL-001');
  const policyHits = data.policies.filter((p) => policyIds.has(p.id));
  const entity = data.entities.find((e) => e.id === cmp?.entity) ?? (cmpKey === 'ApprovalCard' || cmpKey === 'MetricCard' ? data.entities.find((e) => e.id === 'ENT-APPROVAL') : undefined);
  const perm = data.permissions.find((p) => p.role === role);
  const related = new Set(['업무 스킬', '화면 정의', '정책 카드', '엔티티', '컴포넌트', '토큰', '권한']);
  // 최근 저장 5건. 이 컴포넌트와 관련된 자산이 바뀐 저장은 진하게, 나머지는 흐리게.
  const relevantHistory = data.history.slice(0, 5);

  return (
    <div className="inspect-pop" style={{ left: x, top: y }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="컴포넌트 근거">
      <div className="head">
        <strong>{cmp ? `${cmp.name} · ${cmp.key}` : cmpKey}</strong>
        <span className="chip-row">{cmp && <Link to={`/design?tab=컴포넌트&cmp=${cmp.id}`} className="mono">{cmp.id}</Link>}<button type="button" className="row-del" aria-label="닫기" onClick={onClose}>×</button></span>
      </div>

      <h5>왜 이 자리에 나왔나</h5>
      <ul>
        {skillHits.map((h, i) => <li key={`s${i}`} className="hit">스킬 <Link to={`/plan/skills/${h.skill.id}`} className="mono">{h.skill.id}</Link> 단계 "{h.step.text}"</li>)}
        {screenHits.map((h, i) => <li key={`c${i}`} className="hit">화면 <Link to={`/page/screens/${h.screen.id}`}>{h.screen.title}</Link> 영역 "{h.section.name}" ({h.section.component})</li>)}
        {skillHits.length === 0 && screenHits.length === 0 && <li className="miss">이 컴포넌트를 지목한 스킬 단계 · 화면 영역이 없습니다. 공통 패턴 규칙으로 들어갔습니다.</li>}
      </ul>

      <h5>값과 상태를 정한 것</h5>
      <ul>
        {entity && <li className="hit">엔티티 <Link to={`/plan/entities/${entity.id}`}>{entity.name}</Link>{entity.displayRules[0] ? ` · 표시 규칙 "${entity.displayRules[0]}"` : ''}</li>}
        {policyHits.map((p) => <li key={p.id} className="hit">정책 <Link to={`/plan/policies/${p.id}`}>{p.title}</Link>{p.id === 'POL-APPROVAL-001' ? ` · 기준 ${data.financeValue}` : ''}</li>)}
        {perm && (cmpKey === 'ApprovalCard' || cmpKey === 'ConfirmPanel') && <li className="hit">권한 <Link to="/plan/permissions">{perm.role}</Link> · 할 수 있는 것 "{perm.act}" → 버튼 구성</li>}
        {cmp && cmp.tokens.length > 0 && <li className="hit">토큰 <Link to="/design?tab=토큰">{cmp.tokens.slice(0, 3).join(', ')}{cmp.tokens.length > 3 ? ` 외 ${cmp.tokens.length - 3}` : ''}</Link></li>}
      </ul>

      <h5>변경 이력</h5>
      <ul>
        {relevantHistory.map((h) => <li key={h.version + h.at} className={h.changed.some((c) => related.has(c)) ? 'hit' : 'miss'}><span className="mono">{h.version}</span> · {h.at} · {h.changed.join(' · ')}</li>)}
        {relevantHistory.length === 0 && <li className="miss">관련 저장 이력이 아직 없습니다.</li>}
      </ul>
    </div>
  );
}
