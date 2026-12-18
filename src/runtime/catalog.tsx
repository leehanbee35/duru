/**
 * 도메인 A2UI 카탈로그.
 *
 * 기본 카탈로그(Column, Row, Text, Button …)에 이 프로젝트의 도메인 컴포넌트
 * (MetricCard, FilterBar, ApprovalCard, RecordCard, FieldList, FormPanel, EmptyState, ConfirmPanel, Notice)를 더한 것.
 * 자산 패키지의 "A2UI 카탈로그" 항목이 바로 이 정의이고, 고객사 에이전트는
 * 이 카탈로그의 컴포넌트 이름만 써서 화면을 조립한다.
 */
import { useState } from 'react';
import { z } from 'zod';
import { createComponentImplementation, type ReactCatalogComponent } from '@a2ui/react';
import {
  A2uiAudioPlayer, A2uiButton, A2uiCard, A2uiCheckBox, A2uiChoicePicker, A2uiColumn, A2uiDateTimeInput, A2uiDivider, A2uiIcon,
  A2uiImage, A2uiList, A2uiModal, A2uiRow, A2uiSlider, A2uiTabs, A2uiText, A2uiTextField, A2uiVideo,
  BASIC_FUNCTIONS, Catalog, CommonSchemas, type FunctionImplementation,
} from '@a2ui/web_core/v1_0';

export const CATALOG_ID = 'https://uiux-solution.example/catalogs/approval/v1/catalog.json';

const won = new Intl.NumberFormat('ko-KR');

/* ── MetricCard: 요약 숫자 ── */
const MetricCardApi = {
  name: 'MetricCard',
  schema: z.object({
    label: CommonSchemas.DynamicString,
    value: CommonSchemas.DynamicNumber,
    unit: CommonSchemas.DynamicString.optional(),
    emphasis: CommonSchemas.DynamicBoolean.optional(),
    weight: z.number().optional(),
  }),
};
export const MetricCard = createComponentImplementation(MetricCardApi, ({ props }) => (
  <div className={`a2-metric${props.emphasis ? ' emph' : ''}`}>
    <span className="l">{String(props.label ?? '')}</span>
    <span className="v">
      {typeof props.value === 'number' ? won.format(props.value) : String(props.value ?? '')}
      <small>{String(props.unit ?? '건')}</small>
    </span>
  </div>
));

/* ── FilterBar: 칩 필터 한 줄 ── */
const FilterBarApi = {
  name: 'FilterBar',
  schema: z.object({
    label: CommonSchemas.DynamicString,
    options: z.array(z.object({ label: z.string(), value: z.string() })),
    value: CommonSchemas.DynamicString,
    action: CommonSchemas.Action.optional(),
    weight: z.number().optional(),
  }),
};
export const FilterBar = createComponentImplementation(FilterBarApi, ({ props }) => (
  <div className="a2-filter" role="group" aria-label={String(props.label ?? '')}>
    <span className="l">{String(props.label ?? '')}</span>
    {props.options.map((o) => (
      <button
        key={o.value}
        type="button"
        className={props.value === o.value ? 'on' : ''}
        onClick={() => {
          props.setValue(o.value);
          void props.action?.();
        }}
      >
        {o.label}
      </button>
    ))}
  </div>
));

/* ── ApprovalCard: 엔티티 "결재" 한 건 ── */
const ApprovalCardApi = {
  name: 'ApprovalCard',
  schema: z.object({
    title: CommonSchemas.DynamicString,
    amount: CommonSchemas.DynamicNumber,
    requester: CommonSchemas.DynamicString,
    dueDate: CommonSchemas.DynamicString.optional(),
    status: CommonSchemas.DynamicString,
    dueSoon: CommonSchemas.DynamicBoolean.optional(),
    needsFinanceReview: CommonSchemas.DynamicBoolean.optional(),
    canDecide: CommonSchemas.DynamicBoolean.optional(),
    canWithdraw: CommonSchemas.DynamicBoolean.optional(),
    onSelect: CommonSchemas.Action.optional(),
    onApprove: CommonSchemas.Action.optional(),
    onReject: CommonSchemas.Action.optional(),
    onFinanceReview: CommonSchemas.Action.optional(),
    onWithdraw: CommonSchemas.Action.optional(),
    weight: z.number().optional(),
  }),
};
export const ApprovalCard = createComponentImplementation(ApprovalCardApi, ({ props }) => {
  const status = String(props.status ?? '');
  const pending = status === '대기';
  return (
    <div className={`a2-approval${props.dueSoon ? ' due' : ''}`} onClick={() => void props.onSelect?.()} role="button" tabIndex={0}>
      <div className="head">
        <span className="title">{String(props.title ?? '')}</span>
        <div className="badges">
          {props.dueSoon && <span className="tag warn">마감 임박</span>}
          {props.needsFinanceReview && <span className="tag info">재무 검토 필요</span>}
          <span className={`tag${status === '승인' ? ' ok' : status === '반려' ? ' danger' : ''}`}>{status}</span>
        </div>
      </div>
      <div className="meta">
        <span className="amount">{typeof props.amount === 'number' ? `${won.format(props.amount)}원` : String(props.amount ?? '')}</span>
        <span>{String(props.requester ?? '')}</span>
        <span>{props.dueDate ? `마감 ${String(props.dueDate)}` : '마감 없음'}</span>
      </div>
      {pending && (props.canDecide || props.canWithdraw) && (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          {props.canDecide && props.needsFinanceReview && (
            <button type="button" className="primary" onClick={() => void props.onFinanceReview?.()}>재무 검토 요청</button>
          )}
          {props.canDecide && !props.needsFinanceReview && (
            <button type="button" className="primary" onClick={() => void props.onApprove?.()}>승인</button>
          )}
          {props.canDecide && <button type="button" onClick={() => void props.onReject?.()}>반려</button>}
          {props.canWithdraw && <button type="button" onClick={() => void props.onWithdraw?.()}>회수</button>}
        </div>
      )}
    </div>
  );
});

/* ── EmptyState: 0건 안내 (공통 패턴) ── */
const EmptyStateApi = {
  name: 'EmptyState',
  schema: z.object({
    title: CommonSchemas.DynamicString,
    description: CommonSchemas.DynamicString.optional(),
    weight: z.number().optional(),
  }),
};
export const EmptyState = createComponentImplementation(EmptyStateApi, ({ props }) => (
  <div className="a2-empty">
    <div className="t">{String(props.title ?? '')}</div>
    {props.description && <div>{String(props.description)}</div>}
  </div>
));

/* ── ConfirmPanel: 되돌릴 수 없는 행동 앞의 확인 ── */
const ConfirmPanelApi = {
  name: 'ConfirmPanel',
  schema: z.object({
    title: CommonSchemas.DynamicString,
    description: CommonSchemas.DynamicString.optional(),
    confirmLabel: CommonSchemas.DynamicString.optional(),
    onConfirm: CommonSchemas.Action,
    onCancel: CommonSchemas.Action,
    weight: z.number().optional(),
  }),
};
export const ConfirmPanel = createComponentImplementation(ConfirmPanelApi, ({ props }) => (
  <div className="a2-confirm" role="alertdialog">
    <div className="t">{String(props.title ?? '')}</div>
    {props.description && <div>{String(props.description)}</div>}
    <div className="actions">
      <button type="button" className="primary" onClick={() => void props.onConfirm()}>{String(props.confirmLabel ?? '확인')}</button>
      <button type="button" onClick={() => void props.onCancel()}>취소</button>
    </div>
  </div>
));

/* ── Notice: 정책 안내 ── */
const NoticeApi = {
  name: 'Notice',
  schema: z.object({
    text: CommonSchemas.DynamicString,
    tone: z.enum(['warn', 'info', 'ok']).optional(),
    weight: z.number().optional(),
  }),
};
export const Notice = createComponentImplementation(NoticeApi, ({ props }) => (
  <div className={`a2-notice ${props.tone ?? 'warn'}`}>{String(props.text ?? '')}</div>
));

/* ── RecordCard: 아무 엔티티의 한 건 (목록용) ── */
const RecordCardApi = {
  name: 'RecordCard',
  schema: z.object({
    title: CommonSchemas.DynamicString,
    subtitle: CommonSchemas.DynamicString.optional(),
    status: CommonSchemas.DynamicString.optional(),
    meta: CommonSchemas.DynamicString.optional(),
    badge: CommonSchemas.DynamicString.optional(),
    onSelect: CommonSchemas.Action.optional(),
    weight: z.number().optional(),
  }),
};
export const RecordCard = createComponentImplementation(RecordCardApi, ({ props }) => {
  const badge = String(props.badge ?? '');
  const status = String(props.status ?? '');
  return (
    <div className={`a2-approval a2-record${badge ? ' due' : ''}`} onClick={() => void props.onSelect?.()} role="button" tabIndex={0}>
      <div className="head">
        <span className="title">{String(props.title ?? '')}</span>
        <div className="badges">
          {badge && <span className="tag warn">{badge}</span>}
          {status && <span className={`tag${/완료|승인|유지/.test(status) ? ' ok' : /반려|해지|연체/.test(status) ? ' danger' : ''}`}>{status}</span>}
        </div>
      </div>
      <div className="meta">
        {props.subtitle && <span className="amount">{String(props.subtitle)}</span>}
        {props.meta && <span>{String(props.meta)}</span>}
      </div>
    </div>
  );
});

/* ── FieldList: 한 건의 항목 전체 (상세용) ── */
const FieldListApi = {
  name: 'FieldList',
  schema: z.object({
    title: CommonSchemas.DynamicString.optional(),
    items: z.array(z.object({ label: z.string(), value: z.string() })),
    weight: z.number().optional(),
  }),
};
export const FieldList = createComponentImplementation(FieldListApi, ({ props }) => (
  <div className="a2-fields">
    {props.title && <div className="t">{String(props.title)}</div>}
    <dl>
      {props.items.map((it) => (<div key={it.label}><dt>{it.label}</dt><dd>{it.value}</dd></div>))}
    </dl>
  </div>
));

/* ── FormPanel: 한 건을 등록 · 수정하는 입력 폼 ── */
const FormFieldSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['text', 'textarea', 'number', 'money', 'date', 'datetime', 'select', 'user']).optional(),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  options: z.array(z.string()).optional(),
  value: z.string().optional(),
  hint: z.string().optional(),
});
const FormPanelApi = {
  name: 'FormPanel',
  schema: z.object({
    title: CommonSchemas.DynamicString.optional(),
    fields: z.array(FormFieldSchema),
    submitLabel: CommonSchemas.DynamicString.optional(),
    onSubmit: CommonSchemas.Action,
    onCancel: CommonSchemas.Action.optional(),
    weight: z.number().optional(),
  }),
};
export const FormPanel = createComponentImplementation(FormPanelApi, ({ props }) => {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(props.fields.map((f) => [f.id, f.value ?? ''])));
  const set = (id: string, v: string) => setValues((s) => ({ ...s, [id]: v }));
  return (
    <form className="a2-form" onSubmit={(e) => { e.preventDefault(); void props.onSubmit(); }}>
      {props.title && <div className="t">{String(props.title)}</div>}
      <div className="grid">
        {props.fields.map((f) => {
          const t = f.type ?? 'text';
          const wide = t === 'textarea';
          const common = { id: `ff-${f.id}`, required: f.required, placeholder: f.placeholder, value: values[f.id] ?? '', onChange: (e: { target: { value: string } }) => set(f.id, e.target.value) };
          return (
            <label key={f.id} className={`f${wide ? ' wide' : ''}`}>
              <span className="l">{f.label}{f.required && <em>*</em>}</span>
              {t === 'textarea' && <textarea {...common} rows={3} />}
              {t === 'select' && <select {...common}><option value="">선택</option>{(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}</select>}
              {(t === 'text' || t === 'user') && <input {...common} type="text" />}
              {(t === 'number' || t === 'money') && <span className="unit-wrap"><input {...common} type="number" inputMode="numeric" />{t === 'money' && <span className="unit">원</span>}</span>}
              {t === 'date' && <input {...common} type="date" />}
              {t === 'datetime' && <input {...common} type="datetime-local" />}
              {f.hint && <span className="hint">{f.hint}</span>}
            </label>
          );
        })}
      </div>
      <div className="actions">
        <button type="submit" className="primary">{String(props.submitLabel ?? '저장')}</button>
        {props.onCancel && <button type="button" onClick={() => void props.onCancel?.()}>취소</button>}
      </div>
    </form>
  );
});

export const DOMAIN_COMPONENTS: ReactCatalogComponent[] = [MetricCard, FilterBar, ApprovalCard, RecordCard, FieldList, FormPanel, EmptyState, ConfirmPanel, Notice];

/** 기본 카탈로그 구현(Web Components). basicCatalog가 쓰는 것과 같은 목록. */
const BASIC: readonly ReactCatalogComponent[] = [
  A2uiText, A2uiImage, A2uiIcon, A2uiVideo, A2uiAudioPlayer, A2uiRow, A2uiColumn, A2uiList, A2uiCard, A2uiTabs, A2uiModal,
  A2uiDivider, A2uiButton, A2uiTextField, A2uiCheckBox, A2uiChoicePicker, A2uiSlider, A2uiDateTimeInput,
] as unknown as readonly ReactCatalogComponent[];

/** 기본 카탈로그 컴포넌트 이름(A2UI v1.0 표준). 화면 JSON과 디자인 컴포넌트 key가 이 이름을 쓴다. */
export const BASIC_NAMES: string[] = (BASIC as unknown as { name: string }[]).map((c) => c.name);
/** 도메인 컴포넌트의 props 이름(zod 스키마 키). 카탈로그 탭 · AGENTS.md가 쓴다. */
export const DOMAIN_PROPS: Record<string, string[]> = Object.fromEntries(
  [MetricCardApi, FilterBarApi, ApprovalCardApi, RecordCardApi, FieldListApi, FormPanelApi, EmptyStateApi, ConfirmPanelApi, NoticeApi].map((a) => [a.name, Object.keys((a.schema as unknown as { shape: Record<string, unknown> }).shape ?? {})]),
);

/** 카탈로그 전체(기본 + 도메인)의 props 이름. 디자인 탭 프로퍼티 칸이 이걸 읽는다 — 손으로 적는 props는 없다. */
export const CATALOG_PROPS: Record<string, string[]> = Object.fromEntries(
  ([...BASIC, ...DOMAIN_COMPONENTS] as unknown as { name: string; schema?: { shape?: Record<string, unknown> } }[])
    .map((c) => [c.name, Object.keys(c.schema?.shape ?? {}).filter((k) => !k.startsWith('@') && k !== 'weight')]),
);

export const approvalCatalog = new Catalog<ReactCatalogComponent, FunctionImplementation>(
  CATALOG_ID,
  '1.0',
  [...BASIC, ...DOMAIN_COMPONENTS],
  BASIC_FUNCTIONS,
);

/** 자산 패키지에 넣을 카탈로그 문서(JSON). toJson이 실패하면 이름 목록만 낸다. */
export function catalogDocument(): unknown {
  try {
    const anyCatalog = approvalCatalog as unknown as { toJson?: () => unknown };
    if (typeof anyCatalog.toJson === 'function') return anyCatalog.toJson();
  } catch {
    /* fall through */
  }
  return {
    id: CATALOG_ID,
    protocolVersion: '1.0',
    components: [...BASIC, ...DOMAIN_COMPONENTS].map((c) => c.name),
  };
}
