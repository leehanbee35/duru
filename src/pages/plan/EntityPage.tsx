import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, ConfirmControl, Field, FieldSelect, LinkList, ListEditor, PageDetail, PageHead, Pill, SectionHead, Tabs } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Entity } from '../../data/project';
import { AssetList, DetailNav, reviewStatus } from '../../components/AssetList';

export default function EntityPage() {
  const { id } = useParams();
  const { entities, policies, skills, scenarios, identity, addEntityState, resolveSuggestion, resolved, updateEntity, confirmItem } = useProject();
  const [tab, setTab] = useState('항목 · 상태');
  /* 엔티티의 영역: 이 엔티티를 쓰는 시나리오의 영역. 공통 엔티티는 "공통" */
  const groupOf = (e: Entity) => (e.common ? '공통' : scenarios.find((sc) => sc.entityId === e.id)?.domain ?? '기타');

  if (!id) {
    return (
      <Workspace side={<TaskPlanSide />}>
        <PageHead title="엔티티 (업무 대상)" meta={`${entities.length}개 · 항목 · 상태 · 표시 규칙이 디자인 컴포넌트와 화면 조립의 기준`} />
        <AssetList
          storageKey="entities"
          groupOrder={identity.domains}
          rows={entities.map((e) => ({ id: e.id, title: <strong>{e.name}</strong>, text: `${e.name} ${e.status}`, group: groupOf(e), status: reviewStatus(e.review), review: e.review, to: `/plan/entities/${e.id}`, meta: `항목 ${e.fields.length} · 상태 ${e.states.length}${e.status !== '확정' ? ` · ${e.status}` : ''}` }))}
          metaLabel="구성"
        />
      </Workspace>
    );
  }
  const entity = entities.find((e) => e.id === id);
  if (!entity) return <Navigate to="/plan/entities" replace />;

  const pendingStates = entity.states.filter((s) => !s.from);
  const targets = entity.states.filter((s) => s.from);
  const suggestion = entity.aiSuggestion;
  const suggestionResolved = suggestion ? resolved[suggestion.id] : undefined;
  const patch = (fn: (e: Entity) => Entity) => updateEntity(entity.id, fn);
  const setField = (i: number, key: 'id' | 'label' | 'type' | 'rule', v: string) => patch((e) => ({ ...e, fields: e.fields.map((f, j) => (j === i ? { ...f, [key]: v } : f)) }));

  return (
    <Workspace
      side={<TaskPlanSide />}
    >
      <DetailNav list={{ to: '/plan/entities', label: '엔티티' }} storageKey="entities" crumbs={[groupOf(entity), entity.name]} ids={entities.map((e) => e.id)} current={entity.id} toOf={(x) => `/plan/entities/${x}`} />
      <PageHead
        eyebrow={<span className="mono">{entity.id}</span>}
        title={
          <>
            <Field size="title" value={entity.name} onChange={(v) => patch((e) => ({ ...e, name: v }))} />
            {entity.common && <Pill muted>공통 · 전 영역</Pill>}
            <Pill muted={entity.status === '베이스 제외'}>{entity.status}</Pill>
            <ConfirmControl review={entity.review} onConfirm={() => confirmItem('entity', entity.id)} />
          </>
        }
      />
      <Tabs items={['항목 · 상태', '표시 규칙', '변경 이력']} value={tab} onChange={setTab} />

      {tab === '항목 · 상태' && (
        <>
          <SectionHead title="항목" action={<Button onClick={() => patch((e) => ({ ...e, fields: [...e.fields, { id: `field${e.fields.length + 1}`, label: '', type: '텍스트', required: false, rule: '' }] }))}>+ 항목 추가</Button>} />
          <div className="table-scroll"><table className="table">
            <thead>
              <tr><th className="fit">ID</th><th className="fit">라벨</th><th className="fit">타입</th><th className="fit">필수</th><th>규칙</th><th className="fit"></th></tr>
            </thead>
            <tbody>
              {entity.fields.map((f, i) => (
                <tr key={i}>
                  <td className="mono fit"><Field mono value={f.id} onChange={(v) => setField(i, 'id', v)} /></td>
                  <td className="fit"><Field value={f.label} onChange={(v) => setField(i, 'label', v)} /></td>
                  <td className="fit"><FieldSelect value={f.type} options={['텍스트', '원', '사람', '날짜', '숫자', '코드', '선택']} onChange={(v) => setField(i, 'type', v)} /></td>
                  <td className="fit"><FieldSelect value={f.required ? '필수' : '선택'} options={['필수', '선택']} onChange={(v) => patch((e) => ({ ...e, fields: e.fields.map((x, j) => (j === i ? { ...x, required: v === '필수' } : x)) }))} /></td>
                  <td><Field value={f.rule} onChange={(v) => setField(i, 'rule', v)} placeholder="예: 최대 40자" /></td>
                  <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => patch((e) => ({ ...e, fields: e.fields.filter((_, j) => j !== i) }))}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>

          <SectionHead title="상태와 행동" action={<Button onClick={() => addEntityState(entity.id, `state${entity.states.length + 1}`, '새 상태', '행동 미정')}>+ 상태 추가</Button>} />
          <div className="panel" style={{ padding: 0 }}>
            <div className="state-diagram">
              <div>
                {pendingStates.map((s) => (
                  <div key={s.key} className="state-node">
                    <Field value={s.label} onChange={(v) => patch((e) => ({ ...e, states: e.states.map((x) => (x.key === s.key ? { ...x, label: v } : x)) }))} />
                    <div className="c">{s.key}</div>
                  </div>
                ))}
              </div>
              <div className="state-edges">
                {pendingStates.flatMap((s) => s.actions).map((a, i) => (
                  <div key={i}>{a.label} — {a.role}</div>
                ))}
              </div>
              <div className="state-targets">
                {targets.map((s) => (
                  <div key={s.key} className={`state-target${s.label === '새 상태' || s.key === 'hold' ? ' new' : ''}`}>
                    <Field width={90} value={s.label} onChange={(v) => patch((e) => ({ ...e, states: e.states.map((x) => (x.key === s.key ? { ...x, label: v } : x)) }))} />
                    <Field value={s.after} placeholder="전이 후 행동" onChange={(v) => patch((e) => ({ ...e, states: e.states.map((x) => (x.key === s.key ? { ...x, after: v } : x)) }))} />
                    <button type="button" className="row-del" aria-label="삭제" onClick={() => patch((e) => ({ ...e, states: e.states.filter((x) => x.key !== s.key) }))}>×</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="legend">상태와 상태별 행동이 디자인 컴포넌트의 Variant 기준이 됩니다. 상태를 추가하면 디자인 워크스페이스에 불일치 경고가 뜹니다.</p>
        </>
      )}

      {tab === '표시 규칙' && (
        <>
          <SectionHead title="표시 규칙" />
          <div className="panel">
            <ListEditor numbered items={entity.displayRules} onChange={(items) => patch((e) => ({ ...e, displayRules: items }))} add="규칙 추가" placeholder="예: 마감 2일 이내면 '마감 임박' 배지" />
          </div>
          <p className="legend">표시 규칙은 스킬의 "화면 조립" 단계와 정책 카드의 "화면에 미치는 영향"에서 참조됩니다. 미리보기에서 이 규칙이 적용된 화면을 확인할 수 있습니다.</p>
        </>
      )}

      {tab === '변경 이력' && (
        <div className="table-scroll"><table className="table">
          <thead><tr><th className="fit">버전</th><th>변경</th><th className="fit">일자</th></tr></thead>
          <tbody>
            {entity.history.map((h) => (
              <tr key={h.version}><td className="mono fit">{h.version}</td><td>{h.note}</td><td className="fit">{h.date}</td></tr>
            ))}
          </tbody>
        </table></div>
      )}

      <PageDetail>
        {suggestion && (
          <AiPanel
            id={suggestion.id}
            eyebrow={`AI 제안 · ${suggestion.source}`}
            message={suggestion.message}
            resolved={suggestionResolved}
            onPrimary={() => { addEntityState(entity.id, 'hold', '보류', '재검토 (승인권자)'); resolveSuggestion(suggestion.id, '추가'); }}
            onSecondary={() => resolveSuggestion(suggestion.id, '무시')}
          />
        )}

        <h4>디자인 컴포넌트</h4>
        <div className="quote-box">
          <div style={{ fontWeight: 700, fontSize: 16 }}>{entity.component.name}</div>
          {entity.component.mismatch && <div style={{ marginTop: 4 }}>불일치 1건: {entity.component.mismatch}</div>}
          <div style={{ marginTop: 6 }}>
            <LinkList items={[{ to: `/design?component=${entity.component.name}`, label: '디자인 워크스페이스에서 열기 →' }]} />
          </div>
        </div>

        <h4>이 엔티티를 쓰는 스킬</h4>
        <LinkList items={entity.skills.map((s) => ({ to: `/plan/skills/${s}`, label: s, mono: true }))} />
        {entity.skills.length === 0 && <div className="legend">없음</div>}

        <h4>적용 정책</h4>
        <LinkList items={entity.policies.map((p) => ({ to: `/plan/policies/${p}`, label: `${p} ${policies.find((x) => x.id === p)?.title ?? ''}` }))} />
        {entity.policies.length === 0 && <div className="legend">없음</div>}

        {entity.customerComment && (
          <>
            <h4>고객 의견</h4>
            <div className="quote-box">{entity.customerComment}</div>
          </>
        )}
      </PageDetail>
    </Workspace>
  );
}
