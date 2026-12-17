import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, Chip, ConfirmControl, Field, ListEditor, PageDetail, PageHead, LinkList, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Role } from '../../data/project';
import { PREVIEW_CASES, resolvePreviewCase, screenForCase } from '../../a2ui/messages';
import { DOMAIN_COMPONENTS } from '../../a2ui/catalog';
import { reviewStatus } from '../../components/AssetList';

export default function ScenarioMapPage() {
  const { scenarios, entities, updateScenario, identity, evals, setPreviewCase, confirmItem, screens, components } = useProject();
  const [params] = useSearchParams();
  // 시나리오를 고르면 우측 미리보기가 그 시나리오의 평가 케이스를 보여준다.
  const caseFor = (sid: string) => evals.find((e) => e.scenarioId === sid && PREVIEW_CASES.some((c) => c.id === e.id))?.id ?? evals.find((e) => e.scenarioId === sid)?.id ?? sid;
  // 열과 역할 필터는 베이스(아이덴티티)에서 온다. 베이스를 바꾸면 여기도 바뀐다.
  const DOMAINS = identity.domains;
  const ROLES: (Role | '전체')[] = ['전체', ...identity.roles];
  const outside = scenarios.filter((s) => !DOMAINS.includes(s.domain));
  const [role, setRole] = useState<Role | '전체'>('전체');
  const [q, setQ] = useState('');
  const [domainFilter, setDomainFilter] = useState('전체');
  const [status, setStatus] = useState('전체');
  const [selectedId, setSelectedId] = useState(params.get('select') ?? scenarios[0]?.id);
  useEffect(() => { const q = params.get('select'); if (q) setSelectedId(q); }, [params]);

  /* 영역이 많아지면(수십 개) 열을 접어 두고, 검색 · 필터에 걸린 열과 고른 시나리오의 열만 편다 */
  const MANY = DOMAINS.length > 6;
  /* 아코디언: 한 번에 한 영역만 연다. null 이면 고른 시나리오의 영역 */
  const [openDomain, setOpenDomain] = useState<string | null | undefined>(undefined);
  const filtering = q.trim() !== '' || domainFilter !== '전체' || status !== '전체' || role !== '전체';
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return scenarios.filter((s) => (role === '전체' || s.roles.includes(role)) && (domainFilter === '전체' || s.domain === domainFilter) && (status === '전체' || reviewStatus(s.review) === status) && (!needle || `${s.id} ${s.title} ${s.domain} ${s.utterances.join(' ')}`.toLowerCase().includes(needle)));
  }, [scenarios, role, q, domainFilter, status]);
  const selected = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
  const shownDomains = domainFilter === '전체' ? DOMAINS : DOMAINS.filter((d) => d === domainFilter);
  const isOpen = (d: string) => !MANY || (openDomain === undefined ? d === selected?.domain : openDomain === d);
  /* 영역을 열면 그 영역의 첫 시나리오를 바로 골라서 상세(메인창)까지 같이 편다 */
  const toggleOpen = (d: string) => {
    const open = !isOpen(d);
    setOpenDomain(open ? d : null);
    if (open && selected?.domain !== d) {
      const first = visible.find((s) => s.domain === d) ?? scenarios.find((s) => s.domain === d);
      if (first) { setSelectedId(first.id); setPreviewCase(caseFor(first.id)); }
    }
  };
  const entity = entities.find((e) => e.id === selected?.entityId);
  /* 이 시나리오가 닿는 화면 · 디자인 컴포넌트 · 빌드 상태. 기획이 디자인 · 빌드까지 이어졌는지 여기서 바로 본다 */
  const linkedCase = selected ? resolvePreviewCase(selected.id, scenarios, evals) : null;
  const linkedScreen = linkedCase ? screenForCase(linkedCase, scenarios, screens) : null;
  const domainNames = new Set(DOMAIN_COMPONENTS.map((c) => c.name));
  const usedKeys = Array.from(new Set((linkedScreen?.a2ui?.messages ?? []).flatMap((m) => ((m as { updateComponents?: { components?: { component?: string }[] } }).updateComponents?.components ?? []).map((c) => c.component ?? '')).filter((k) => domainNames.has(k))));
  const usedCmps = usedKeys.map((k) => ({ key: k, cmp: components.find((c) => c.key === k) }));
  const missingDesign = usedCmps.filter((u) => !u.cmp).map((u) => u.key);
  const domainCount = new Set(scenarios.map((s) => s.domain)).size;

  const toggleRole = (r: Role) => selected && updateScenario(selected.id, (sc) => ({ ...sc, roles: sc.roles.includes(r) ? sc.roles.filter((x) => x !== r) : [...sc.roles, r] }));

  return (
    <Workspace
      side={<TaskPlanSide />}
    >
      <PageHead
        title="시나리오 맵"
        meta={`${identity.industry} ${identity.serviceType} · ${identity.user} 관점 · 업무 영역 ${domainCount} · 시나리오 ${scenarios.length}`}
        actions={
          <Button variant="primary">+ 시나리오</Button>
        }
      />
      <div className="asset-filters" style={{ marginBottom: 24 }}>
        <input className="field" placeholder="ID · 제목 · 발화 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="검색" />
        <select className="field select" value={role} onChange={(e) => setRole(e.target.value as Role | '전체')} aria-label="역할">
          {ROLES.map((r) => <option key={r} value={r}>{r === '전체' ? '역할 전체' : r}</option>)}
        </select>
        <select className="field select" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} aria-label="영역">
          <option value="전체">영역 전체</option>
          {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="field select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="상태">
          <option value="전체">상태 전체</option>
          {['에이전트 초안', '담당자 작성', '확정'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="legend">{visible.length} / {scenarios.length}</span>
        {filtering && <button type="button" className="link-btn" onClick={() => { setQ(''); setDomainFilter('전체'); setStatus('전체'); setRole('전체'); }}>필터 지우기</button>}
      </div>

      {outside.length > 0 && <p className="legend" style={{ marginBottom: 12 }}>베이스의 업무 영역에 없는 시나리오 {outside.length}개({outside.map((s) => `${s.title}·${s.domain}`).join(', ')})는 열에 안 보입니다. 베이스에 영역을 추가하거나 시나리오 영역을 바꿔 주십시오.</p>}
      <div className={`board${MANY ? ' many' : ''}`}>
        {shownDomains.map((d) => {
          const expanded = isOpen(d) && selected?.domain === d;
          const cards = visible.filter((s) => s.domain === d);
          return (
            <div key={d} className={`board-col${isOpen(d) ? '' : ' collapsed'}${expanded ? ' expanded' : ''}`}>
              {MANY ? (
                <button type="button" className={`board-head${isOpen(d) ? ' open' : ''}`} onClick={() => toggleOpen(d)} aria-expanded={isOpen(d)}>
                  <svg className="chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <h3>{d}</h3>
                  <span className="legend count">{cards.length}{scenarios.some((s) => s.domain === d && s.review?.origin === 'agent' && !s.review.confirmedAt) && <span className="dot agent" title="에이전트 초안 있음" />}</span>
                </button>
              ) : (
                <h3>{d}<span className="legend count">{cards.length}</span></h3>
              )}
              {isOpen(d) && (
                <div className="cards">
                  {cards.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={['node-card', s.skillId ? '' : 'dashed', s.id === selected?.id ? 'selected' : ''].filter(Boolean).join(' ')}
                      onClick={() => { setSelectedId(s.id); setPreviewCase(caseFor(s.id)); setOpenDomain(d); }}
                    >
                      <div className="t"><StatusDot review={s.review} /> {s.title}</div>
                      {/* 카드 둘째 줄: 사용자가 실제로 하는 말(첫 발화). 상태는 점으로 이미 보인다 */}
                      <div className="s">{s.utterances[0] ? `“${s.utterances[0]}”` : '발화 예시 없음'}</div>
                    </button>
                  ))}
                  {cards.length === 0 && <div className="legend">조건에 맞는 시나리오가 없습니다</div>}
                </div>
              )}
              {/* 고른 시나리오의 상세는 그 영역 박스 안에서 편다 */}
              {expanded && selected && (
                <div className="col-detail">
                  <PageDetail split>
                    <div>
                      <div className="page-eyebrow mono">{selected.id}</div>
                      <Field size="title" value={selected.title} onChange={(v) => updateScenario(selected.id, (sc) => ({ ...sc, title: v }))} />
                      <div className="chip-row" style={{ marginTop: 8 }}>
                        <span className="lbl" title="이 시나리오를 쓰는 사용자(역할). 역할별로 무엇까지 할 수 있는지는 권한 매트릭스에서">사용자</span>
                        {identity.roles.map((r) => <Chip key={r} active={selected.roles.includes(r)} onClick={() => toggleRole(r)}>{r}</Chip>)}
                      </div>

                      <h4>발화 예시</h4>
                      {selected.utterances.length === 0 && <div className="legend">아직 발화 예시가 없습니다. 고객 인터뷰에서 실제 요청 문장을 모아 주십시오.</div>}
                      <ListEditor items={selected.utterances} onChange={(items) => updateScenario(selected.id, (sc) => ({ ...sc, utterances: items }))} add="발화 추가" placeholder="사용자가 실제로 하는 말" />
                    </div>
                    <div>
                      <div className="col-detail-side-head">
                        <h4>연결</h4>
                        <ConfirmControl review={selected.review} onConfirm={() => confirmItem('scenario', selected.id)} />
                      </div>
                      {/* 기획 → 디자인 → 빌드 순으로 묶어서, 어느 단계가 비었는지 바로 보이게 */}
                      <div className="link-group">
                        <span className="lbl">기획</span>
                        <LinkList
                          items={[
                            ...(entity ? [{ to: `/plan/entities/${entity.id}`, label: `엔티티 · ${entity.name}` }] : []),
                            ...(selected.skillId ? [{ to: `/plan/skills/${selected.skillId}`, label: `스킬 · ${selected.skillId}`, mono: true }] : [{ to: '/plan/skills', label: '스킬 · 아직 연결되지 않음', warn: true }]),
                            { to: `/plan/evals?scenario=${selected.id}`, label: `평가 시나리오 ${selected.evalCount}개`, warn: selected.evalCount === 0 },
                            linkedScreen
                              ? { to: `/page/screens/${linkedScreen.id}`, label: `화면 · ${linkedScreen.title}${linkedScreen.a2ui ? '' : ' · JSON 없음'}`, warn: !linkedScreen.a2ui }
                              : { to: '/page/screens', label: '화면 · 아직 없음', warn: true },
                          ]}
                        />
                      </div>
                      <div className="link-group">
                        <span className="lbl">디자인</span>
                        <LinkList
                          items={[
                            usedCmps.length
                              ? { to: `/design?tab=컴포넌트${usedCmps[0].cmp ? `&cmp=${usedCmps[0].cmp.id}` : ''}`, label: `컴포넌트 · ${usedCmps.map((u) => u.cmp?.name ?? u.key).join(' · ')}${missingDesign.length ? ` · 디자인에 없음 ${missingDesign.length}` : ''}`, warn: missingDesign.length > 0 }
                              : { to: '/design?tab=컴포넌트', label: '컴포넌트 · 쓰는 것 없음', warn: true },
                          ]}
                        />
                      </div>
                      <div className="link-group">
                        <span className="lbl">빌드</span>
                        <LinkList
                          items={[
                            { to: '/publish', label: linkedScreen?.a2ui ? `패키지에 포함 (${linkedScreen.id})` : '화면 JSON 없어 패키지에 안 들어감', warn: !linkedScreen?.a2ui },
                          ]}
                        />
                      </div>
                    </div>
                  </PageDetail>
                </div>
              )}
            </div>
          );
        })}
      </div>

    </Workspace>
  );
}
