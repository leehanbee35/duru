import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProject } from '../store/ProjectContext';
import { REVIEW_LABEL, reviewDot, type Review } from '../data/project';

/**
 * Ctrl+K 전역 검색. 이름이나 ID 일부로 어느 자산이든 바로 간다.
 * 항목이 수백 개가 되면 메뉴를 뒤지는 대신 이걸로 움직인다.
 */
interface Hit { kind: string; id: string; title: string; sub?: string; to: string; review?: Review }

export function CommandPalette() {
  const { scenarios, entities, policies, skills, screens, components } = useProject();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const all = useMemo<Hit[]>(() => [
    { kind: '섹션', id: 'base', title: '베이스', to: '/plan/base' },
    { kind: '섹션', id: 'scenarios', title: '시나리오 맵', to: '/plan/scenarios' },
    { kind: '섹션', id: 'entities', title: '엔티티 (업무 대상)', to: '/plan/entities' },
    { kind: '섹션', id: 'policies', title: '정책 카드', to: '/plan/policies' },
    { kind: '섹션', id: 'permissions', title: '권한 매트릭스', to: '/plan/permissions' },
    { kind: '섹션', id: 'skills', title: '업무 스킬', to: '/plan/skills' },
    { kind: '섹션', id: 'evals', title: '평가 시나리오', to: '/plan/evals' },
    { kind: '섹션', id: 'sitemap', title: 'IA · 사이트맵', to: '/page/sitemap' },
    { kind: '섹션', id: 'screens', title: '화면 정의', to: '/page/screens' },
    { kind: '섹션', id: 'design', title: '디자인 · 토큰', to: '/design?tab=토큰' },
    { kind: '섹션', id: 'design-components', title: '디자인 · 컴포넌트', to: '/design?tab=컴포넌트' },
    { kind: '섹션', id: 'publish', title: '빌드 · 점검', to: '/publish' },
    { kind: '섹션', id: 'history', title: '변경 이력', to: '/history' },
    ...scenarios.map((x) => ({ kind: '시나리오', id: x.id, title: x.title, sub: x.domain, to: `/plan/scenarios?select=${x.id}`, review: x.review })),
    ...entities.map((x) => ({ kind: '엔티티', id: x.id, title: x.name, sub: x.common ? '공통' : undefined, to: `/plan/entities/${x.id}`, review: x.review })),
    ...policies.map((x) => ({ kind: '정책', id: x.id, title: x.title, sub: x.owner, to: `/plan/policies/${x.id}`, review: x.review })),
    ...skills.map((x) => ({ kind: '스킬', id: x.id, title: x.id, sub: scenarios.find((sc) => sc.id === x.scenarioId)?.title, to: `/plan/skills/${x.id}`, review: x.review })),
    ...screens.map((x) => ({ kind: '화면', id: x.id, title: x.title, sub: x.menu, to: `/page/screens/${x.id}`, review: x.review })),
    ...components.map((x) => ({ kind: '컴포넌트', id: x.id, title: x.name, sub: x.key, to: `/design?tab=컴포넌트&cmp=${x.id}` })),
  ], [scenarios, entities, policies, skills, screens, components]);

  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return all.filter((h) => h.kind === '섹션');
    const score = (h: Hit) => {
      const t = h.title.toLowerCase(); const i = h.id.toLowerCase(); const s = (h.sub ?? '').toLowerCase();
      if (t.startsWith(needle) || i.startsWith(needle)) return 0;
      if (t.includes(needle) || i.includes(needle)) return 1;
      if (s.includes(needle)) return 2;
      return -1;
    };
    return all.map((h) => ({ h, s: score(h) })).filter((x) => x.s >= 0).sort((a, b) => a.s - b.s).slice(0, 14).map((x) => x.h);
  }, [all, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (open) { setQ(''); setCursor(0); setTimeout(() => inputRef.current?.focus(), 0); } }, [open]);
  useEffect(() => { setCursor(0); }, [q]);

  const go = (h: Hit) => { setOpen(false); navigate(h.to); };

  return (
    <>
      <button type="button" className="palette-btn" onClick={() => setOpen(true)} title="어디로든 이동 (Ctrl+K)">
        <span>검색</span><kbd>Ctrl K</kbd>
      </button>
      {open && (
        <div className="modal-backdrop palette-backdrop" onClick={() => setOpen(false)}>
          <div className="palette" role="dialog" aria-label="검색" onClick={(e) => e.stopPropagation()}>
            <input
              ref={inputRef}
              className="palette-input"
              placeholder="이름 · ID 로 이동 (시나리오 · 엔티티 · 정책 · 스킬 · 화면 · 컴포넌트)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, hits.length - 1)); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
                else if (e.key === 'Enter' && hits[cursor]) go(hits[cursor]);
              }}
            />
            <ul className="palette-list">
              {hits.length === 0 && <li className="legend">일치하는 항목이 없습니다</li>}
              {hits.map((h, i) => (
                <li key={`${h.kind}-${h.id}`} className={i === cursor ? 'active' : ''} onMouseEnter={() => setCursor(i)} onClick={() => go(h)}>
                  <span className="tag">{h.kind}</span>
                  <span className="t">{h.title}</span>
                  {h.sub && h.sub !== h.title && <span className="legend">{h.sub}</span>}
                  {h.kind !== '섹션' && h.id !== h.title && <span className="legend mono">{h.id}</span>}
                  {h.review && <span className={`dot ${reviewDot(h.review)}`} title={REVIEW_LABEL[reviewDot(h.review)]} style={{ marginLeft: 'auto' }} />}
                </li>
              ))}
            </ul>
            <div className="palette-foot legend">↑↓ 이동 · Enter 열기 · Esc 닫기</div>
          </div>
        </div>
      )}
    </>
  );
}
