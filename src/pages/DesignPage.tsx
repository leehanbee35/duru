import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../components/Layout';
import { AiPanel, Button, Field, FieldSelect, InfoBox, ListEditor, PageDetail, PageHead, SectionHead, SourceModal, Tag, TagsField, WarnIcon } from '../components/ui';
import { ComponentSample } from '../components/ComponentSample';
import { useProject } from '../store/ProjectContext';
import { BASIC_NAMES, DOMAIN_COMPONENTS } from '../a2ui/catalog';
import { propsOfComponent } from '../agent/componentProps';
import { AssetList, DetailNav } from '../components/AssetList';
import type { ComponentCategory, DesignComponent, DesignToken, DesignTokens, Entity, Policy, Scenario, ScreenA2ui, Skill } from '../data/project';

const TABS = ['베이스', '토큰', '컴포넌트', '업무 공통 패턴'];
const CATEGORIES: ComponentCategory[] = ['기본 요소', '업무 공통 패턴', '도메인 컴포넌트'];
const BASIC_KEYS = new Set(BASIC_NAMES);
const DESIGN_RULES = ['화면을 그리지 않는다. 토큰과 컴포넌트 명세만 작성한다', '기본 요소는 A2UI 기본 카탈로그를 그대로 쓰고 토큰으로만 덮어쓴다', '도메인 컴포넌트의 Variant는 엔티티 상태와 1:1로 맞춘다', '피그마는 원본이 아니라 미리보기. 원본은 공통 원본 저장소'];

export default function DesignPage() {
  const [params, setParams] = useSearchParams();
  const { entities, tokens, setTokens, patterns, setPatterns, identity, components, updateComponent, setComponents, skills, screens, policies, scenarios } = useProject();
  const tab = TABS.includes(params.get('tab') ?? '') ? (params.get('tab') as string) : params.get('component') ? '컴포넌트' : '베이스';
  const setTab = (t: string) => setParams((p) => { p.set('tab', t); return p; });
  const focusKey = params.get('component');
  /* cmp 가 없으면 목록. 고른 것만 상세 */
  const selectedId = params.get('cmp') ?? components.find((c) => c.key === focusKey)?.id;
  const selected = components.find((c) => c.id === selectedId);
  const select = (id: string) => setParams((p) => { p.set('tab', '컴포넌트'); p.set('cmp', id); p.delete('component'); return p; });

  const allTokens = useMemo(() => (Object.keys(tokens) as (keyof DesignTokens)[]).flatMap((g) => tokens[g]), [tokens]);
  const inCatalog = (key: string) => (DOMAIN_COMPONENTS.some((c) => c.name === key) ? '도메인 등록' : BASIC_KEYS.has(key) ? '기본 카탈로그' : '대기');

  /* 엔티티 상태 ↔ 도메인 컴포넌트 Variant 불일치 */
  const mismatches = components.flatMap((c) => {
    const ent = entities.find((e) => e.id === c.entity);
    if (!ent) return [];
    const missing = ent.states.map((s) => s.label).filter((l) => !c.variants.includes(l));
    return missing.length ? [{ component: c, entity: ent, missing }] : [];
  });
  const [later, setLater] = useState<string[]>([]); // "나중에"를 누른 경고는 이 페이지에 있는 동안 다시 띄우지 않는다
  const mismatch = mismatches.find((m) => !later.includes(`${m.component.id}:${m.missing.join(',')}`));

  const addComponent = () => {
    const n = components.length + 1;
    const id = `CMP-${String(900 + n).padStart(3, '0')}`;
    setComponents((list) => [...list, { id, name: '새 컴포넌트', key: `NewComponent${n}`, category: '기본 요소', variants: ['기본'], states: ['기본'], tokens: [], uses: [], a11y: [], figma: '초안' }]);
    select(id);
  };

  return (
    <Workspace
      side={<NavGroup items={TABS.map((t) => ({ to: `/design?tab=${t}`, label: t, active: tab === t, onClick: () => setTab(t) }))} />}
      aside={tab === '컴포넌트' && selected ? (
        <ComponentProps
          key={selected.id}
          c={selected}
          onChange={(fn) => updateComponent(selected.id, fn)}
          onRemove={() => { setComponents((list) => list.filter((x) => x.id !== selected.id)); setParams((p) => { p.delete('cmp'); return p; }); }}
          allTokens={allTokens}
          components={components}
          skills={skills}
          screens={screens}
          entities={entities}
          policies={policies}
          scenarios={scenarios}
          patterns={patterns}
          catalog={inCatalog(selected.key)}
        />
      ) : undefined}
    >
      <PageHead title="디자인 워크스페이스" meta="토큰 → 컴포넌트 → 업무 공통 패턴" actions={tab === '컴포넌트' ? <Button onClick={addComponent}>+ 컴포넌트</Button> : undefined} />

      {tab === '베이스' && (
        <>
          <SectionHead title="디자인이 따르는 바탕" action={<Link to="/plan/base" className="btn">기획 · 베이스 보기</Link>} />
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="브랜드 가이드" v="고객 자료 · 수신 (12-08)" />
            <InfoBox k="서체" v="Pretendard (본문 · 제목) · 모노: ui-monospace" />
            <InfoBox k="채널 · 기준 해상도" v={`${identity.channel} · 1440 / 390`} />
            <InfoBox k="언어 · 지역" v={identity.locale} />
          </div>
          <div className="panel">
            {DESIGN_RULES.map((r, i) => <div key={r} className="step"><span className="n">{i + 1}</span><span className="t">{r}</span></div>)}
            <p className="hint">베이스가 정한 산업 · 사용자 · 채널 위에서 토큰 → 컴포넌트 → 공통 패턴 순서로 쌓습니다.</p>
          </div>
        </>
      )}

      {tab === '토큰' && <TokenTab tokens={tokens} setTokens={setTokens} />}

      {tab === '컴포넌트' && !selected && (
        <AssetList
          storageKey="components"
          groupLabel="분류"
          nameLabel="컴포넌트"
          metaLabel="변형 · 상태"
          rows={components.map((c) => {
            const cat = inCatalog(c.key);
            return { id: c.id, title: <strong>{c.name}</strong>, text: `${c.name} ${c.key} ${c.variants.join(' ')}`, group: c.category, status: cat, to: `/design?tab=컴포넌트&cmp=${c.id}`, meta: <><span className="mono">{c.key}</span> · {c.variants.join(', ')} · {c.states.join(', ')}</>, statusNode: <Tag tone={cat === '대기' ? undefined : 'ok'}>{cat}</Tag> };
          })}
        />
      )}

      {tab === '컴포넌트' && selected && (
        <div className="comp-layout">
          <DetailNav list={{ to: '/design?tab=컴포넌트', label: '컴포넌트' }} storageKey="components" crumbs={[selected.category, selected.name]} ids={components.map((c) => c.id)} current={selected.id} toOf={(x) => `/design?tab=컴포넌트&cmp=${x}`} />
          <ComponentStage key={selected.id} c={selected} onChange={(fn) => updateComponent(selected.id, fn)} catalog={inCatalog(selected.key)} />
        </div>
      )}

      {tab === '업무 공통 패턴' && (
        <>
          <SectionHead title="업무 공통 패턴" />
          <div className="panel">
            <ListEditor numbered items={patterns} onChange={(items) => setPatterns(() => items)} add="패턴 추가" placeholder="예: 목록 + 카드 반복" />
            <p className="hint">패턴은 "어떤 컴포넌트를 어떤 순서로"의 규칙입니다. 스킬의 화면 조립 단계가 이 패턴 이름을 참조합니다.</p>
          </div>
        </>
      )}

      {mismatch && (
        <AiPanel
          floating
          key={`${mismatch.component.id}:${mismatch.missing.join(',')}`}
          eyebrow="불일치 경고 · 엔티티 ↔ 컴포넌트"
          message={`엔티티 '${mismatch.entity.name}'의 상태 '${mismatch.missing.join(', ')}'이(가) ${mismatch.component.name}(${mismatch.component.key}) 변형에 없습니다. 변형에 추가하시겠습니까?`}
          primary="변형에 추가"
          secondary="나중에"
          onPrimary={() => updateComponent(mismatch.component.id, (c) => ({ ...c, variants: [...c.variants, ...mismatch.missing] }))}
          onSecondary={() => setLater((s) => [...s, `${mismatch.component.id}:${mismatch.missing.join(',')}`])}
          link={{ to: `/plan/entities/${mismatch.entity.id}`, label: `엔티티 "${mismatch.entity.name}" 열기` }}
        />
      )}
      <PageDetail>
        <h4>엔티티 ↔ 컴포넌트</h4>
        {mismatches.length > 0 ? (
          <div className="legend">{mismatches.map((m) => `${m.component.name} 변형에 상태 "${m.missing.join(', ')}" 없음`).join(' · ')}</div>
        ) : (
          <div className="legend">도메인 컴포넌트의 변형이 엔티티 상태와 모두 맞습니다.</div>
        )}
        <h4>피그마 동기화</h4>
        <div className="kv-row"><span>토큰 → Variables</span><span className="v strong">동기화됨</span></div>
        <div className="kv-row"><span>컴포넌트 → Figma</span><span className="v">{components.filter((c) => c.figma.includes('대기') || c.figma === '초안').length}건 대기</span></div>
        <h4>A2UI 카탈로그</h4>
        <div className="legend">도메인 컴포넌트 {DOMAIN_COMPONENTS.length}개가 카탈로그에 등록되어 있습니다. 에이전트는 이 이름만 써서 화면을 조립합니다. <Link to="/publish?tab=컴포넌트">빌드에서 코드 보기 →</Link></div>
      </PageDetail>
    </Workspace>
  );
}

/* ───── 토큰 탭 ───── */
function TokenTab({ tokens, setTokens }: { tokens: DesignTokens; setTokens: (fn: (t: DesignTokens) => DesignTokens) => void }) {
  const patch = (group: keyof DesignTokens, i: number, p: Partial<DesignToken>) => setTokens((t) => ({ ...t, [group]: t[group].map((tk, j) => (j === i ? { ...tk, ...p } : tk)) }));
  const remove = (group: keyof DesignTokens, i: number) => setTokens((t) => ({ ...t, [group]: t[group].filter((_, j) => j !== i) }));
  const add = (group: keyof DesignTokens, prefix: string, value: string) => setTokens((t) => ({ ...t, [group]: [...t[group], { name: `${prefix}.${t[group].length + 1}`, value, label: '' }] }));
  const px = (v: string) => Math.min(240, Math.max(4, Number(v.replace(/[^0-9.]/g, '')) || 0) * 3);

  // 색상은 두 열로 나눠 보여준다.
  const half = Math.ceil(tokens.color.length / 2);
  const colorRows = Array.from({ length: half }, (_, r) => [tokens.color[r], tokens.color[r + half]] as const);

  return (
    <>
      <div className="legend" style={{ marginBottom: 8 }}>AI 추출 디자인 시스템 토큰 · 값을 고치면 저장 시점에 미리보기에 반영됩니다</div>
      <SectionHead title={`Color (${tokens.color.length})`} action={<Button size="sm" onClick={() => add('color', 'color.new', '#999999')}>+ 색</Button>} />
      <table className="table token-table">
        <thead><tr><th className="fit">색</th><th className="fit">값</th><th>이름</th><th className="fit"></th><th className="fit">색</th><th className="fit">값</th><th>이름</th><th className="fit"></th></tr></thead>
        <tbody>
          {colorRows.map(([a, b], r) => (
            <tr key={r}>
              {[a, b].map((t, k) => {
                const i = r + k * half;
                return t ? (
                  <ColorCells key={t.name} t={t} onValue={(v) => patch('color', i, { value: v })} onLabel={(v) => patch('color', i, { label: v })} onRemove={() => remove('color', i)} />
                ) : <td key={`e${k}`} colSpan={4} />;
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <SectionHead title={`Typography (${tokens.type.length})`} action={<Button size="sm" onClick={() => add('type', 'type.new', '15px / Regular(400) / Line-height 22px')}>+ 타이포</Button>} />
      <table className="table token-table">
        <tbody>
          {tokens.type.map((t, i) => (
            <tr key={t.name}>
              <td style={{ width: '45%' }}><Field value={t.label ?? ''} onChange={(v) => patch('type', i, { label: v })} placeholder="이름 (예: Page Title (H1))" /></td>
              <td><Field mono value={t.value} onChange={(v) => patch('type', i, { value: v })} placeholder="20px / Bold(700) / Line-height 28px" /></td>
              <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => remove('type', i)}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <SectionHead title={`Spacing (${tokens.space.length})`} action={<Button size="sm" onClick={() => add('space', 'space.new', '16px')}>+ 간격</Button>} />
      <table className="table token-table">
        <tbody>
          {tokens.space.map((t, i) => (
            <tr key={t.name}>
              <td style={{ width: '45%' }}><div className="token-bar-row"><span className="token-bar" style={{ width: px(t.value) }} /><Field mono width={90} value={t.value} onChange={(v) => patch('space', i, { value: v })} /></div></td>
              <td><Field value={t.label ?? ''} onChange={(v) => patch('space', i, { label: v })} placeholder="이름 (예: Page-pad-x)" /></td>
              <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => remove('space', i)}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <SectionHead title={`Radius (${tokens.radius.length})`} action={<Button size="sm" onClick={() => add('radius', 'radius.new', '8px')}>+ 라운드</Button>} />
      <table className="table token-table">
        <tbody>
          {tokens.radius.map((t, i) => (
            <tr key={t.name}>
              <td style={{ width: '45%' }}><div className="token-bar-row"><span className="token-radius" style={{ borderRadius: t.value }} /><Field mono width={90} value={t.value} onChange={(v) => patch('radius', i, { value: v })} /></div></td>
              <td><Field value={t.label ?? ''} onChange={(v) => patch('radius', i, { label: v })} placeholder="이름 (예: R-xs)" /></td>
              <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => remove('radius', i)}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function ColorCells({ t, onValue, onLabel, onRemove }: { t: DesignToken; onValue: (v: string) => void; onLabel: (v: string) => void; onRemove: () => void }) {
  return (
    <>
      <td className="fit"><span className="token-swatch" style={{ background: t.value }} /></td>
      <td className="fit"><Field mono value={t.value} onChange={onValue} /></td>
      <td><Field value={t.label ?? ''} onChange={onLabel} placeholder="이름" title={t.name} /></td>
      <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={onRemove}>×</button></td>
    </>
  );
}

/* ───── 컴포넌트 가운데: 변형 × 상태 격자, 상태별 미리보기, 키보드 검수 ───── */
function ComponentStage({ c, onChange, catalog }: { c: DesignComponent; onChange: (fn: (c: DesignComponent) => DesignComponent) => void; catalog: string }) {
  const [state, setState] = useState(c.states[0] ?? '기본');
  const [variant, setVariant] = useState(c.variants[0] ?? '기본');
  const curState = c.states.includes(state) ? state : c.states[0] ?? '기본';
  const curVariant = c.variants.includes(variant) ? variant : c.variants[0] ?? '기본';
  const gridStates = c.states.slice(0, 3);

  return (
    <div className="comp-stage">
      <div className="comp-stage-head">
        <strong>{c.name}</strong> <span className="mono legend">{c.id}</span> <span className="mono legend">· {c.key}</span>
        <Tag tone={catalog === '대기' ? undefined : 'ok'}>{catalog}</Tag>
      </div>

      <div className="comp-matrix" style={{ gridTemplateColumns: `80px repeat(${gridStates.length}, 1fr)` }}>
        <div />
        {gridStates.map((s) => <div key={s} className="legend center">{s}</div>)}
        {c.variants.map((v) => (
          <ComponentMatrixRow key={v} name={c.key} variant={v} states={gridStates} wide={c.category !== '기본 요소'} />
        ))}
      </div>

      <div className="panel comp-preview">
        <h3>상태별 미리보기</h3>
        {c.variants.length > 1 && (
          <div className="chip-row" style={{ marginBottom: 8 }}>
            <span className="lbl">변형</span>{c.variants.map((v) => <button key={v} type="button" className={`chip${v === curVariant ? ' active' : ''}`} onClick={() => setVariant(v)}>{v}</button>)}
          </div>
        )}
        <div className="state-tabs">
          {c.states.map((s) => <button key={s} type="button" className={s === curState ? 'active' : ''} onClick={() => setState(s)}>{s}</button>)}
        </div>
        <div className="comp-canvas big"><ComponentSample name={c.key} variant={curVariant} state={curState} /></div>

        <h3 style={{ marginTop: 20 }}>키보드 검수</h3>
        <ListEditor items={c.a11y} onChange={(items) => onChange((x) => ({ ...x, a11y: items }))} add="검수 항목" placeholder="예: Tab으로 포커스 이동 · Space로 선택 전환" />
      </div>
    </div>
  );
}

function ComponentMatrixRow({ name, variant, states, wide }: { name: string; variant: string; states: string[]; wide: boolean }) {
  return (
    <>
      <div className="legend">{variant}</div>
      {states.map((s) => <div key={s} className={`comp-canvas${wide ? ' wide' : ''}`}><ComponentSample name={name} variant={variant} state={s} /></div>)}
    </>
  );
}

/* ───── 컴포넌트 우측: 속성, 쓰는 토큰 · 컴포넌트, 쓰이는 곳 ───── */
function ComponentProps({ c, onChange, onRemove, allTokens, components, skills, screens, patterns, catalog, entities, policies, scenarios }: {
  c: DesignComponent; onChange: (fn: (c: DesignComponent) => DesignComponent) => void; onRemove: () => void;
  allTokens: DesignToken[]; components: DesignComponent[]; skills: Skill[];
  screens: { id: string; title: string; sections: { component: string }[]; a2ui?: ScreenA2ui }[]; patterns: string[]; catalog: string;
  entities: Entity[]; policies: Policy[]; scenarios: Scenario[];
}) {
  const [showCode, setShowCode] = useState(false);
  /* 프로퍼티는 카탈로그 스키마 + 조립 결과에서 집계 (읽기 전용) */
  const props = useMemo(() => propsOfComponent(c, { screens, entities, policies, scenarios, skills }), [c, screens, entities, policies, scenarios, skills]);
  const usedBySkills = skills.filter((s) => s.steps.some((st) => (st.tagValue ?? '').includes(c.key) || st.text.includes(c.key) || st.text.includes(c.name)));
  const usedByScreens = screens.filter((s) => s.sections.some((sec) => sec.component.includes(c.key)));
  const usedByPatterns = patterns.filter((p) => p.includes(c.key));
  const usedByComponents = components.filter((x) => x.uses.includes(c.key));
  const tokenOf = (name: string) => allTokens.find((t) => t.name === name);
  const addableTokens = allTokens.filter((t) => !c.tokens.includes(t.name));
  const addableComponents = components.filter((x) => x.key !== c.key && !c.uses.includes(x.key));

  return (
    <div className="comp-props">
      <div className="comp-props-head"><strong>속성</strong><div className="chip-row"><Button size="sm" view onClick={() => setShowCode(true)}>코드 보기</Button><Button size="sm" onClick={onRemove}>삭제</Button></div></div>
      <label>이름<Field value={c.name} onChange={(v) => onChange((x) => ({ ...x, name: v }))} /></label>
      <label>ID<span className="field mono readonly">{c.id}</span></label>
      <label>코드명<Field mono value={c.key} onChange={(v) => onChange((x) => ({ ...x, key: v }))} /></label>
      <label>분류<FieldSelect value={c.category} options={CATEGORIES} onChange={(v) => onChange((x) => ({ ...x, category: v }))} /></label>
      <label>엔티티<Field value={c.entity ?? ''} onChange={(v) => onChange((x) => ({ ...x, entity: v || undefined }))} placeholder="ENT-… 또는 공통" /></label>
      <label>피그마<Field value={c.figma} onChange={(v) => onChange((x) => ({ ...x, figma: v }))} /></label>

      <table className="table compact"><thead><tr><th>이름</th><th>값</th></tr></thead>
        <tbody>
          <tr><td className="fit">변형</td><td><TagsField items={c.variants} onChange={(items) => onChange((x) => ({ ...x, variants: items }))} placeholder="변형 추가" /></td></tr>
          <tr><td className="fit">상태</td><td><TagsField items={c.states} onChange={(items) => onChange((x) => ({ ...x, states: items }))} placeholder="상태 추가" /></td></tr>
        </tbody>
      </table>

      <div className="comp-sub-head"><strong>프로퍼티</strong><span className="legend">카탈로그 · 조립 결과에서 자동 집계</span></div>
      <table className="table compact prop-table"><tbody>
        {props.map((p) => (
          <tr key={p.name} className={p.used ? '' : 'unused'}>
            <td className="mono">{p.name}{p.unknown && <WarnIcon />}</td>
            <td className="legend">{p.to ? <Link to={p.to}>{p.source}</Link> : p.source}</td>
          </tr>
        ))}
        {props.length === 0 && <tr><td colSpan={2} className="legend">없음 · 카탈로그에 없는 코드명입니다. 빌드 탭 카탈로그에 구현이 생기면 여기에 뜹니다.</td></tr>}
      </tbody></table>
      {props.some((p) => p.unknown) && <div className="legend">조립 결과가 넘기는데 카탈로그 스키마에 없는 prop이 있습니다. 런타임 코드에 추가해야 화면에 반영됩니다.</div>}

      <div className="comp-sub-head"><strong>쓰는 토큰</strong>
        {addableTokens.length > 0 && <select className="field select sm" value="" onChange={(e) => e.target.value && onChange((x) => ({ ...x, tokens: [...x.tokens, e.target.value] }))}><option value="">+ 추가</option>{addableTokens.map((t) => <option key={t.name} value={t.name}>{t.label || t.name}</option>)}</select>}
      </div>
      <table className="table compact"><tbody>
        {c.tokens.map((name) => { const t = tokenOf(name); return (
          <tr key={name}><td>{t?.label || name}</td><td className="right">{t?.name.startsWith('color') && <span className="token-swatch sm" style={{ background: t.value }} />}<span className="mono">{t?.value ?? '—'}</span><button type="button" className="row-del" aria-label="삭제" onClick={() => onChange((x) => ({ ...x, tokens: x.tokens.filter((n) => n !== name) }))}>×</button></td></tr>
        ); })}
        {c.tokens.length === 0 && <tr><td colSpan={2} className="legend">없음</td></tr>}
      </tbody></table>

      <div className="comp-sub-head"><strong>쓰는 컴포넌트</strong>
        {addableComponents.length > 0 && <select className="field select sm" value="" onChange={(e) => e.target.value && onChange((x) => ({ ...x, uses: [...x.uses, e.target.value] }))}><option value="">+ 추가</option>{addableComponents.map((x) => <option key={x.key} value={x.key}>{x.name} {x.id}</option>)}</select>}
      </div>
      <table className="table compact"><tbody>
        {c.uses.map((key) => { const x = components.find((y) => y.key === key); return (
          <tr key={key}><td>{x ? <Link to={`/design?tab=컴포넌트&cmp=${x.id}`}>{x.name} <span className="mono legend">{x.id}</span></Link> : <span className="mono">{key}</span>}</td><td className="right"><button type="button" className="row-del" aria-label="삭제" onClick={() => onChange((y) => ({ ...y, uses: y.uses.filter((n) => n !== key) }))}>×</button></td></tr>
        ); })}
        {c.uses.length === 0 && <tr><td colSpan={2} className="legend">없음</td></tr>}
      </tbody></table>

      <div className="comp-sub-head"><strong>쓰이는 곳</strong><span className="legend">스킬 · 조립 결과에서 자동 집계</span></div>
      <table className="table compact"><tbody>
        <tr><td>업무 스킬</td><td className="num">{usedBySkills.length}</td><td>{usedBySkills.map((s) => <Link key={s.id} to={`/plan/skills/${s.id}`} className="mono">{s.id}</Link>)}{usedBySkills.length === 0 && <span className="legend">—</span>}</td></tr>
        <tr><td>조립 결과</td><td className="num">{usedByScreens.length}</td><td>{usedByScreens.map((s) => <span key={s.id}>{s.title}</span>)}{usedByScreens.length === 0 && <span className="legend">—</span>}</td></tr>
        <tr><td>공통 패턴</td><td className="num">{usedByPatterns.length}</td><td>{usedByPatterns.join(', ') || <span className="legend">—</span>}</td></tr>
        <tr><td>컴포넌트</td><td className="num">{usedByComponents.length}</td><td>{usedByComponents.map((x) => <Link key={x.id} to={`/design?tab=컴포넌트&cmp=${x.id}`}>{x.name}</Link>)}{usedByComponents.length === 0 && <span className="legend">—</span>}</td></tr>
      </tbody></table>
      {usedBySkills.length === 0 && usedByScreens.length === 0 && <div className="legend">아직 어떤 스킬 · 조립 결과도 이 컴포넌트를 쓰지 않습니다. 스킬 절차 단계의 값이나 화면 영역 구성에 코드명 <span className="mono">{c.key}</span>을 쓰면 여기에 집계됩니다.</div>}

      <SourceModal title={`코드 · ${c.name} (${c.key})`} open={showCode} onClose={() => setShowCode(false)} sources={[
        { label: '컴포넌트 명세 (JSON)', text: JSON.stringify({ ...c, catalog, usedBy: { skills: usedBySkills.map((s) => s.id), screens: usedByScreens.map((s) => s.id) } }, null, 2) },
        { label: 'A2UI 사용 예', text: JSON.stringify({ component: c.key, id: `${c.key.toLowerCase()}-1`, props: Object.fromEntries(props.map((p) => [p.name, `<${p.name}>`])) }, null, 2) },
      ]} />
    </div>
  );
}
