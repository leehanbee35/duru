import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { NavGroup, TaskPlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, LinkList, PageHead, Pill, SectionHead, SourceModal, Tabs } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import { entityJson, entityMarkdown } from '../../a2ui/source';

export default function EntityPage() {
  const { id } = useParams();
  const { entities, policies, skills, save, dirty, addEntityState, resolveSuggestion, resolved, customerAssets } = useProject();
  const [tab, setTab] = useState('항목 · 상태');
  const [showSource, setShowSource] = useState(false);

  if (!id) return <Navigate to={`/plan/entities/${entities[0].id}`} replace />;
  const entity = entities.find((e) => e.id === id);
  if (!entity) return <Navigate to="/plan/entities" replace />;

  const pendingStates = entity.states.filter((s) => !s.from);
  const targets = entity.states.filter((s) => s.from);
  const pendingAssets = customerAssets.filter((a) => a.status === '대기').length;
  const suggestion = entity.aiSuggestion;
  const suggestionResolved = suggestion ? resolved[suggestion.id] : undefined;

  return (
    <Workspace
      side={<TaskPlanSide extra={<NavGroup title="고객 자료" items={[]} dashed={{ label: '추출 검토 대기', count: pendingAssets + 1 }} />} />}
      aside={
        <>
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
            <div style={{ fontWeight: 700, fontSize: 15 }}>{entity.component.name}</div>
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
        </>
      }
    >
      <PageHead
        eyebrow={`엔티티 · ${entity.id}`}
        title={
          <>
            {entity.name}
            <Pill>{entity.status}</Pill>
          </>
        }
        actions={
          <>
            <Button onClick={() => setShowSource(true)}>AI용 원본 보기</Button>
            <Button variant="primary" onClick={save} disabled={!dirty}>변경 저장</Button>
          </>
        }
      />
      <Tabs items={['항목 · 상태', '표시 규칙', '변경 이력']} value={tab} onChange={setTab} />

      {tab === '항목 · 상태' && (
        <>
          <SectionHead title="항목" action={<Button>+ 항목 추가</Button>} />
          <table className="table">
            <thead>
              <tr><th>ID</th><th>라벨</th><th>타입</th><th>필수</th><th>규칙</th></tr>
            </thead>
            <tbody>
              {entity.fields.map((f) => (
                <tr key={f.id}>
                  <td className="mono">{f.id}</td>
                  <td>{f.label}</td>
                  <td>{f.type}</td>
                  <td>{f.required ? '필수' : '선택'}</td>
                  <td>{f.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <SectionHead title="상태와 행동" action={<Button onClick={() => addEntityState(entity.id, `state${entity.states.length + 1}`, '새 상태', '행동 미정')}>+ 상태 추가</Button>} />
          <div className="panel" style={{ padding: 0 }}>
            <div className="state-diagram">
              <div>
                {pendingStates.map((s) => (
                  <div key={s.key} className="state-node">
                    <div className="k">{s.label}</div>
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
                    <span className="k">{s.label}</span> <span className="c">· {s.after}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="legend">상태와 상태별 행동이 디자인 컴포넌트의 Variant 기준이 돼요. 상태를 추가하면 디자인 워크스페이스에 불일치 경고가 뜹니다.</p>
        </>
      )}

      {tab === '표시 규칙' && (
        <>
          <SectionHead title="표시 규칙" action={<Button>+ 규칙 추가</Button>} />
          <div className="panel">
            {entity.displayRules.map((r, i) => (
              <div key={i} className="step"><span className="n">{i + 1}</span><span className="t">{r}</span></div>
            ))}
          </div>
          <p className="legend">표시 규칙은 스킬의 "화면 조립" 단계와 정책 카드의 "화면에 미치는 영향"에서 참조돼요. 미리보기에서 이 규칙이 적용된 화면을 확인할 수 있어요.</p>
        </>
      )}

      {tab === '변경 이력' && (
        <table className="table">
          <thead><tr><th>버전</th><th>변경</th><th>일자</th></tr></thead>
          <tbody>
            {entity.history.map((h) => (
              <tr key={h.version}><td className="mono">{h.version}</td><td>{h.note}</td><td>{h.date}</td></tr>
            ))}
          </tbody>
        </table>
      )}

      <SourceModal
        title={`AI용 원본 · ${entity.name}`}
        open={showSource}
        onClose={() => setShowSource(false)}
        sources={[
          { label: 'Markdown', text: entityMarkdown(entity) },
          { label: 'JSON', text: entityJson(entity) },
          { label: '참조 스킬', text: entity.skills.map((s) => skills.find((k) => k.id === s)?.when ?? s).join('\n\n') || '없음' },
        ]}
      />
    </Workspace>
  );
}
