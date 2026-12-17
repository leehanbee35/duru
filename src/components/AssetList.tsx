import { useEffect, useMemo, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { StatusDot, Tabs } from './ui';
import type { Review } from '../data/project';
import { REVIEW_LABEL, reviewDot } from '../data/project';

/**
 * 자산 목록(엔티티 · 정책 · 스킬 · 컴포넌트)의 공용 표.
 * 항목이 200개가 돼도 버티도록 검색 · 영역 · 상태 필터로 좁혀 보고, 행을 누르면 상세로 간다.
 * 필터는 주소(q · group · status)에 남아 상세에서 돌아와도 유지되고, 걸러진 순서는 sessionStorage 에 남겨
 * 상세의 "이전 · 다음"이 같은 필터 안에서 움직인다.
 */
export interface AssetRow {
  id: string;
  /** 표에 보이는 이름 */
  title: ReactNode;
  /** 검색용 평문 (이름 · 설명) */
  text: string;
  group: string;
  /** 상태 글자 (필터 값). 기획 자산은 REVIEW_LABEL, 컴포넌트는 카탈로그 상태 */
  status: string;
  review?: Review;
  /** 상태 칸에 그릴 것. 없으면 review 점으로 */
  statusNode?: ReactNode;
  to: string;
  meta?: ReactNode;
}

export const ALL = '전체';
const listKey = (key: string) => `duru:list:${key}`;

export function reviewStatus(r?: Review) { return REVIEW_LABEL[reviewDot(r)]; }

export function AssetList({ rows, storageKey, groupLabel = '영역', idLabel = 'ID', nameLabel = '이름', metaLabel, empty = '항목이 없습니다', groupOrder }: {
  rows: AssetRow[]; storageKey: string; groupLabel?: string; idLabel?: string; nameLabel?: string; metaLabel?: string; empty?: string;
  /** 영역 정렬 순서(베이스의 업무 영역 순). 없는 영역(공통 · 기타)은 뒤로 */
  groupOrder?: string[];
}) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get('q') ?? '';
  const groupParam = params.get('group');
  const status = params.get('status') ?? ALL;
  const set = (k: string, v: string) => setParams((p) => { if (v && v !== ALL) p.set(k, v); else p.delete(k); return p; }, { replace: true });

  /* 영역이 제일 중요한 기준: 영역 순으로 묶어서 보여 준다 */
  /* 공통이 맨 앞, 그다음 베이스 영역 순, 모르는 영역(기타)은 뒤 */
  const rank = (g: string) => { if (g === '공통') return -1; const i = groupOrder?.indexOf(g) ?? -1; return i < 0 ? (groupOrder?.length ?? 0) + 1 : i; };
  const sorted = useMemo(() => (groupOrder ? [...rows].sort((a, b) => rank(a.group) - rank(b.group)) : rows), [rows, groupOrder]); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = useMemo(() => Array.from(new Set(sorted.map((r) => r.group))), [sorted]);
  /* "전체" 탭은 없다. 고른 영역이 없으면 첫 영역 */
  const group = groupParam && groups.includes(groupParam) ? groupParam : groups[0] ?? ALL;
  const statuses = useMemo(() => Array.from(new Set(rows.map((r) => r.status))), [rows]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sorted.filter((r) => (group === ALL || r.group === group) && (status === ALL || r.status === status) && (!needle || `${r.id} ${r.text} ${r.group}`.toLowerCase().includes(needle)));
  }, [sorted, q, group, status]);

  useEffect(() => { try { sessionStorage.setItem(listKey(storageKey), JSON.stringify(filtered.map((r) => r.id))); } catch { /* 저장소 없음 */ } }, [filtered, storageKey]);

  return (
    <>
      {/* 영역은 제일 중요한 기준이라 탭(칩)으로 바로 고른다 */}
      <div className="asset-groups">
        <Tabs items={groups} value={group} onChange={(g) => set('group', g)} />
      </div>
      <div className="asset-filters">
        <input className="field" placeholder={`${idLabel} · ${nameLabel} 검색`} value={q} onChange={(e) => set('q', e.target.value)} aria-label="검색" />
        <select className="field select" value={status} onChange={(e) => set('status', e.target.value)} aria-label="상태">
          <option value={ALL}>상태 {ALL}</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="legend">{filtered.length} / {sorted.filter((r) => r.group === group).length}</span>
        {(q || status !== ALL) && <button type="button" className="link-btn" onClick={() => setParams((p) => { p.delete('q'); p.delete('status'); return p; }, { replace: true })}>필터 지우기</button>}
      </div>
      <table className="table asset-table">
        <thead><tr><th className="fit">{idLabel}</th><th>{nameLabel}</th>{metaLabel && <th>{metaLabel}</th>}<th className="fit">상태</th></tr></thead>
        <tbody>
          {filtered.length === 0 && <tr><td colSpan={metaLabel ? 5 : 4} className="legend" style={{ textAlign: 'center', padding: 24 }}>{empty}</td></tr>}
          {filtered.map((r) => (
            <tr key={r.id} className="clickable" onClick={() => navigate(r.to)}>
              <td className="fit mono legend">{r.id}</td>
              <td><Link to={r.to} className="asset-link" onClick={(e) => e.stopPropagation()}>{r.title}</Link></td>
              {metaLabel && <td className="legend">{r.meta}</td>}
              <td className="fit">{r.statusNode ?? <StatusDot review={r.review} label />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/**
 * 상세 페이지 위의 이동 줄: ← 목록 · 경로(섹션 › 영역 › 이름) · 이전 / 다음.
 * 이전 · 다음은 목록에서 마지막으로 걸러진 순서를 따른다. 그 안에 없으면(직접 링크로 들어옴) 전체 순서.
 */
export function DetailNav({ list, storageKey, crumbs, ids, current, toOf }: {
  list: { to: string; label: string }; storageKey: string; crumbs: ReactNode[]; ids: string[]; current: string; toOf: (id: string) => string;
}) {
  const order = useMemo(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(listKey(storageKey)) ?? 'null') as string[] | null;
      if (saved && saved.includes(current)) return saved.filter((id) => ids.includes(id));
    } catch { /* 무시 */ }
    return ids;
  }, [storageKey, ids, current]);
  const i = order.indexOf(current);
  const prev = i > 0 ? order[i - 1] : undefined;
  const next = i >= 0 && i < order.length - 1 ? order[i + 1] : undefined;
  return (
    <div className="detail-nav">
      <Link to={list.to} className="detail-back">← 목록</Link>
      <span className="crumbs">
        <Link to={list.to}>{list.label}</Link>
        {crumbs.map((c, k) => <span key={k}><span className="sep">›</span>{c}</span>)}
      </span>
      <span className="detail-pager">
        {i >= 0 && <span className="legend">{i + 1} / {order.length}</span>}
        {prev ? <Link to={toOf(prev)} className="btn sm">← 이전</Link> : <span className="btn sm disabled">← 이전</span>}
        {next ? <Link to={toOf(next)} className="btn sm">다음 →</Link> : <span className="btn sm disabled">다음 →</span>}
      </span>
    </div>
  );
}
