/**
 * "에이전트"가 보낼 A2UI v1.0 메시지를 만든다.
 *
 * 실제 운영에서는 고객사 에이전트가 스킬(approval-status-summary)을 실행해
 * 이 메시지를 스트리밍한다. 솔루션의 미리보기·검증은 같은 메시지를
 * 기준 렌더러(@a2ui/react)로 그려서 시나리오별 화면을 확인한다.
 */
import { CATALOG_ID } from './catalog';
import type { EvalCase, Role, Scenario } from '../data/project';

export interface ApprovalItem {
  id: string;
  title: string;
  amount: number;
  requester: string;
  dueDate?: string;
  status: string;
  budgetCode?: string;
}

export interface InboxOptions {
  surfaceId?: string;
  role: Role;
  items: ApprovalItem[];
  /** 정책 POL-APPROVAL-001 기준 금액 (원) */
  financeThreshold?: number;
  /** 요약 숫자를 목록보다 먼저 보일 최소 건수 (스킬 4단계) */
  summaryMinCount?: number;
  today?: string;
  /** 스킬에 0건 처리 단계가 있을 때만 EmptyState를 보낸다 (없으면 빈 화면) */
  emptyState?: boolean;
  /** 엔티티 · 정책에서 온 라벨과 기준. 없으면 결재 기본값 */
  labels?: { entity?: string; pending?: string; dueSoon?: string; finance?: string };
  /** "마감 N일 이내" 기준 일수 */
  dueSoonDays?: number;
  /** 목록에 나가는 상태(기본 필터) · 상태 필터 보기 */
  pendingStatus?: string;
  statusOptions?: { label: string; value: string }[];
  /** 역할별 행동 가능 여부. 없으면 승인권자 · 요청자 기본값 */
  canDecide?: boolean;
  canWithdraw?: boolean;
}

export type { A2uiMessage } from '../runtime/Renderer';
import type { A2uiMessage } from '../runtime/Renderer';

const DAY = 24 * 60 * 60 * 1000;

function daysUntil(due: string | undefined, today: string) {
  if (!due) return Infinity;
  return Math.round((new Date(due).getTime() - new Date(today).getTime()) / DAY);
}

/** 엔티티 "결재"의 표시 규칙 + 정책을 적용해 데이터 모델 행을 만든다. */
export function deriveApprovalRows(opts: InboxOptions) {
  const threshold = opts.financeThreshold ?? 10_000_000;
  const today = opts.today ?? '2026-12-15';
  const canDecide = opts.canDecide ?? opts.role === '승인권자';
  const canWithdraw = opts.canWithdraw ?? opts.role === '요청자';
  const dueSoonDays = opts.dueSoonDays ?? 2;
  return [...opts.items]
    .map((it) => {
      const d = daysUntil(it.dueDate, today);
      const needsFinanceReview = it.amount > threshold && !(it.budgetCode ?? '').startsWith('F-');
      return {
        ...it,
        dueSoon: d <= dueSoonDays,
        needsFinanceReview,
        canDecide,
        canWithdraw,
        _days: d,
      };
    })
    .sort((a, b) => a._days - b._days)
    .map(({ _days, ...row }) => row);
}

/** 결재함 목록에 실제로 나가는 행: 기본 필터(상태 = 대기)를 적용한 것. 에이전트의 인덱스 기준도 이 목록이다. */
export function inboxRows(opts: InboxOptions) {
  return deriveApprovalRows(opts).filter((r) => r.status === (opts.pendingStatus ?? '대기'));
}

/** 결재함(SCR-APV-001) 화면 메시지 묶음. 에이전트가 쓴 화면 JSON의 예시이자 평가 실행의 기준 화면 */
export function buildInboxMessages(opts: InboxOptions): A2uiMessage[] {
  const surfaceId = opts.surfaceId ?? 'approval-inbox';
  const rows = inboxRows(opts);
  const pending = rows;
  const summaryFirst = pending.length >= (opts.summaryMinCount ?? 5);
  const empty = pending.length === 0;
  const L = { entity: '결재', pending: '승인 대기', dueSoon: `마감 ${opts.dueSoonDays ?? 2}일 이내`, finance: '재무 검토 필요', ...opts.labels };
  const statusOptions = opts.statusOptions ?? [{ label: '대기', value: 'pending' }, { label: '전체', value: 'all' }];

  const summary = {
    pending: pending.length,
    dueSoon: pending.filter((r) => r.dueSoon).length,
    financeReview: pending.filter((r) => r.needsFinanceReview).length,
  };

  const children: string[] = [];
  if (summaryFirst) children.push('summary');
  children.push('filters');
  if (!summaryFirst && !empty) children.push('summary');
  if (!empty) children.push('list');
  else if (opts.emptyState !== false) children.push('empty');

  const components: Record<string, unknown>[] = [
    { id: 'root', component: 'Column', children },
    { id: 'summary', component: 'Row', children: ['m_pending', 'm_due', 'm_finance'] },
    { id: 'm_pending', component: 'MetricCard', label: L.pending, value: { '@path': '/summary/pending' }, emphasis: true },
    { id: 'm_due', component: 'MetricCard', label: L.dueSoon, value: { '@path': '/summary/dueSoon' } },
    { id: 'm_finance', component: 'MetricCard', label: L.finance, value: { '@path': '/summary/financeReview' } },
    { id: 'filters', component: 'Row', children: ['f_period', 'f_status'] },
    {
      id: 'f_period', component: 'FilterBar', label: '기간',
      options: [{ label: '이번 주', value: 'week' }, { label: '이번 달', value: 'month' }, { label: '전체', value: 'all' }],
      value: { '@path': '/filters/period' },
      action: { event: { name: 'change_filter', context: { period: { '@path': '/filters/period' } } } },
    },
    {
      id: 'f_status', component: 'FilterBar', label: '상태',
      options: statusOptions,
      value: { '@path': '/filters/status' },
      action: { event: { name: 'change_filter', context: { status: { '@path': '/filters/status' } } } },
    },
    { id: 'list', component: 'List', children: { componentId: 'card', path: '/approvals' } },
    {
      id: 'card', component: 'ApprovalCard',
      title: { '@path': 'title' }, amount: { '@path': 'amount' }, requester: { '@path': 'requester' },
      dueDate: { '@path': 'dueDate' }, status: { '@path': 'status' },
      dueSoon: { '@path': 'dueSoon' }, needsFinanceReview: { '@path': 'needsFinanceReview' },
      canDecide: { '@path': 'canDecide' }, canWithdraw: { '@path': 'canWithdraw' },
      onSelect: { event: { name: 'open_detail', context: { id: { '@path': 'id' } } } },
      onApprove: { event: { name: 'approve', context: { id: { '@path': 'id' }, amount: { '@path': 'amount' } } } },
      onReject: { event: { name: 'reject', context: { id: { '@path': 'id' } } } },
      onFinanceReview: { event: { name: 'request_finance_review', context: { id: { '@path': 'id' }, amount: { '@path': 'amount' } } } },
      onWithdraw: { event: { name: 'withdraw', context: { id: { '@path': 'id' } } } },
    },
    { id: 'empty', component: 'EmptyState', title: `처리할 ${L.entity}가 없어요`, description: `이번 주 ${L.pending} 건이 0건입니다. 기간을 바꾸면 지난 ${L.entity}를 볼 수 있어요.` },
  ];

  return [
    { version: '1.0', createSurface: { surfaceId, catalogId: CATALOG_ID } },
    { version: '1.0', updateComponents: { surfaceId, components } },
    {
      version: '1.0',
      updateDataModel: {
        surfaceId,
        path: '/',
        value: {
          summary,
          filters: { period: 'week', status: statusOptions[0]?.value ?? 'pending' },
          approvals: rows.map((r) => ({ ...r, dueDate: r.dueDate ?? '' })),
        },
      },
    },
  ];
}

/** 승인 · 반려 전 확인 패널을 목록 위에 끼워 넣는 메시지 (스킬 "확인이 필요한 지점") */
export function buildConfirmMessages(surfaceId: string, kind: 'approve' | 'reject' | 'finance', id: string, title: string): A2uiMessage[] {
  const text = kind === 'approve' ? `"${title}"을(를) 승인할까요?` : kind === 'reject' ? `"${title}"을(를) 반려할까요?` : `"${title}"의 재무 검토를 요청할까요?`;
  const confirmLabel = kind === 'approve' ? '승인' : kind === 'reject' ? '반려' : '검토 요청';
  return [
    {
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          { id: 'root', component: 'Column', children: ['confirm', 'summary', 'filters', 'list'] },
          {
            id: 'confirm', component: 'ConfirmPanel', title: text,
            description: kind === 'finance' ? '정책 POL-APPROVAL-001: 1천만 원 초과 결재는 재무팀 검토가 먼저입니다.' : '승인 · 반려는 되돌릴 수 없어요.',
            confirmLabel,
            onConfirm: { event: { name: `confirm_${kind}`, context: { id } } },
            onCancel: { event: { name: 'cancel_confirm', context: { id } } },
          },
        ],
      },
    },
  ];
}

export function buildNoticeMessages(surfaceId: string, text: string, tone: 'warn' | 'info' | 'ok'): A2uiMessage[] {
  return [
    {
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [
          { id: 'root', component: 'Column', children: ['notice', 'summary', 'filters', 'list'] },
          { id: 'notice', component: 'Notice', text, tone },
        ],
      },
    },
  ];
}

export function buildRestoreRootMessage(surfaceId: string, summaryFirst: boolean): A2uiMessage[] {
  return [
    {
      version: '1.0',
      updateComponents: {
        surfaceId,
        components: [{ id: 'root', component: 'Column', children: summaryFirst ? ['summary', 'filters', 'list'] : ['filters', 'summary', 'list'] }],
      },
    },
  ];
}

/* ───── 샘플 결재 데이터 (평가 시나리오별) ───── */
export const SAMPLE_APPROVALS: ApprovalItem[] = [
  { id: 'APV-1041', title: '12월 영업팀 회식비', amount: 480_000, requester: '김민수 · 영업1팀', dueDate: '2026-12-16', status: '대기' },
  { id: 'APV-1042', title: '보험금 지급 시스템 유지보수 계약', amount: 15_000_000, requester: '박지영 · IT기획팀', dueDate: '2026-12-17', status: '대기' },
  { id: 'APV-1043', title: '신규 설계사 교육 교재 인쇄', amount: 2_300_000, requester: '이서준 · 교육팀', dueDate: '2026-12-19', status: '대기' },
  { id: 'APV-1044', title: '고객센터 헤드셋 교체', amount: 1_800_000, requester: '최하은 · 고객센터', dueDate: '2026-12-22', status: '대기' },
  { id: 'APV-1045', title: '상품 설명서 개정 인쇄 (F-2026-11)', amount: 12_000_000, requester: '정우진 · 상품개발팀', dueDate: '2026-12-24', status: '대기', budgetCode: 'F-2026-11' },
  { id: 'APV-1046', title: '사무용품 정기 구매', amount: 350_000, requester: '한소희 · 총무팀', status: '대기' },
  { id: 'APV-1039', title: '11월 출장 경비 정산', amount: 920_000, requester: '김민수 · 영업1팀', dueDate: '2026-12-10', status: '승인' },
];

export interface PreviewCase {
  id: string;
  label: string;
  utterance: string;
  role: Role;
  items: ApprovalItem[];
  expect: string;
  scenarioId?: string;
}

export const PREVIEW_CASES: PreviewCase[] = [
  { id: 'EV-01', label: '대기 6건 · 승인권자', utterance: '이번 주 결재 대기 건 정리해줘', role: '승인권자', items: SAMPLE_APPROVALS, expect: 'MetricCard 3개가 목록보다 먼저, 마감 임박 순 정렬' },
  { id: 'EV-02', label: '마감 임박 2건', utterance: '오늘 마감인 결재 있어?', role: '승인권자', items: SAMPLE_APPROVALS.filter((a) => a.dueDate !== undefined && a.dueDate <= '2026-12-17' && a.status === '대기'), expect: '마감 임박 배지 카드 2개, 5건 미만이라 필터가 먼저' },
  { id: 'EV-03', label: '재무 검토 1건', utterance: '재무 검토 필요한 건만 보여줘', role: '승인권자', items: SAMPLE_APPROVALS.filter((a) => a.amount > 10_000_000 && !a.budgetCode), expect: "'재무 검토 요청' 버튼이 있는 카드 1개 (예산 코드 F- 제외)" },
  { id: 'EV-04', label: '요청자 권한', utterance: '내가 올린 결재 어디까지 갔어?', role: '요청자', items: SAMPLE_APPROVALS.filter((a) => a.requester.startsWith('김민수')), expect: '승인 · 반려 버튼 없음, 회수 버튼만' },
  { id: 'EV-05', label: '대기 0건', utterance: '이번 주 결재 대기 건 정리해줘', role: '승인권자', items: [], expect: '0건 안내 화면 (EmptyState)' },
];

/**
 * 미리보기 대상 id(평가 케이스 · 시나리오) → 케이스.
 * 전용 케이스(PREVIEW_CASES)가 없으면 시나리오의 역할 · 발화로 만든다. 어떤 화면을 그릴지는 screenForCase가 정한다.
 */
export function resolvePreviewCase(id: string | null, scenarios: Scenario[], evals: EvalCase[]): PreviewCase | null {
  if (!id) return null;
  const fixed = PREVIEW_CASES.find((c) => c.id === id);
  if (fixed) return fixed;
  const ev = evals.find((e) => e.id === id);
  const sc = scenarios.find((s) => s.id === (ev ? ev.scenarioId : id));
  if (!sc) return null;
  const approval = sc.entityId === 'ENT-APPROVAL';
  return {
    id,
    label: sc.title,
    utterance: ev?.utterance ?? sc.utterances[0] ?? sc.title,
    role: sc.roles[0] ?? '승인권자',
    items: approval ? SAMPLE_APPROVALS : [],
    expect: ev?.expect ?? '',
    scenarioId: sc.id,
  };
}

/** 미리보기 드롭다운에 보여 줄 같은 시나리오의 발화들 */
export function previewOptions(current: PreviewCase, scenarios: Scenario[], evals: EvalCase[]): { id: string; utterance: string; label: string }[] {
  if (PREVIEW_CASES.some((c) => c.id === current.id)) return PREVIEW_CASES.map((c) => ({ id: c.id, utterance: c.utterance, label: c.label }));
  const ev = evals.find((e) => e.id === current.id);
  const sc = scenarios.find((s) => s.id === (ev ? ev.scenarioId : current.id));
  if (!sc) return [{ id: current.id, utterance: current.utterance, label: current.label }];
  const own = evals.filter((e) => e.scenarioId === sc.id).map((e) => ({ id: e.id, utterance: e.utterance, label: e.condition }));
  return own.length ? own : [{ id: sc.id, utterance: current.utterance, label: sc.title }];
}

/** 미리보기 케이스 → 그릴 화면. 결재 케이스는 결재함, 그 외는 같은 영역의 화면 중 JSON이 있는 것 → 목록 → 첫 화면 (정의 안 된 화면은 마지막 후보) */
export function screenForCase<S extends { id: string; menu: string; title: string; status: string; a2ui?: unknown }>(c: PreviewCase, scenarios: Scenario[], screens: S[]): S | null {
  if (PREVIEW_CASES.some((x) => x.id === c.id)) return screens.find((s) => s.id === 'SCR-APV-001') ?? null;
  const sc = scenarios.find((s) => s.id === c.scenarioId);
  if (!sc) return null;
  const all = screens.filter((s) => s.menu === sc.domain);
  const own = all.filter((s) => s.status !== 'none');
  // 시나리오가 무엇을 하는지(등록 · 수정 / 상세 · 이력 · 처리 / 현황 · 조회)에 맞는 화면부터
  const t = sc.title;
  const want = /등록|수정|신청|상신|작성|올려/.test(t) ? /등록|수정|상신|신청|작성/ : /현황|조회|목록|찾|검색|정리/.test(t) ? /목록|현황|함$/ : /이력|상세|요약|처리|승인|반려|지정|안내/.test(t) ? /상세|이력/ : /목록|현황|함$/;
  const pick = (list: S[]) => list.find((s) => want.test(s.title) && s.a2ui) ?? list.find((s) => want.test(s.title)) ?? list.find((s) => s.a2ui) ?? list.find((s) => /목록|함$/.test(s.title)) ?? list[0] ?? null;
  return pick(own) ?? pick(all);
}
