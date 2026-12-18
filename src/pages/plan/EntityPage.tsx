import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, ConfirmControl, Field, FieldSelect, LinkList, ListEditor, PageDetail, PageHead, Pill, SectionHead, Tabs } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import { commonEntities, type DesignComponent, type Entity } from '../../data/project';
import { AssetList, DetailNav, reviewStatus } from '../../components/AssetList';
import { deriveDisplayRules } from '../../agent/displayRules';
import { PREVIEW_CASES } from '../../a2ui/messages';
import { LivePreview } from '../../components/LivePreview';
import { policiesOfEntity, skillsOfEntity } from '../../agent/entityLinks';
import { idForLabel, isTempId } from '../../agent/fieldId';

/* 받침 유무로 조사를 고른다: 담당자는 · 결재는, 소속으로 · 부서로 */
function withJosa(word: string, withFinal: string, noFinal: string): string {
  const last = word.charCodeAt(word.length - 1);
  const hangul = last >= 0xac00 && last <= 0xd7a3;
  const jong = hangul ? (last - 0xac00) % 28 : 0;
  /* ㄹ 받침은 "역할로"처럼 '로'를 쓴다 */
  const final = jong !== 0 && !(withFinal === '으로' && jong === 8);
  return `${word}${final ? withFinal : noFinal}`;
}

export default function EntityPage() {
  const { id } = useParams();
  const { entities, policies, skills, scenarios, evals, identity, screens, components, setPreviewCase, addEntityState, resolveSuggestion, resolved, updateEntity, confirmItem } = useProject();
  const [tab, setTab] = useState('속성 · 상태');
  /* 엔티티의 영역: 이 엔티티를 쓰는 시나리오의 영역. 공통 엔티티는 "공통" */
  const groupOf = (e: Entity) => (e.common ? '공통' : scenarios.find((sc) => sc.entityId === e.id)?.domain ?? '기타');

  const entity = entities.find((e) => e.id === id);
  /* 이 엔티티가 조립 결과에서 어떤 디자인 컴포넌트로 그려지는지: 조립 메시지에서 자동 집계 (화면은 자산이 아니므로 사람이 지정하지 않는다) */
  const usedComponents = useMemo(() => {
    if (!entity) return [] as { component: DesignComponent; screens: string[] }[];
    const out = new Map<string, { component: DesignComponent; screens: string[] }>();
    for (const sc of screens) {
      if (!sc.entities.includes(entity.name) || !sc.a2ui) continue;
      const json = JSON.stringify(sc.a2ui.messages);
      for (const c of components) {
        if (!json.includes(`"component":"${c.key}"`)) continue;
        const hit = out.get(c.id) ?? { component: c, screens: [] };
        hit.screens.push(sc.title);
        out.set(c.id, hit);
      }
    }
    return [...out.values()];
  }, [entity, screens, components]);
  /* 같은 내용을 조립 자리(결재함 · 결재 상세 …)별로 묶어 보여준다 */
  const usedByScreen = useMemo(() => {
    const rows = new Map<string, DesignComponent[]>();
    for (const u of usedComponents) for (const sc of u.screens) rows.set(sc, [...(rows.get(sc) ?? []), u.component]);
    return [...rows.entries()].map(([screen, components]) => ({ screen, components }));
  }, [usedComponents]);
  /* 우측 미리보기: 이 엔티티를 쓰는 첫 시나리오의 발화. 속성 · 상태를 고치면 바로 다시 조립돼 보인다 */
  const entityScenario = useMemo(() => (entity ? scenarios.find((sc) => sc.entityId === entity.id) : undefined), [entity, scenarios]);
  const previewId = useMemo(() => {
    if (!entityScenario) return null;
    const sid = entityScenario.id;
    return evals.find((e) => e.scenarioId === sid && PREVIEW_CASES.some((c) => c.id === e.id))?.id ?? evals.find((e) => e.scenarioId === sid)?.id ?? sid;
  }, [entityScenario, evals]);
  useEffect(() => { if (entity) setPreviewCase(previewId); }, [entity, previewId, setPreviewCase]);
  const entitySkills = useMemo(() => (entity ? skillsOfEntity(entity, scenarios, skills) : []), [entity, scenarios, skills]);
  const entityPolicies = useMemo(() => (entity ? policiesOfEntity(entity, scenarios, skills, policies) : []), [entity, scenarios, skills, policies]);
  /* 이 엔티티를 따르는 도메인 컴포넌트의 변형이 상태를 다 덮는지 (디자인 탭의 불일치 경고와 같은 계산) */
  const variantGaps = useMemo(() => {
    if (!entity) return [] as { component: DesignComponent; missing: string[] }[];
    return components.flatMap((c) => {
      if (c.entity !== entity.id) return [];
      const missing = entity.states.map((st) => st.label).filter((l) => !c.variants.includes(l));
      return missing.length ? [{ component: c, missing }] : [];
    });
  }, [entity, components]);
  if (!id) {
    return (
      <Workspace side={<TaskPlanSide />} aside={<LivePreview empty={{ title: '항목을 고르면 그 화면이 여기 뜹니다' }} />}>
        <PageHead title="엔티티" meta={`엔티티 ${entities.length}`} />
        <AssetList
          storageKey="entities"
          groupOrder={identity.domains}
          rows={entities.map((e) => ({ id: e.id, title: <strong>{e.name}</strong>, text: `${e.name} ${e.status}`, group: groupOf(e), status: reviewStatus(e.review), review: e.review, to: `/plan/entities/${e.id}`, meta: `항목 ${e.fields.length} · 상태 ${e.states.length}${e.status !== '확정' ? ` · ${e.status}` : ''}` }))}
          metaLabel="구성"
        />
      </Workspace>
    );
  }
  const dupIds = new Set((entity?.fields ?? []).map((f) => f.id.trim()).filter((id, i, a) => id && a.indexOf(id) !== i));
  if (!entity) return <Navigate to="/plan/entities" replace />;

  const suggestion = entity.aiSuggestion;
  const suggestionResolved = suggestion ? resolved[suggestion.id] : undefined;
  const patch = (fn: (e: Entity) => Entity) => updateEntity(entity.id, fn);
  const setField = (i: number, key: 'id' | 'label' | 'type' | 'rule', v: string) => patch((e) => ({
    ...e,
    fields: e.fields.map((f, j) => {
      if (j !== i) return f;
      const next = { ...f, [key]: v };
      /* ID 는 사람이 치지 않는다. 새 항목(임시 ID)의 이름이 정해지면 에이전트가 ID 를 고른다 */
      if (key === 'label' && isTempId(f.id)) next.id = idForLabel(v) ?? f.id;
      if (key === 'type' && v === '코드') next.required = false;
      return next;
    }),
  }));

  return (
    <Workspace
      side={<TaskPlanSide />}
      aside={<LivePreview empty={{ title: '이 엔티티를 쓰는 시나리오가 없어 조립할 화면이 없습니다', note: `${withJosa(entity.name, '은', '는')} 다른 엔티티의 화면 안에 ${withJosa(entity.fields.filter((f) => f.type !== '코드').slice(0, 2).map((f) => f.label).join(' · ') || '항목', '으로', '로')} 들어갑니다. 시나리오 맵에서 이 엔티티를 쓰는 시나리오를 만들면 여기에 화면이 뜹니다.` }} />}
    >
      <DetailNav list={{ to: '/plan/entities', label: '엔티티' }} storageKey="entities" crumbs={[groupOf(entity), entity.name]} ids={entities.map((e) => e.id)} current={entity.id} toOf={(x) => `/plan/entities/${x}`} />
      <PageHead
        eyebrow={<span className="mono">{entity.id}</span>}
        title={
          <>
            <Field size="title" value={entity.name} onChange={(v) => patch((e) => ({ ...e, name: v }))} />
            {entity.common && <Pill muted>공통 · 전 영역</Pill>}
            {/* 초안 · 검토 중 같은 상태는 오른쪽 확정 점과 겹쳐서 빼고, 베이스에서 뺀 것만 알린다 */}
            {entity.status === '베이스 제외' && <Pill muted>베이스 제외</Pill>}
            <ConfirmControl review={entity.review} onConfirm={() => confirmItem('entity', entity.id)} />
          </>
        }
      />
      <Tabs items={['속성 · 상태', '화면 표시 규칙', '변경 이력']} value={tab} onChange={setTab} />

      {tab === '속성 · 상태' && (
        <>
          <SectionHead title="속성" action={<Button onClick={() => patch((e) => ({ ...e, fields: [...e.fields, { id: `f${e.fields.length + 1}`, label: '', type: '텍스트', required: false, rule: '' }] }))}>+ 속성 추가</Button>} />
          <div className="table-scroll"><table className="table">
            <thead>
              <tr><th className="fit">ID</th><th className="fit">속성명</th><th className="fit" title="화면에서 보여 주고 입력받는 방식 (DB 타입 아님). 선택 = 코드값이나 다른 엔티티에서 고름 · 코드 = 시스템이 부여하는 키(에이전트가 정함, 수정 불가)">유형</th><th className="fit" title="입력 폼에서 사용자가 꼭 채워야 하는지. * 표시 · 미입력 시 저장 불가. DB 필수 여부 · 화면 노출 여부와는 별개">입력 필수(*)</th><th>입력 규칙 · 예시</th><th className="fit"></th></tr>
            </thead>
            <tbody>
              {entity.fields.map((f, i) => (
                <tr key={i}>
                  {/* 같은 엔티티 안에서 항목 ID 가 겹치면 빨간 테두리. 다른 엔티티와는 겹쳐도 된다 */}
                  <td className="mono fit"><span className={`field-id${dupIds.has(f.id) ? ' invalid' : ''}${isTempId(f.id) ? ' temp' : ''}`} title={dupIds.has(f.id) ? `"${f.id}" ID 가 중복됩니다. 속성명을 다르게 적어야 합니다` : isTempId(f.id) ? '속성명을 입력하면 에이전트가 ID 를 부여합니다' : '에이전트가 부여한 ID · 화면 JSON 과 데이터 바인딩 키'}>{isTempId(f.id) ? '—' : f.id}</span></td>
                  <td className="fit"><Field value={f.label} onChange={(v) => setField(i, 'label', v)} /></td>
                  {/* 코드(시스템 키)는 에이전트가 정한 유형. 사람이 다른 유형으로 바꾸거나 새로 코드로 만들지 않는다 */}
                  <td className="fit">{f.type === '코드'
                    ? <span className="legend" title="시스템이 부여하는 키입니다. 유형은 에이전트가 정하며 바꿀 수 없습니다">코드</span>
                    : <FieldSelect value={f.type} options={['텍스트', '숫자', '원', '날짜', '일시', '사람', '상태', '선택']} onChange={(v) => setField(i, 'type', v)} />}</td>
                  {/* 코드 유형 = 시스템이 부여하는 키. 사용자가 입력하지 않으니 입력 필수는 고정 */}
                  <td className="fit">{f.type === '코드'
                    ? <span className="legend" title="코드 유형은 시스템이 부여하는 키입니다. 입력 폼에 없으므로 입력 필수를 정하지 않습니다">— 시스템 부여</span>
                    : <FieldSelect value={f.required ? '필수' : '선택'} options={['필수', '선택']} onChange={(v) => patch((e) => ({ ...e, fields: e.fields.map((x, j) => (j === i ? { ...x, required: v === '필수' } : x)) }))} />}</td>
                  <td><Field value={f.rule} onChange={(v) => setField(i, 'rule', v)} placeholder="예: 최대 40자 · 천 단위 구분 · 미입력 시 '—'" /></td>
                  <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => patch((e) => ({ ...e, fields: e.fields.filter((_, j) => j !== i) }))}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>

          <SectionHead title="상태 · 액션" action={<Button onClick={() => addEntityState(entity.id, `state${entity.states.length + 1}`, '새 상태', '행동 미정')}>+ 상태 추가</Button>} />
          {/* 상태 표: 한 줄에 상태 하나. 어디서 오는지(이전 상태) · 누가 뭘 누를 수 있는지(액션) · 넘어간 뒤 어떻게 되는지(전이 후) */}
          <div className="table-scroll"><table className="table state-table">
            <thead>
              <tr><th className="fit">상태</th><th className="fit">이전 상태</th><th className="fit">액션 (역할)</th><th>전이 후</th><th className="fit"></th></tr>
            </thead>
            <tbody>
              {entity.states.map((st) => {
                const setState = (fn: (x: typeof st) => typeof st) => patch((e) => ({ ...e, states: e.states.map((x) => (x.key === st.key ? fn(x) : x)) }));
                return (
                  <tr key={st.key}>
                    <td className="fit">
                      <Field width={110} value={st.label} onChange={(v) => setState((x) => ({ ...x, label: v }))} />
                      <div className="field-id">{st.key}</div>
                    </td>
                    <td className="fit">
                      <FieldSelect width={110} value={st.from ?? ''} options={['', ...entity.states.filter((x) => x.key !== st.key).map((x) => x.key)]} onChange={(v) => setState((x) => ({ ...x, from: v || undefined }))} />
                      <div className="field-id">{st.from ? entity.states.find((x) => x.key === st.from)?.label ?? st.from : '시작 상태'}</div>
                    </td>
                    <td className="fit">
                      <div className="action-list">
                        {st.actions.map((a, ai) => (
                          <div key={ai} className="action-row">
                            <Field width={110} value={a.label} onChange={(v) => setState((x) => ({ ...x, actions: x.actions.map((y, j) => (j === ai ? { ...y, label: v } : y)) }))} />
                            <FieldSelect width={100} value={a.role} options={identity.roles} onChange={(v) => setState((x) => ({ ...x, actions: x.actions.map((y, j) => (j === ai ? { ...y, role: v } : y)) }))} />
                            <button type="button" className="row-del" aria-label="액션 삭제" onClick={() => setState((x) => ({ ...x, actions: x.actions.filter((_, j) => j !== ai) }))}>×</button>
                          </div>
                        ))}
                        <button type="button" className="link-btn" onClick={() => setState((x) => ({ ...x, actions: [...x.actions, { label: '새 액션', role: identity.roles[0] }] }))}>+ 액션</button>
                      </div>
                    </td>
                    <td><Field value={st.after} placeholder="예: 대리인에게 권한 위임" onChange={(v) => setState((x) => ({ ...x, after: v }))} /></td>
                    <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => patch((e) => ({ ...e, states: e.states.filter((x) => x.key !== st.key) }))}>×</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
          <p className="legend">상태별로 역할에 따라 가능한 액션을 정의합니다.<br />상태는 디자인 컴포넌트의 변형(Variant) 기준이 되며, 상태를 추가하면 디자인 워크스페이스에 불일치 경고가 표시됩니다.</p>
          {/* 속성 · 상태를 다 적었으면 에이전트가 분석해서 화면 표시 규칙을 쓰고 그 탭으로 넘어간다 */}
          <div className="tab-foot">
            <Button variant="primary" onClick={() => { patch((e) => ({ ...e, displayRules: deriveDisplayRules(e, { locale: identity.locale, extra: e.common ? commonEntities.find((c) => c.id === e.id)?.displayRules : undefined }) })); setTab('화면 표시 규칙'); }}>AI 분석 후 화면 표시 규칙 반영</Button>
          </div>
        </>
      )}

      {tab === '화면 표시 규칙' && (
        <>
          <SectionHead title="화면 표시 규칙" />
          <div className="panel">
            <ListEditor numbered items={entity.displayRules} onChange={(items) => patch((e) => ({ ...e, displayRules: items }))} add="규칙 추가" placeholder="예: 마감 2일 이내면 '마감 임박' 배지" />
          </div>
          <p className="legend">에이전트가 속성(유형 · 입력 필수 · 입력 규칙)과 상태(액션 · 전이)를 분석해 작성한 규칙입니다.<br />속성이나 상태를 수정했으면 "AI 분석 후 다시 반영"으로 갱신하고, 필요한 줄만 직접 수정합니다.<br />스킬의 화면 조립과 정책 카드가 이 규칙을 참조합니다.</p>
          <div className="tab-foot">
            <Button variant="primary" onClick={() => patch((e) => ({ ...e, displayRules: deriveDisplayRules(e, { locale: identity.locale, extra: e.common ? commonEntities.find((c) => c.id === e.id)?.displayRules : undefined }) }))}>AI 분석 후 다시 반영</Button>
          </div>
        </>
      )}

      {tab === '변경 이력' && (
        <div className="table-scroll"><table className="table history-table">
          <thead><tr><th className="fit">버전</th><th>변경</th><th className="fit">일자</th></tr></thead>
          <tbody>
            {entity.history.map((h) => (
              <tr key={h.version}><td className="mono fit">{h.version}</td><td>{h.note}</td><td className="fit">{h.date}</td></tr>
            ))}
          </tbody>
        </table></div>
      )}

      {suggestion && (
        <AiPanel
          floating
          key={suggestion.id}
          id={suggestion.id}
          eyebrow={`AI 제안 · ${suggestion.source}`}
          message={suggestion.message}
          resolved={suggestionResolved}
          onPrimary={() => { addEntityState(entity.id, 'hold', '보류', '재검토 (승인권자)'); resolveSuggestion(suggestion.id, '추가'); }}
          onSecondary={() => resolveSuggestion(suggestion.id, '무시')}
        />
      )}

      <PageDetail split>
        <div>
        <h4>쓰이는 컴포넌트</h4>
        {usedByScreen.length > 0 ? (
          <div className="used-comps">
            {usedByScreen.map((row) => (
              <div key={row.screen} className="used-row">
                <span className="k">{row.screen}</span>
                <div className="chip-row">
                  {row.components.map((c) => <Link key={c.id} to={`/design?tab=컴포넌트&cmp=${c.id}`} className="pill" title={c.key}>{c.name}</Link>)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="legend">없음 · 이 엔티티를 쓰는 시나리오가 생기면 조립 결과에서 집계됩니다</div>
        )}
        {variantGaps.map((g) => (
          <LinkList key={g.component.id} items={[{ to: `/design?tab=컴포넌트&cmp=${g.component.id}`, label: `${g.component.name} 변형에 상태 "${g.missing.join(', ')}" 없음`, warn: true }]} />
        ))}
        </div>

        <div>
        <h4>참조 스킬</h4>
        <LinkList items={entitySkills.map((k) => ({ to: `/plan/skills/${k.id}`, label: k.id, mono: true }))} />
        {entitySkills.length === 0 && <div className="legend">없음</div>}

        <h4>적용 정책</h4>
        <LinkList items={entityPolicies.map((p) => ({ to: `/plan/policies/${p.id}`, label: `${p.id} ${p.title}` }))} />
        {entityPolicies.length === 0 && <div className="legend">없음</div>}

        {entity.customerComment && (
          <>
            <h4>고객 의견</h4>
            <div className="quote-box">{entity.customerComment}</div>
          </>
        )}
        </div>
      </PageDetail>
    </Workspace>
  );
}
