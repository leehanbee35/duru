import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, Chip, ConfirmControl, Field, ListEditor, PageDetail, PageHead, LinkList, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Role } from '../../data/project';
import { PREVIEW_CASES } from '../../a2ui/messages';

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
  const [selectedId, setSelectedId] = useState(params.get('select') ?? scenarios[0]?.id);
  useEffect(() => { const q = params.get('select'); if (q) setSelectedId(q); }, [params]);

  const visible = useMemo(() => scenarios.filter((s) => role === '전체' || s.roles.includes(role)), [scenarios, role]);
  const selected = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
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
          <>
            <Button>고객 자료에서 추출</Button>
            <Button variant="primary">+ 시나리오</Button>
          </>
        }
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div className="chip-row">
          <span className="lbl">역할</span>
          {ROLES.map((r) => (
            <Chip key={r} active={role === r} onClick={() => setRole(r)}>{r}</Chip>
          ))}
        </div>
        <span className="legend">실선 = 스킬 연결됨 · 점선 = 스킬 없음</span>
      </div>

      {outside.length > 0 && <p className="legend" style={{ marginBottom: 12 }}>베이스의 업무 영역에 없는 시나리오 {outside.length}개({outside.map((s) => `${s.title}·${s.domain}`).join(', ')})는 열에 안 보여요. 베이스에 영역을 추가하거나 시나리오 영역을 바꿔요.</p>}
      <div className="board">
        {DOMAINS.map((d) => (
          <div key={d} className="board-col">
            <h3>{d}</h3>
            {visible.filter((s) => s.domain === d).map((s) => (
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
            {visible.filter((s) => s.domain === d).length === 0 && <div className="legend">이 역할의 시나리오가 없어요</div>}
          </div>
        ))}
      </div>

      {selected && (
        <PageDetail split>
          <div>
            <h4>선택한 시나리오 · {selected.id} <ConfirmControl review={selected.review} onConfirm={() => confirmItem('scenario', selected.id)} /></h4>
            <Field size="title" value={selected.title} onChange={(v) => updateScenario(selected.id, (sc) => ({ ...sc, title: v }))} />
            <div className="chip-row" style={{ marginTop: 8 }}>
              <span className="lbl">역할</span>
              {identity.roles.map((r) => <Chip key={r} active={selected.roles.includes(r)} onClick={() => toggleRole(r)}>{r}</Chip>)}
            </div>

            <h4>발화 예시</h4>
            {selected.utterances.length === 0 && <div className="legend">아직 발화 예시가 없어요. 고객 인터뷰에서 실제 요청 문장을 모아 주세요.</div>}
            <ListEditor items={selected.utterances} onChange={(items) => updateScenario(selected.id, (sc) => ({ ...sc, utterances: items }))} add="발화 추가" placeholder="사용자가 실제로 하는 말" />
          </div>
          <div>
            <h4>연결</h4>
            <LinkList
              items={[
                ...(entity ? [{ to: `/plan/entities/${entity.id}`, label: `엔티티 · ${entity.name}` }] : []),
                ...(selected.skillId ? [{ to: `/plan/skills/${selected.skillId}`, label: `스킬 · ${selected.skillId}`, mono: true }] : [{ to: '/plan/skills', label: '스킬 · 아직 연결되지 않음' }]),
                { to: `/plan/evals?scenario=${selected.id}`, label: `평가 시나리오 ${selected.evalCount}개` },
              ]}
            />
            <div className="quote-box" style={{ marginTop: 20 }}>
              {selected.status === '합의됨' ? '고객 합의: 2026-12-11 · [고객 담당자]' : '고객 합의: [합의 일자] · [고객 담당자]'}
            </div>
          </div>
        </PageDetail>
      )}

    </Workspace>
  );
}
