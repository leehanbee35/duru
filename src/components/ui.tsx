import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/* ───── 공통 UI 조각. 색·간격·폰트는 전부 app.css의 토큰을 쓴다. ───── */

export function Button({
  children, variant = 'default', size, onClick, disabled, type = 'button', title,
}: {
  children: ReactNode; variant?: 'default' | 'primary' | 'ghost'; size?: 'sm'; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit'; title?: string;
}) {
  const cls = ['btn', variant !== 'default' ? variant : '', size ?? ''].filter(Boolean).join(' ');
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} title={title}>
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
      {action}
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
  id, eyebrow, message, primary = '추가', secondary = '무시', onPrimary, onSecondary, resolved, link,
}: {
  id?: string; eyebrow: string; message: ReactNode; primary?: string; secondary?: string; onPrimary?: () => void; onSecondary?: () => void; resolved?: '추가' | '무시'; link?: { to: string; label: string };
}) {
  return (
    <div className={`ai-panel${resolved ? ' resolved' : ''}`} data-id={id}>
      <div className="k">{eyebrow}</div>
      <div className="m">{message}</div>
      {link && (
        <div style={{ marginBottom: 10 }}>
          <Link to={link.to}>{link.label} →</Link>
        </div>
      )}
      {resolved ? (
        <div className="k">처리됨 · {resolved}</div>
      ) : (
        (onPrimary || onSecondary) && (
          <div className="actions">
            {onPrimary && <Button variant="primary" size="sm" onClick={onPrimary}>{primary}</Button>}
            {onSecondary && <Button size="sm" onClick={onSecondary}>{secondary}</Button>}
          </div>
        )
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

export function LinkList({ items }: { items: { to: string; label: string; mono?: boolean }[] }) {
  return (
    <div className="link-list">
      {items.map((it) => (
        <Link key={it.to + it.label} to={it.to} className={it.mono ? 'mono' : undefined}>
          {it.label}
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
            <Button size="sm" onClick={onClose}>닫기</Button>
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
export function PageDetail({ children }: { children: ReactNode }) {
  return <div className="page-detail">{children}</div>;
}
