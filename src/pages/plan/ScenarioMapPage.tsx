import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { Button, Chip, PageHead, LinkList } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Domain, Role } from '../../data/project';

const DOMAINS: Domain[] = ['결재', '고객', '계약'];
const ROLES: (Role | '전체')[] = ['전체', '승인권자', '요청자', '재무팀'];

export default function ScenarioMapPage() {
  const { scenarios, entities, addUtterance } = useProject();
  const [role, setRole] = useState<Role | '전체'>('전체');
  const [selectedId, setSelectedId] = useState(scenarios[0]?.id);
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);

  const visible = useMemo(() => scenarios.filter((s) => role === '전체' || s.roles.includes(role)), [scenarios, role]);
  const selected = scenarios.find((s) => s.id === selectedId) ?? scenarios[0];
  const entity = entities.find((e) => e.id === selected?.entityId);
  const domainCount = new Set(scenarios.map((s) => s.domain)).size;

  const submitUtterance = () => {
    if (!selected || !draft.trim()) return;
    addUtterance(selected.id, draft.trim());
    setDraft('');
    setAdding(false);
  };

  return (
    <Workspace
      side={<TaskPlanSide />}
      aside={<div className="legend">우측 패널 · 준비 중</div>}
    >
      <PageHead
        title="시나리오 맵"
        meta={`업무 영역 ${domainCount} · 시나리오 ${scenarios.length}`}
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

      <div className="board">
        {DOMAINS.map((d) => (
          <div key={d} className="board-col">
            <h3>{d}</h3>
            {visible.filter((s) => s.domain === d).map((s) => (
              <button
                key={s.id}
                type="button"
                className={['node-card', s.skillId ? '' : 'dashed', s.id === selected?.id ? 'selected' : ''].filter(Boolean).join(' ')}
                onClick={() => setSelectedId(s.id)}
              >
                <div className="t">{s.title}</div>
                <div className="s">발화 예시 {s.utterances.length} · {s.status}</div>
              </button>
            ))}
            {visible.filter((s) => s.domain === d).length === 0 && <div className="legend">이 역할의 시나리오가 없어요</div>}
          </div>
        ))}
      </div>

      {selected && (
        <div className="scenario-detail">
          <div>
            <h4>선택한 시나리오</h4>
            <div className="big">{selected.title}</div>
            <div style={{ marginTop: 4 }}>역할: {selected.roles.join(' · ')}</div>

            <h4>발화 예시</h4>
            {selected.utterances.length === 0 && <div className="legend">아직 발화 예시가 없어요. 고객 인터뷰에서 실제 요청 문장을 모아 주세요.</div>}
            {selected.utterances.map((u, i) => (
              <div key={i} className="utterance">{u}</div>
            ))}
            {adding ? (
              <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                <input className="textbox" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="사용자가 실제로 하는 말" onKeyDown={(e) => e.key === 'Enter' && submitUtterance()} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="primary" size="sm" onClick={submitUtterance}>추가</Button>
                  <Button size="sm" onClick={() => setAdding(false)}>취소</Button>
                </div>
              </div>
            ) : (
              <Button onClick={() => setAdding(true)}>+ 발화 추가</Button>
            )}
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
        </div>
      )}

      <p className="legend" style={{ marginTop: 20 }}>
        시나리오는 "사용자가 실제로 하는 요청"이에요. 각 시나리오는 엔티티(대상) 하나와 스킬(절차) 하나에 연결되고, 미리보기 · 검증에서 발화 예시별로 화면을 생성해 확인해요.{' '}
        <Link to="/preview">미리보기 · 검증 열기 →</Link>
      </p>
    </Workspace>
  );
}
