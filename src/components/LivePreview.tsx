import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Button } from './ui';
import { useProject } from '../store/ProjectContext';
import { A2uiPreview } from '../a2ui/A2uiPreview';
import { previewOptions, resolvePreviewCase, screenForCase, type A2uiMessage } from '../a2ui/messages';
import { composeScreen } from '../agent/composeScreen';

/**
 * 전 페이지 공통 우측 패널.
 * - 왼쪽에서 시나리오 · 스킬 · 화면 · 평가 케이스를 고르면 그 시나리오의 화면을 보여준다. 고르기 전엔 비어 있다.
 * - 보여 주는 건 화면에 저장된 A2UI JSON(screen.a2ui) 하나뿐이다. 없으면 "AI로 화면 만들기" 버튼 하나.
 * - 에이전트가 쓴 화면은 노란 점(초안)으로 들어오고, 사람이 확정해야 실제 화면이 된다.
 * - 화면 속 컴포넌트를 누르면 개발자 도구처럼 "어떤 자산 때문에 이렇게 나왔는지"와 변경 이력을 팝업으로 보여준다.
 */

/** 미리보기 DOM 클래스 → 컴포넌트 코드명 (앞에 있는 것이 우선) */
const CLASS_TO_KEY: [string, string][] = [['a2-record', 'RecordCard'], ['a2-approval', 'ApprovalCard'], ['a2-metric', 'MetricCard'], ['a2-filter', 'FilterBar'], ['a2-fields', 'FieldList'], ['a2-empty', 'EmptyState'], ['a2-confirm', 'ConfirmPanel'], ['a2-notice', 'Notice']];

/** empty: 고른 발화가 없을 때 페이지가 대신 띄울 안내 (예: 시나리오가 없는 공통 엔티티) */
export function LivePreview({ empty }: { empty?: { title: string; note?: string } } = {}) {
  const {
    version, history, previewCaseId, setPreviewCase, previewScreenId, components, permissions,
    entities, policies, skills, screens, scenarios, evals,
  } = useProject();
  const [inspect, setInspect] = useState<{ key: string; x: number; y: number } | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<Element | null>(null);

  const current = useMemo(() => resolvePreviewCase(previewCaseId, scenarios, evals), [previewCaseId, scenarios, evals]);
  const screen = useMemo(() => (previewScreenId ? screens.find((s) => s.id === previewScreenId) ?? null : current ? screenForCase(current, scenarios, screens) : null), [previewScreenId, current, scenarios, screens]);
  // 같은 자리라도 고른 발화 · 역할 · 조건에 맞춰 그 자리에서 다시 조립한다 (정의 안 된 자리는 조립하지 않음)
  const a2ui = useMemo(
    () => (screen?.a2ui && current ? composeScreen(screen, { entities, skills, scenarios, policies }, { role: current.role, utterance: current.utterance, condition: current.label }) : undefined),
    [screen, current, entities, skills, scenarios, policies],
  );
  const messages = useMemo(() => (a2ui?.messages ?? []) as A2uiMessage[], [a2ui]);
  // 자산이 바뀌면 메시지가 바뀐다 → 키가 바뀌어 다시 그린다
  const renderKey = useMemo(() => { const j = JSON.stringify(messages); let h = 0; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) >>> 0; return `${screen?.id ?? ''}-${h}`; }, [messages, screen?.id]);
  const financePolicy = policies.find((p) => p.id === 'POL-APPROVAL-001');

  const scenario = scenarios.find((s) => s.id === current?.scenarioId);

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
          <strong>{empty?.title ?? '아직 고른 화면이 없습니다'}</strong>
          {empty?.note && <span>{empty.note}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="live-preview" ref={hostRef}>
      <div className="live-head">
        <h4>라이브 미리보기</h4>
        <span className="legend">{version} 기준</span>
      </div>

      <select className="textbox" value={current.id} onChange={(e) => setPreviewCase(e.target.value)} aria-label="발화 예시">
        {previewOptions(current, scenarios, evals).map((c) => <option key={c.id} value={c.id}>{c.utterance} ({c.label})</option>)}
      </select>

      {!screen && (
        <div className="live-empty">
          <strong>아직 조립할 자리가 없습니다</strong>
          <span>영역 "{scenario?.domain ?? current.label}"을 베이스에 저장하면 에이전트가 조립 결과 자리를 만듭니다.</span>
        </div>
      )}

      {screen && a2ui && (
        <>
          <div className="mini-screen tall inspect" onClickCapture={onScreenClick}>
            <div className="mini-screen-inner">
              <A2uiPreview key={renderKey} messages={messages} compact />
            </div>
          </div>

          <div className="live-foot">
            <span className="legend mono">조립 결과 · {screen.id}</span>
            <Link to={`/plan/evals?case=${current.id}`}><Button size="sm" view>크게 보기 · 판정</Button></Link>
          </div>

          {inspect && (
            <InspectPopup
              cmpKey={inspect.key}
              x={inspect.x}
              y={inspect.y}
              role={current.role}
              onClose={closeInspect}
              data={{ components, skills: skills.filter((k) => k.scenarioId === scenario?.id), policies, entities, scopeEntity: entities.find((e) => e.id === scenario?.entityId), permissions, history, financeValue: financePolicy?.condition.value ?? '' }}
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
    policies: { id: string; title: string; apply?: { agentNotice: boolean; systemEnforce: boolean } }[];
    entities: { id: string; name: string; displayRules: string[]; fields?: { id: string; label: string }[]; states?: { label: string; actions: { label: string }[] }[] }[];
    /** 지금 보고 있는 시나리오의 엔티티 */
    scopeEntity?: { id: string; name: string; fields: { id: string; label: string; type?: string; rule?: string }[]; states: { label: string; actions: { label: string }[] }[] };
    permissions: { role: string; act: string }[];
    history: { version: string; at: string; changed: string[] }[];
    financeValue: string;
  };
}) {
  const cmp = data.components.find((c) => c.key === cmpKey);
  const skillHits = data.skills.flatMap((s) => s.steps.filter((st) => (st.tagValue ?? '').includes(cmpKey) || st.text.includes(cmpKey) || (cmp && st.text.includes(cmp.name))).map((st) => ({ skill: s, step: st })));
  /* 에이전트 조립 규칙(composeScreen)이 이 컴포넌트를 왜 넣었는지. 스킬 단계가 지목하지 않은 것도 근거가 있다 */
  const se = data.scopeEntity;
  const noticePolicies = data.policies.filter((p) => p.apply?.agentNotice);
  const firstAct = se?.states[0]?.actions[0] ?? se?.states.flatMap((st) => st.actions)[0];
  const inputCount = se ? se.fields.filter((f) => !/^(id|.*Id|.*No|createdAt|updatedAt|status)$/.test(f.id)).length : 0;
  const composeReason: ReactNode = (() => {
    switch (cmpKey) {
      case 'Notice': return noticePolicies.length
        ? <>정책 {noticePolicies.map((p, i) => <span key={p.id}>{i > 0 && ', '}<Link to={`/plan/policies/${p.id}`}>{p.title}</Link></span>)}의 적용 방식이 "에이전트 안내"라서, 에이전트가 처리 전에 보이는 안내로 넣었습니다.</>
        : null;
      case 'ConfirmPanel': return se ? <>엔티티 <Link to={`/plan/entities/${se.id}`}>{se.name}</Link>의 액션 {firstAct ? `"${firstAct.label}"` : ''} 처리 전 확인 패널. {noticePolicies.length ? '정책 안내가 있어 "되돌릴 수 없음" 문구가 붙었습니다.' : ''}</> : null;
      case 'MetricCard': return se ? <>목록 화면 조립 규칙: 엔티티 <Link to={`/plan/entities/${se.id}`}>{se.name}</Link>의 상태 {se.states.slice(0, 3).map((st) => st.label).join(' · ')}를 건수 요약으로 먼저 보여 줍니다.</> : null;
      case 'FilterBar': return <>목록 화면 조립 규칙: 기간 · 상태 필터를 목록 위에 둡니다. 상태 선택지는 엔티티 상태에서 옵니다.</>;
      case 'List': case 'RecordCard': case 'Card': case 'ApprovalCard': return se ? <>엔티티 <Link to={`/plan/entities/${se.id}`}>{se.name}</Link>의 화면 표시 규칙으로 한 건을 카드 한 장으로 그립니다.</> : null;
      case 'EmptyState': return <>공통 패턴: 목록이 0건일 때 보이는 상태입니다.</>;
      case 'FormPanel': return se ? <>엔티티 <Link to={`/plan/entities/${se.id}`}>{se.name}</Link>의 속성 중 시스템이 채우는 항목을 뺀 {inputCount}개로 입력 폼을 만들었습니다. 입력 필수(*) · 입력 규칙이 그대로 들어갑니다.</> : null;
      case 'FieldList': return se ? <>엔티티 <Link to={`/plan/entities/${se.id}`}>{se.name}</Link>의 속성 전체를 상세 항목으로 나열합니다.</> : null;
      default: return null;
    }
  })();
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
        {composeReason && <li className="hit">{composeReason}</li>}
        {skillHits.length === 0 && !composeReason && <li className="miss">이 시나리오의 스킬 단계가 지목한 컴포넌트가 아닙니다. 공통 패턴 규칙으로 들어갔습니다.</li>}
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
