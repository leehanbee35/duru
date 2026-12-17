import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, Chip, ConfirmControl, Field, ListEditor, PageDetail, PageHead, LinkList, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Role } from '../../data/project';
import { PREVIEW_CASES } from '../../a2ui/messages';
import { reviewStatus } from '../../components/AssetList';

export default function ScenarioMapPage() {
  const { scenarios, entities, updateScenario, identity, evals, setPreviewCase, confirmItem } = useProject();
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
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const filtering = q.trim() !== '' || domainFilter !== '전체' || status !== '전체' || role !== '전체';
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return scenarios.filter((s) => (role === '전체' || s.roles.includes(role)) && (domainFilter === '전체' || s.domain === domainFilter) && (status === '전체' || reviewStatus(s.review) === status) && (!needle || `${s.id} ${s.title} ${s.domain} ${s.utterances.join(' ')}`.toLowerCase().includes(needle)));
  }, [scenarios, role, q, domainFilter, status]);
  const selected = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
  const shownDomains = domainFilter === '전체' ? DOMAINS : DOMAINS.filter((d) => d === domainFilter);
  const isOpen = (d: string) => opened[d] ?? (!MANY || filtering || d === selected?.domain);
  const toggleOpen = (d: string) => setOpened((o) => ({ ...o, [d]: !isOpen(d) }));
  const entity = entities.find((e) => e.id === selected?.entityId);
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
      <div className="asset-filters">
        <input className="field" placeholder="ID · 제목 · 발화 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="검색" />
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div className="chip-row">
          <span className="lbl">역할</span>
          {ROLES.map((r) => (
            <Chip key={r} active={role === r} onClick={() => setRole(r)}>{r}</Chip>
          ))}
        </div>
        <span className="legend">실선 = 스킬 연결됨 · 점선 = 스킬 없음 · 그림자 = 보고 있는 시나리오</span>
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
                      onClick={() => { setSelectedId(s.id); setPreviewCase(caseFor(s.id)); }}
                    >
                      <div className="t"><StatusDot review={s.review} /> {s.title}</div>
                      <div className="s">발화 예시 {s.utterances.length} · {s.status}</div>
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
                        <span className="lbl">역할</span>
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
                      <LinkList
                        items={[
                          ...(entity ? [{ to: `/plan/entities/${entity.id}`, label: `엔티티 · ${entity.name}` }] : []),
                          ...(selected.skillId ? [{ to: `/plan/skills/${selected.skillId}`, label: `스킬 · ${selected.skillId}`, mono: true }] : [{ to: '/plan/skills', label: '스킬 · 아직 연결되지 않음' }]),
                          { to: `/plan/evals?scenario=${selected.id}`, label: `평가 시나리오 ${selected.evalCount}개` },
                        ]}
                      />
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
