import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { reviewDot, REVIEW_LABEL, type Review } from '../data/project';
import { TAB_EDITORS, tabOfPath } from '../store/ProjectContext';

/* ───── 공통 UI 조각. 색·간격·폰트는 전부 app.css의 토큰을 쓴다. ───── */

/** 현재 권한이 이 탭을 수정할 수 없을 때 true. Workspace가 건다. 보기만 하는 버튼은 view로 표시해 살려 둔다. */
export const ReadOnlyContext = createContext(false);

export function Button({
  children, variant = 'default', size, onClick, disabled, type = 'button', title, view,
}: {
  children: ReactNode; variant?: 'default' | 'primary' | 'ghost'; size?: 'sm'; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit'; title?: string;
  /** 보기 전용 동작(원본 보기 · 크게 보기). 읽기 전용에서도 눌린다. */
  view?: boolean;
}) {
  const ro = useContext(ReadOnlyContext);
  const cls = ['btn', variant !== 'default' ? variant : '', size ?? ''].filter(Boolean).join(' ');
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled || (ro && !view)} title={ro && !view ? '읽기 전용 권한입니다' : title}>
      {children}
    </button>
  );
}

export function Chip({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={`chip${active ? ' active' : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

export function Pill({ children, muted, mono }: { children: ReactNode; muted?: boolean; mono?: boolean }) {
  return <span className={`pill${muted ? ' muted' : ''}${mono ? ' mono' : ''}`}>{children}</span>;
}

export function Tag({ children, tone }: { children: ReactNode; tone?: 'ok' | 'warn' | 'info' | 'danger' }) {
  return <span className={`tag${tone ? ` ${tone}` : ''}`}>{children}</span>;
}

export function PageHead({ eyebrow, title, meta, actions }: { eyebrow?: ReactNode; title: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="page-eyebrow">{eyebrow}</div>}
        <h1 className="page-title">
          {title}
          {meta && <span className="meta">{meta}</span>}
        </h1>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function SectionHead({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {action && <div className="section-actions">{action}</div>}
    </div>
  );
}

export function Panel({ title, children, hint }: { title?: ReactNode; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="panel">
      {title && <h3>{title}</h3>}
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function InfoBox({ k, v }: { k: ReactNode; v: ReactNode }) {
  return (
    <div className="info-box">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  );
}

export function AiPanel({
  id, eyebrow, message, primary = '추가', secondary = '무시', onPrimary, onSecondary, resolved, link, floating,
}: {
  /** 본문 흐름이 아니라 작업 영역 우측 상단에 떠 있는 팝업. 처리되면 사라진다 */
  floating?: boolean; id?: string; eyebrow: string; message: ReactNode; primary?: string; secondary?: string; onPrimary?: () => void; onSecondary?: () => void; resolved?: '추가' | '무시'; link?: { to: string; label: string };
}) {
  const [closed, setClosed] = useState(false);
  const ro = useContext(ReadOnlyContext);
  const { pathname } = useLocation();
  const tab = tabOfPath(pathname);
  const editors = tab ? TAB_EDITORS[tab].join(' · ') : '';
  if (floating && (resolved || closed)) return null;
  return (
    <div className={`ai-panel${resolved ? ' resolved' : ''}${floating ? ' floating' : ''}`} data-id={id} role={floating ? 'dialog' : undefined} aria-label={floating ? eyebrow : undefined}>
      {floating && <button type="button" className="ai-close" aria-label="닫기" onClick={() => setClosed(true)}>×</button>}
      <div className="k">{eyebrow}</div>
      <div className="m">{message}</div>
      {link && (
        <div style={{ marginBottom: 10 }}>
          <Link to={link.to}>{link.label}</Link>
        </div>
      )}
      {resolved ? (
        <div className="k">처리됨 · {resolved}</div>
      ) : (
        (onPrimary || onSecondary) && (ro ? (
          <div className="k ai-note">{editors ? `${editors} 권한에서 처리할 수 있습니다. 위의 테스트 권한을 바꿔 보세요.` : '읽기 전용 권한입니다.'}</div>
        ) : (
          <div className="actions">
            {onPrimary && <Button variant="primary" size="sm" onClick={onPrimary}>{primary}</Button>}
            {onSecondary && <Button size="sm" onClick={onSecondary}>{secondary}</Button>}
          </div>
        ))
      )}
    </div>
  );
}

export function KvRow({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
  return (
    <div className="kv-row">
      <span>{k}</span>
      <span className={`v${strong ? ' strong' : ''}`}>{v}</span>
    </div>
  );
}

/** 빨간 경고 아이콘(삼각형 !) */
export function WarnIcon() {
  return (
    <svg className="warn-icon" width="14" height="14" viewBox="0 0 16 16" aria-label="주의" role="img">
      <path d="M8 1.5 15 14H1L8 1.5z" fill="var(--color-danger)" />
      <path d="M8 6v4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="12" r="0.9" fill="#fff" />
    </svg>
  );
}

export function LinkList({ items }: { items: { to: string; label: string; mono?: boolean; /** 비어 있거나 연결이 안 된 항목: 빨간 경고 아이콘 */ warn?: boolean }[] }) {
  return (
    <div className="link-list">
      {items.map((it) => (
        <Link key={it.to + it.label} to={it.to} className={[it.mono ? 'mono' : '', it.warn ? 'warn' : ''].filter(Boolean).join(' ') || undefined}>
          {it.label}
          {it.warn && <WarnIcon />}
        </Link>
      ))}
    </div>
  );
}

export function Tabs({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="tabs">
      {items.map((t) => (
        <button key={t} type="button" className={t === value ? 'active' : ''} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}

/** "AI용 원본 보기" 등 긴 텍스트를 보여 주는 모달 */
export function SourceModal({
  title, open, onClose, sources,
}: {
  title: string; open: boolean; onClose: () => void; sources: { label: string; text: string }[];
}) {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (open) { setTab(0); setCopied(false); }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  const current = sources[Math.min(tab, sources.length - 1)];
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="modal-head">
          <strong>{title}</strong>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {sources.length > 1 && (
              <div className="modal-tabs">
                {sources.map((s, i) => (
                  <button key={s.label} type="button" className={i === tab ? 'active' : ''} onClick={() => setTab(i)}>{s.label}</button>
                ))}
              </div>
            )}
            <Button size="sm" onClick={() => { void navigator.clipboard?.writeText(current.text); setCopied(true); }}>{copied ? '복사됨' : '복사'}</Button>
            <Button size="sm" view onClick={onClose}>닫기</Button>
          </div>
        </div>
        <div className="modal-body">
          <pre>{current.text}</pre>
        </div>
      </div>
    </div>
  );
}

export function StatusTag({ status }: { status: string }) {
  const tone = status === '합의됨' || status === '통과' || status === '생성됨' || status === '수신' ? 'ok'
    : status === '검토 중' ? 'info'
    : status === '실패' ? 'danger'
    : undefined;
  return <Tag tone={tone}>{status}</Tag>;
}

/** 페이지 하단 상세 영역 (예전 우측 패널 내용). 두 단으로 흐른다. */
export function PageDetail({ children, split }: { children: ReactNode; split?: boolean }) {
  return <div className={`page-detail${split ? ' split' : ''}`}><div className="page-detail-cols">{children}</div></div>;
}

/** 페이지 상단의 항목 선택 줄: 정책 카드 · 스킬 · 플로우 · 화면처럼 "같은 종류의 항목 여러 개 중 하나"를 고른다. 왼쪽 메뉴는 건드리지 않는다. */
export function ItemStrip({ title, items, add }: { title?: ReactNode; items: { to: string; label: ReactNode; sub?: ReactNode }[]; add?: string }) {
  return (
    <div className="item-strip">
      {title && <span className="lbl">{title}</span>}
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} className={({ isActive }) => `strip-item${isActive ? ' active' : ''}`}>
          {it.sub && <span className="sub">{it.sub}</span>}
          <span>{it.label}</span>
        </NavLink>
      ))}
      {add && <button type="button" className="strip-add">+ {add}</button>}
    </div>
  );
}

/* ───── 편집 입력. 수정 가능한 값은 전부 이걸로 보여준다 ───── */
export function Field({ value, onChange, placeholder, mono, size, width, title, type, inline, invalid }: {
  value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; size?: 'title' | 'sm'; width?: number | string; title?: string; type?: 'text' | 'number' | 'date';
  /** 값이 잘못됨(중복 등): 빨간 테두리. title 에 이유를 넣는다 */
  invalid?: boolean;
  /** 문장 속에 끼워 넣는 입력. 글자 수만큼만 넓어진다. */
  inline?: boolean;
}) {
  // 한글 · 전각은 약 2ch, 그 외는 약 1.1ch로 잡아 글자 수만큼만 넓힌다.
  const inlineWidth = inline ? `${Math.max(4, [...(value || placeholder || '')].reduce((w, c) => w + (c.charCodeAt(0) > 0x7f ? 1.75 : 1.05), 0) + 1.5)}ch` : undefined;
  const ro = useContext(ReadOnlyContext);
  return (
    <input
      type={type ?? 'text'}
      readOnly={ro}
      className={['field', mono ? 'mono' : '', size ? size : '', inline ? 'inline' : '', ro ? 'ro' : '', invalid ? 'invalid' : ''].filter(Boolean).join(' ')}
      value={value}
      placeholder={placeholder}
      title={title}
      aria-invalid={invalid || undefined}
      style={width !== undefined ? { width } : inlineWidth ? { width: inlineWidth } : undefined}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function FieldArea({ value, onChange, rows = 2, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return <textarea className="field area" value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

export function FieldSelect<T extends string>({ value, onChange, options, width }: { value: T; onChange: (v: T) => void; options: readonly T[]; width?: number | string }) {
  const ro = useContext(ReadOnlyContext);
  return (
    <select className="field select" value={value} disabled={ro} style={width !== undefined ? { width } : undefined} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

/** 문자열 목록 편집: 한 줄에 입력 하나, 삭제, 추가 */
export function ListEditor({ items, onChange, placeholder, add = '추가', numbered }: { items: string[]; onChange: (items: string[]) => void; placeholder?: string; add?: string; numbered?: boolean }) {
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const remove = (i: number) => onChange(items.filter((_, j) => j !== i));
  return (
    <div className="list-editor">
      {items.map((it, i) => (
        <div key={i} className="list-row">
          {numbered && <span className="n">{i + 1}</span>}
          <Field value={it} onChange={(v) => set(i, v)} placeholder={placeholder} />
          <button type="button" className="row-del" onClick={() => remove(i)} aria-label="삭제">×</button>
        </div>
      ))}
      <button type="button" className="strip-add" onClick={() => onChange([...items, ''])}>+ {add}</button>
    </div>
  );
}

/** 태그 목록 입력: 칩 + 추가 입력(Enter). 내부 역할 · 업무 영역처럼 짧은 값 여러 개에 쓴다. */
export function TagsField({ items, onChange, placeholder }: { items: string[]; onChange: (items: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    setDraft('');
    if (!v || items.includes(v)) return;
    onChange([...items, v]);
  };
  return (
    <div className="tags-field">
      {items.map((it, i) => (
        <span key={it} className="tag-chip">
          {it}
          <button type="button" aria-label={`${it} 삭제`} onClick={() => onChange(items.filter((_, j) => j !== i))}>×</button>
        </span>
      ))}
      <input
        className="field sm"
        value={draft}
        placeholder={placeholder ?? '추가 후 Enter'}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
        onBlur={add}
      />
    </div>
  );
}

/* ───── 검토 상태 점: 노랑 에이전트 초안 · 파랑 담당자 작성 · 초록 확정 ───── */
export function StatusDot({ review, label }: { review?: Review; label?: boolean }) {
  const d = reviewDot(review);
  return (
    <span className="dot-wrap" title={REVIEW_LABEL[d]}>
      <span className={`dot ${d}`} />
      {label && <span className="dot-label">{REVIEW_LABEL[d]}</span>}
    </span>
  );
}

/** 항목 머리의 확정 조작. 확정 전엔 점 + "확정" 버튼, 확정 후엔 초록 알약. */
export function ConfirmControl({ review, onConfirm, compact }: { review?: Review; onConfirm: () => void; compact?: boolean }) {
  const d = reviewDot(review);
  if (d === 'confirmed') {
    if (compact) return <span className="pill confirmed" title={`${review?.confirmedBy} · ${review?.confirmedAt}`}><span className="dot confirmed" />확정</span>;
    return <span className="pill confirmed"><span className="dot confirmed" />확정 · {review?.confirmedBy} · {review?.confirmedAt}</span>;
  }
  return (
    <span className="confirm-ctl">
      <StatusDot review={review} label={!compact} />
      <Button size="sm" variant="primary" onClick={onConfirm}>확정</Button>
    </span>
  );
}
