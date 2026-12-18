// 프로젝트 샘플 데이터. PPT 1차 화면에 들어 있던 내용을 그대로 구조화했다.
// 실제 서비스에서는 공통 원본 저장소(API)에서 내려온다.

export type AgreeStatus = '합의됨' | '검토 중' | '초안';

/** 누가 썼고 확정됐는지. 노랑(에이전트 초안) · 파랑(담당자 작성) · 초록(확정) 점의 근거. */
export interface Review { origin: 'agent' | 'human'; confirmedBy?: string; confirmedAt?: string }

/** 지금 시각을 로컬 기준 'YYYY-MM-DD HH:mm' 으로. (toISOString 은 UTC 라 한국에선 날짜가 어긋난다) */
export function stampNow(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
export type ReviewDot = 'agent' | 'human' | 'confirmed';
export function reviewDot(r?: Review): ReviewDot {
  if (r?.confirmedAt) return 'confirmed';
  return r?.origin === 'agent' ? 'agent' : 'human';
}
export const REVIEW_LABEL: Record<ReviewDot, string> = { agent: '에이전트 초안', human: '담당자 작성', confirmed: '확정' };
/** 업무 영역 · 내부 역할은 베이스(아이덴티티)에서 정한다. 자유 문자열. */
export type Domain = string;
export type Role = string;

export interface Scenario {
  id: string;
  title: string;
  domain: Domain;
  roles: Role[];
  utterances: string[];
  status: AgreeStatus;
  skillId?: string;
  entityId: string;
  evalCount: number;
  review?: Review;
}

export interface EntityField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  rule: string;
}

export interface EntityState {
  key: string;
  label: string;
  /** 이 상태에서 할 수 있는 행동과 역할 */
  actions: { label: string; role: Role }[];
  /** 전이 후 행동 (예: 반려 → 재상신) */
  after: string;
  /** 전이 대상 상태 (대기 → 승인/반려/회수) */
  from?: string;
}

export interface Entity {
  id: string;
  name: string;
  status: string;
  fields: EntityField[];
  states: EntityState[];
  displayRules: string[];
  history: { version: string; note: string; date: string }[];
  customerComment?: string;
  aiSuggestion?: { id: string; source: string; message: string; apply: () => Partial<Entity> };
  /** 업무 영역에 속하지 않고 모든 영역이 같이 쓰는 엔티티 (사용자 · 첨부 · 이력 · 코드값) */
  common?: boolean;
  review?: Review;
}

export interface Policy {
  id: string;
  title: string;
  version: string;
  owner: string;
  condition: { subject: string; field: string; op: string; value: string };
  action: string;
  exception: string;
  apply: { agentNotice: boolean; systemEnforce: boolean };
  decisionTable: { amount: string; budget: string; result: string; strong?: boolean }[];
  source: string;
  skills: string[];
  screenEffect: string;
  history: { version: string; note: string; date: string }[];
  aiCheck?: { title: string; message: string; link: string };
  review?: Review;
}

export interface Skill {
  id: string;
  scenarioId: string;
  when: string;
  inputs: string[];
  steps: { text: string; tagLabel: string; tagValue?: string }[];
  policies: string[];
  checkpoints: string[];
  donts: string[];
  evalCount: number;
  lastRun: string;
  aiCheck?: { message: string };
  review?: Review;
}

export interface PermissionRow {
  role: Role;
  view: string;
  act: string;
  approve: string;
}

export interface EvalCase {
  id: string;
  scenarioId: string;
  utterance: string;
  condition: string;
  expect: string;
  result: '실행 전' | '통과' | '실패';
}

/* ───────── 페이지 단위 ───────── */

export type ScreenStatus = 'done' | 'wip' | 'none';

/** 화면 그 자체: 에이전트가 쓴 A2UI v1.0 메시지(JSON). 사람이 보고 고치고 확정하면 이게 실제 화면이다. */
export interface ScreenA2ui {
  messages: Record<string, unknown>[];
  by: '에이전트' | '사람';
  at: string;
  /** 무엇을 읽고 썼나 (엔티티 · 스킬 · 시나리오 · 정책) */
  basis: string[];
}

export interface Screen {
  id: string;
  title: string;
  menu: Domain;
  entities: string[];
  status: ScreenStatus;
  purpose: string;
  entry: string;
  defaults: string;
  sections: { name: string; component: string; desc: string }[];
  events: { element: string; event: string; result: string; policy?: string }[];
  states: { label: string; status: '정의됨' | '공통 패턴' | '미정의' }[];
  outputs: { wireframe: string; design: string; publishing: string };
  roles: Role[];
  policies: string[];
  review?: Review;
  a2ui?: ScreenA2ui;
}

export interface Flow {
  id: string;
  title: string;
  role: Role;
  screens: string[];
  policy: string;
  qa: { id: string; path: string; condition: string; expect: string; result: string }[];
  aiCheck?: { message: string };
}

export const project = {
  name: '[프로젝트명]',
  version: 'v0.3',
};

export interface DesignToken { name: string; value: string; label?: string; cssVar?: string }
export interface DesignTokens { color: DesignToken[]; space: DesignToken[]; radius: DesignToken[]; type: DesignToken[] }

export const designTokens: DesignTokens = {
  color: [
    { name: 'color.primary', label: 'Primary', cssVar: '--gray-900', value: '#111113' },
    { name: 'color.surface', label: 'Surface', cssVar: '--gray-0', value: '#ffffff' },
    { name: 'color.surface.muted', label: 'Surface Muted', cssVar: '--gray-100', value: '#f0f0f2' },
    { name: 'color.border', label: 'Line', cssVar: '--gray-200', value: '#e4e4e7' },
    { name: 'color.border.strong', label: 'Line Strong', cssVar: '--gray-900', value: '#111113' },
    { name: 'color.text', label: 'Text', cssVar: '--gray-900', value: '#111113' },
    { name: 'color.text.muted', label: 'Sub Text', cssVar: '--gray-500', value: '#71717a' },
    { name: 'color.warn', label: 'Warning', cssVar: '--amber-500', value: '#d97706' },
    { name: 'color.danger', label: 'Error', cssVar: '--red-500', value: '#dc2626' },
    { name: 'color.info', label: 'Info', cssVar: '--blue-500', value: '#2563eb' },
    { name: 'color.ok', label: 'Success', cssVar: '--green-600', value: '#16a34a' },
    { name: 'color.on.primary', label: 'On Primary', cssVar: '--gray-0', value: '#ffffff' },
    { name: 'color.border.input', label: 'Line Input', cssVar: '--gray-300', value: '#d4d4d8' },
    { name: 'color.warn.bg', label: 'Warning Background', value: '#fef3c7' },
    { name: 'color.warn.text', label: 'Warning Text', value: '#92400e' },
    { name: 'color.info.bg', label: 'Info Background', value: '#dbeafe' },
    { name: 'color.info.text', label: 'Info Text', value: '#1e40af' },
    { name: 'color.ok.bg', label: 'Success Background', value: '#dcfce7' },
    { name: 'color.ok.text', label: 'Success Text', value: '#166534' },
  ],
  space: [['space.1', '4px', 'Gap-xs'], ['space.2', '8px', 'Gap-s'], ['space.3', '12px', 'Gap-m'], ['space.4', '16px', 'Gap-l'], ['space.6', '24px', 'Page-pad-x'], ['space.8', '32px', 'H-control']].map(([name, value, label]) => ({ name, value, label })),
  radius: [['radius.s', '6px', 'R-xs'], ['radius.m', '10px', 'R-s'], ['radius.l', '14px', 'R-m'], ['radius.pill', '999px', 'R-pill']].map(([name, value, label]) => ({ name, value, label })),
  type: [
    { name: 'type.font', label: 'Font family', value: "'Pretendard Variable', Pretendard, system-ui, sans-serif" },
    { name: 'type.h1', label: 'Page Title (H1)', value: '30px / Bold(700) / Line-height 38px' },
    { name: 'type.h2', label: 'Section Header (H2)', value: '22px / Bold(700) / Line-height 30px' },
    { name: 'type.body', label: 'Body / Form input', value: '15px / Regular(400) / Line-height 22px' },
    { name: 'type.caption', label: 'Caption', value: '13px / Regular(400) / Line-height 18px' },
    { name: 'type.mono', label: 'Code · ID', value: '13px / ui-monospace / Line-height 18px' },
  ],
};

export type ComponentCategory = '기본 요소' | '업무 공통 패턴' | '도메인 컴포넌트';
export interface DesignComponent {
  id: string;                 // CMP-001
  name: string;               // 표시명 (한글)
  key: string;                // 코드명. 스킬 단계 · 화면 영역이 이 이름으로 참조한다
  category: ComponentCategory;
  entity?: string;            // 도메인 컴포넌트가 따르는 엔티티
  variants: string[];         // 변형
  states: string[];           // 상태
  props: string[];
  tokens: string[];           // 쓰는 토큰 (DesignToken.name)
  uses: string[];             // 쓰는 컴포넌트 (DesignComponent.key)
  a11y: string[];             // 키보드 · 접근성 검수
  figma: string;
}

const BASE_STATES = ['기본', '포커스', '비활성'];
export const designComponents: DesignComponent[] = [
  { id: 'CMP-001', name: '버튼', key: 'Button', category: '기본 요소', variants: ['default', 'primary', 'borderless'], states: [...BASE_STATES, '로딩'], props: ['label', 'variant', 'disabled', 'action'], tokens: ['color.primary', 'color.border', 'radius.s', 'space.3', 'type.body'], uses: ['Text'], a11y: ['Tab으로 포커스 이동 · Enter/Space로 실행', '비활성 상태는 포커스를 받지 않는지 확인', '로딩 중 중복 실행이 막히는지 확인'], figma: '동기화됨 · 12-08' },
  { id: 'CMP-002', name: '입력', key: 'TextField', category: '기본 요소', variants: ['text', 'number', 'password'], states: [...BASE_STATES, '오류'], props: ['label', 'value', 'placeholder', 'validationRegexp', 'disabled'], tokens: ['color.border', 'color.danger', 'radius.s', 'space.3', 'type.body'], uses: ['Text'], a11y: ['라벨을 눌러도 입력창에 포커스가 가는지 확인', '오류 문구가 스크린리더에 읽히는지(aria-describedby)'], figma: '동기화됨 · 12-08' },
  { id: 'CMP-003', name: '선택', key: 'ChoicePicker', category: '기본 요소', variants: ['chips', 'dropdown'], states: [...BASE_STATES], props: ['label', 'options', 'value', 'multiple'], tokens: ['color.primary', 'color.border.strong', 'radius.pill', 'space.2'], uses: ['Button'], a11y: ['화살표 키로 선택지 이동', '선택 상태가 색만으로 구분되지 않는지'], figma: '동기화됨 · 12-08' },
  { id: 'CMP-004', name: '체크박스', key: 'CheckBox', category: '기본 요소', variants: ['기본'], states: ['기본', '선택', '포커스', '비활성', '오류'], props: ['label', 'value', 'disabled'], tokens: ['color.border', 'color.primary', 'radius.s'], uses: ['Text'], a11y: ['Tab으로 포커스 이동 · Space로 선택 전환', '라벨을 눌러도 체크박스가 선택되는지 확인'], figma: '동기화됨 · 12-08' },
  { id: 'CMP-005', name: '날짜', key: 'DateTimeInput', category: '기본 요소', variants: ['date', 'datetime'], states: [...BASE_STATES, '오류'], props: ['label', 'value', 'min', 'max'], tokens: ['color.border', 'radius.s', 'type.body'], uses: ['TextField'], a11y: ['키보드로 직접 입력 가능(YYYY-MM-DD)', '달력 팝업 없이도 값 입력 가능'], figma: '초안' },
  { id: 'CMP-006', name: '탭', key: 'Tabs', category: '기본 요소', variants: ['underline'], states: ['기본', '선택', '포커스'], props: ['tabs', 'value'], tokens: ['color.text', 'color.text.muted', 'color.border', 'space.6'], uses: ['Button'], a11y: ['좌우 화살표로 탭 이동', '선택 탭에 aria-selected'], figma: '초안' },
  { id: 'CMP-007', name: '카드', key: 'Card', category: '기본 요소', variants: ['기본', '강조'], states: ['기본', '호버', '선택'], props: ['children'], tokens: ['color.surface', 'color.border', 'radius.m', 'space.4'], uses: [], a11y: ['클릭 가능한 카드는 role=button과 Enter 실행'], figma: '동기화됨 · 12-08' },

  { id: 'CMP-101', name: '요약 숫자', key: 'MetricCard', category: '업무 공통 패턴', entity: '공통', variants: ['기본', '강조'], states: ['기본', '로딩'], props: ['label', 'value', 'unit', 'emphasis'], tokens: ['color.surface', 'color.border', 'radius.m', 'type.h2'], uses: ['Card', 'Text'], a11y: ['숫자와 단위가 한 덩어리로 읽히는지', '강조는 색과 굵기 둘 다로'], figma: '동기화됨 · 12-10' },
  { id: 'CMP-102', name: '필터 한 줄', key: 'FilterBar', category: '업무 공통 패턴', entity: '공통', variants: ['단일 선택'], states: ['기본', '선택'], props: ['label', 'options', 'value', 'action'], tokens: ['color.primary', 'radius.pill', 'space.2'], uses: ['ChoicePicker'], a11y: ['그룹 라벨(role=group)', '선택 값 변경 시 목록이 다시 읽히는지'], figma: '동기화됨 · 12-08' },
  { id: 'CMP-103', name: '빈 상태', key: 'EmptyState', category: '업무 공통 패턴', entity: '공통', variants: ['기본'], states: ['기본'], props: ['title', 'description'], tokens: ['color.border.strong', 'color.text.muted', 'radius.m', 'space.8'], uses: ['Text'], a11y: ['0건일 때 다음 행동이 안내되는지'], figma: '초안' },
  { id: 'CMP-104', name: '확인 패널', key: 'ConfirmPanel', category: '업무 공통 패턴', entity: '공통', variants: ['기본'], states: ['기본', '처리 중'], props: ['title', 'description', 'confirmLabel', 'onConfirm', 'onCancel'], tokens: ['color.border.strong', 'color.surface.muted', 'radius.m'], uses: ['Button', 'Text'], a11y: ['role=alertdialog · 포커스가 패널로 이동', 'Esc로 취소'], figma: '초안' },
  { id: 'CMP-105', name: '정책 안내', key: 'Notice', category: '업무 공통 패턴', entity: '공통', variants: ['warn', 'info', 'ok'], states: ['기본'], props: ['text', 'tone'], tokens: ['color.warn.bg', 'color.warn', 'radius.s'], uses: ['Text'], a11y: ['색만으로 구분하지 않고 문구로 톤을 알 수 있는지'], figma: '초안' },
  { id: 'CMP-106', name: '입력 폼', key: 'FormPanel', category: '업무 공통 패턴', entity: '공통', variants: ['등록', '수정'], states: ['기본', '입력 오류', '저장 중'], props: ['title', 'fields', 'submitLabel', 'onSubmit', 'onCancel'], tokens: ['color.surface', 'color.border', 'color.border.input', 'color.warn', 'radius.m', 'radius.s'], uses: ['TextField', 'DateTimeInput', 'ChoicePicker', 'Button'], a11y: ['모든 입력에 label 연결 · 필수는 * 와 문구 둘 다', '오류는 항목 아래 문장으로 · 색만으로 알리지 않음'], figma: '초안' },
  { id: 'CMP-107', name: '기록 카드', key: 'RecordCard', category: '업무 공통 패턴', entity: '공통', variants: ['기본', '배지'], states: ['기본', '호버', '선택'], props: ['title', 'subtitle', 'status', 'meta', 'badge', 'onSelect'], tokens: ['color.surface', 'color.border', 'color.warn', 'radius.m', 'space.4'], uses: ['Card', 'Text'], a11y: ['카드 전체가 role=button · Enter로 상세', '상태는 색과 글자 둘 다로'], figma: '초안' },
  { id: 'CMP-108', name: '항목 목록', key: 'FieldList', category: '업무 공통 패턴', entity: '공통', variants: ['기본'], states: ['기본'], props: ['title', 'items'], tokens: ['color.surface', 'color.border', 'color.text.muted', 'radius.m'], uses: ['Text'], a11y: ['dl · dt · dd 구조로 라벨과 값이 짝지어짐'], figma: '초안' },

  { id: 'CMP-201', name: '결재 카드', key: 'ApprovalCard', category: '도메인 컴포넌트', entity: 'ENT-APPROVAL', variants: ['대기', '승인', '반려'], states: ['기본', '마감 임박', '재무 검토 필요', '호버'], props: ['title', 'amount', 'requester', 'dueDate', 'status', 'dueSoon', 'needsFinanceReview', 'canDecide', 'canWithdraw'], tokens: ['color.surface', 'color.border', 'color.warn.bg', 'radius.m', 'space.4'], uses: ['Card', 'Button', 'Notice'], a11y: ['카드 자체가 role=button · Enter로 상세', '카드 안 버튼은 카드 클릭과 분리(stopPropagation)'], figma: '동기화됨 · 12-10' },
  { id: 'CMP-202', name: '고객 요약 카드', key: 'CustomerSummaryCard', category: '도메인 컴포넌트', entity: 'ENT-CUSTOMER', variants: ['정상', '휴면'], states: ['기본', '민원 있음'], props: ['name', 'customerNo', 'contractCount', 'lastContact'], tokens: ['color.surface', 'color.border', 'radius.m'], uses: ['Card', 'Text'], a11y: ['고객번호 마스킹 규칙이 읽기에도 적용되는지'], figma: '피그마 초안 대기' },
  { id: 'CMP-203', name: '계약 카드', key: 'ContractCard', category: '도메인 컴포넌트', entity: 'ENT-CONTRACT', variants: ['유지', '실효', '해지'], states: ['기본', '만기 임박'], props: ['contractNo', 'product', 'premium', 'expiry'], tokens: ['color.surface', 'color.border', 'color.warn', 'radius.m'], uses: ['Card', 'Text'], a11y: ['만기 임박은 색과 문구 둘 다로'], figma: '피그마 초안 대기' },
];

export const designPatterns = ['요약 숫자 영역 (MetricCard ×n)', '필터 한 줄 (FilterBar)', '목록 + 카드 반복', '빈 상태 (EmptyState)', '확인 패널 (ConfirmPanel)', '정책 안내 (Notice)', '권한 없음 · 오류 (공통)'];

export interface IdentityProposal { value: string | string[]; at: string; reason: string }

/** 베이스: 이 사이트의 아이덴티티. 프로젝트 생성 시 확정되고 이후 수정할 수 없다. 모든 기획 · 디자인 · 검증이 이 위에서 이뤄진다. */
export interface Identity {
  tone: string;          // 톤 · 문체
  donts: string[];       // 하지 않는 것
  name: string;          // 프로젝트명. PM만 고친다
  notes: Record<string, string>; // 항목별 "이 값이 정하는 것" (기본값은 IDENTITY_FIELDS.effect)
  industry: string;      // 산업
  serviceType: string;   // 서비스 성격
  user: string;          // 사용자
  roles: string[];       // 내부 역할
  domains: string[];     // 핵심 업무 영역
  channel: string;       // 채널
  locale: string;        // 언어 · 지역
  generation: string;    // 화면 생성 방식
  fixedAt: string;
  fixedBy: string;
  /** AI 컨텍스트: 에이전트가 초안을 쓸 때 읽는 자료(요구사항 정의서 · 규정 · 용어집 …) */
  contexts: ContextDoc[];
  /** 에이전트가 표를 썼고 아직 사람이 저장(확정)하지 않았다. 변경 저장하면 지워진다 */
  agentDraft?: { at: string; fields: (keyof Identity)[]; basis: string };
  /** 확정된 항목에 대한 에이전트 제안. 덮어쓰지 않고 담당자가 적용 · 무시한다. 목록 항목은 추가분만 담는다. */
  agentProposals?: Partial<Record<string, IdentityProposal>>;
  /** 항목별 확정 기록. 없으면 '담당자 작성'(미확정) */
  fieldReview?: Partial<Record<string, Review>>;
}

export const CONTEXT_KINDS = ['요구사항 정의서', '정책 · 규정', '용어집', '화면 가이드', '회의록', '기타'] as const;
export type ContextKind = (typeof CONTEXT_KINDS)[number];
/** 첨부 파일 한 건. 본체는 브라우저 저장소(store/files.ts)에 id 로 있고, 여기는 메타데이터다. */
export interface ContextDoc {
  id: string;
  kind: ContextKind;
  /** 파일명 */
  title: string;
  size: number;
  mime: string;
  /** 텍스트 파일이면 읽어 둔 본문. 에이전트가 읽는다. 그 밖의 형식은 서버가 생기면 추출 */
  content: string;
  addedBy: string;
  addedAt: string;
  /** 예시 데이터: 본체 파일이 없다 */
  sample?: boolean;
  /** 에이전트가 이 파일을 읽고 베이스를 쓴 시각. 없으면 아직 분석 전 → "AI 분석 후 베이스 반영" 버튼이 뜬다 */
  analyzedAt?: string;
}

export const identity: Identity = {
  name: project.name,
  tone: '존댓말 · 짧은 문장 · 결론 먼저 · 숫자는 단위와 함께',
  donts: ['홍보 · 마케팅 · 이벤트 화면', '내부 용어 그대로 노출', '영어 화면 · 외래어 남용', '규제에 어긋나는 유도 문구'],
  notes: {},
  industry: '금융 · 보험',
  serviceType: '영업지원시스템',
  user: '고객',
  roles: ['승인권자', '요청자', '재무팀'],
  domains: ['결재', '고객', '계약'],
  channel: '웹 · 데스크톱 우선, 모바일 대응',
  locale: '한국어 · 대한민국',
  generation: '에이전트 조립 (A2UI v1.0)',
  fixedAt: '2026-12-11',
  fieldReview: Object.fromEntries(['industry', 'serviceType', 'user', 'roles', 'domains', 'channel', 'locale', 'tone', 'donts', 'generation'].map((k) => [k, { origin: 'human', confirmedBy: '기획 PL 이민호', confirmedAt: '2026-12-11' }])),
  fixedBy: '기획 PL 이민호',
  contexts: [
    { id: 'CTX-001', kind: '요구사항 정의서', title: '영업지원시스템_요구사항정의서_v2.xlsx', size: 184_320, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', addedBy: '기획 PL 이민호', addedAt: '2026-12-11', sample: true, analyzedAt: '2026-12-11',
      content: 'REQ-001 결재 요청자는 결재 현황을 한 화면에서 본다.\nREQ-002 승인권자는 결재를 승인 · 반려하며 반려 사유는 필수다.\nREQ-003 고객 요약은 최근 3건 상담과 보유 계약을 함께 보여준다.\nREQ-004 계약 상태 변경은 이력을 남기고 되돌릴 수 없다.' },
    { id: 'CTX-002', kind: '용어집', title: '영업계약_용어집.docx', size: 61_440, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', addedBy: '기획 PL 이민호', addedAt: '2026-12-11', sample: true, analyzedAt: '2026-12-11',
      content: '결재: 요청 → 승인 · 반려로 끝나는 내부 승인 절차\n보전: 유지 중인 계약의 변경 · 부활 · 해지 업무\n청약: 계약 체결 전 고객의 가입 신청' },
  ],
};

/** 받침 유무로 조사를 고른다. josa('고객') → '이', josa('회사') → '가' */
export function josa(word: string, withBatchim = '이', without = '가') {
  const c = word.trim().charCodeAt(word.trim().length - 1);
  if (Number.isNaN(c) || c < 0xac00 || c > 0xd7a3) return withBatchim;
  return (c - 0xac00) % 28 ? withBatchim : without;
}


/** 한 줄 정의와 설명은 표의 값으로 조립된다. 표를 고치면 여기도 따라 바뀐다. */
export function identityText(i: Identity) {
  const domains = i.domains.join(' · ') || '핵심 업무';
  const roles = i.roles.join(' · ');
  const headline = `${domains} 업무를 ${i.user}${josa(i.user)} 직접 처리하는 ${i.industry} ${i.serviceType}`;
  const paragraphs = [
    `${i.user}${josa(i.user)} 하루에도 여러 번 하는 ${domains} 처리를 빠르고 틀림없이 끝내는 데 목적이 있다.${roles ? ` 내부에서는 ${roles}${josa(roles, '이', '가')} 함께 움직인다.` : ''}`,
    `화면은 설명이 아니라 처리를 위해 존재한다. 사용자가 할 말을 먼저 하면 ${i.generation}(으)로 필요한 화면을 조립해 보여주고 다음 행동을 제안한다.`,
    `말투와 표기는 ${i.tone}. ${i.locale} 기준의 날짜 · 통화 형식을 따르고, ${i.channel}.`,
    i.donts.length ? `하지 않는 것: ${i.donts.join(', ')}.` : '',
  ].filter(Boolean);
  return { headline, paragraphs };
}

/** 아이덴티티 항목마다 "무엇을 정하는지"와 "어느 페이지에 반영되는지" */
export const IDENTITY_FIELDS: { key: keyof Identity; label: string; list?: boolean; effect: string; where: { to: string; label: string }[] }[] = [
  { key: 'industry', label: '산업', effect: '용어, 규제(금융소비자보호법), 숫자 표기 규칙의 기준', where: [{ to: '/plan/policies', label: '정책 카드' }, { to: '/design?tab=토큰', label: '디자인 토큰' }] },
  { key: 'serviceType', label: '서비스 성격', effect: '업무 처리가 목적. 홍보 · 마케팅 화면은 만들지 않는다', where: [{ to: '/plan/scenarios', label: '시나리오 맵' }, { to: '/page/screens', label: '화면 정의' }] },
  { key: 'user', label: '사용자', effect: '모든 발화 예시와 화면은 이 사용자 관점. 내부 용어를 그대로 노출하지 않는다', where: [{ to: '/plan/scenarios', label: '시나리오 맵 · 발화' }, { to: '/plan/evals', label: '평가 시나리오' }] },
  { key: 'roles', label: '내부 역할', list: true, effect: '권한 매트릭스의 행, 시나리오 맵 역할 필터, 유저 플로우의 역할 선택지', where: [{ to: '/plan/permissions', label: '권한 매트릭스' }, { to: '/plan/scenarios', label: '시나리오 맵' }, { to: '/page/flows', label: '유저 플로우' }] },
  { key: 'domains', label: '핵심 업무 영역', list: true, effect: '시나리오 맵의 열, 엔티티 · 정책 · 스킬 목록의 영역 탭', where: [{ to: '/plan/scenarios', label: '시나리오 맵' }, { to: '/page/sitemap', label: 'IA · 사이트맵' }, { to: '/page/screens', label: '화면 정의' }] },
  { key: 'channel', label: '채널', effect: '기준 해상도 1440 / 390, 터치 크기 규칙', where: [{ to: '/design', label: '디자인 · 베이스' }] },
  { key: 'locale', label: '언어 · 지역', effect: '날짜 · 통화 형식(원, YYYY-MM-DD), 존댓말 톤', where: [{ to: '/design', label: '디자인 · 베이스' }, { to: '/plan/evals', label: '평가 시나리오' }] },
  { key: 'tone', label: '톤 · 문체', effect: '모든 화면 문구와 에이전트 안내문의 말투', where: [{ to: '/plan/skills', label: '업무 스킬' }, { to: '/plan/evals', label: '평가 시나리오' }] },
  { key: 'donts', label: '하지 않는 것', list: true, effect: '이에 해당하는 제안은 AI가 거절한다', where: [{ to: '/plan/scenarios', label: '시나리오 맵' }, { to: '/page/screens', label: '화면 정의' }] },
  { key: 'generation', label: '화면 생성 방식', effect: '화면은 코드가 아니라 자산에서 생성된다', where: [{ to: '/publish', label: '빌드' }] },
];

export const scenarios: Scenario[] = [
  { id: 'SCN-APV-001', title: '결재 현황 확인', domain: '결재', roles: ['승인권자', '요청자'], utterances: ['이번 주 결재 대기 건 정리해줘', '내가 올린 결재 어디까지 갔어?', '오늘 마감인 결재 있어?', '재무 검토 필요한 건만 보여줘'], status: '합의됨', skillId: 'approval-status-summary', entityId: 'ENT-APPROVAL', evalCount: 12 },
  { id: 'SCN-APV-002', title: '결재 승인 · 반려', domain: '결재', roles: ['승인권자'], utterances: ['이 건 승인해줘', '예산 초과라 반려할게', '반려 사유 적어서 돌려보내'], status: '합의됨', skillId: 'approval-decision', entityId: 'ENT-APPROVAL', evalCount: 8 },
  { id: 'SCN-APV-003', title: '대리 결재 지정', domain: '결재', roles: ['승인권자'], utterances: ['휴가 동안 김팀장한테 결재 넘겨줘'], status: '초안', entityId: 'ENT-APPROVAL', evalCount: 0 },
  { id: 'SCN-CUS-001', title: '고객 요약 보기', domain: '고객', roles: ['요청자', '승인권자'], utterances: ['이 고객 요약해줘', '최근 상담 내용 뭐였지?', '계약 몇 개 있어?', '민원 이력 있어?', '담당자 누구야?'], status: '검토 중', skillId: 'customer-summary', entityId: 'ENT-CUSTOMER', evalCount: 5 },
  { id: 'SCN-CUS-002', title: '상담 이력 정리', domain: '고객', roles: ['요청자'], utterances: ['이번 달 상담 이력 정리해줘', '미해결 상담 건 보여줘'], status: '초안', entityId: 'ENT-CUSTOMER', evalCount: 0 },
  { id: 'SCN-CON-001', title: '계약 현황 조회', domain: '계약', roles: ['요청자', '재무팀'], utterances: ['유지 중인 계약 보여줘', '이번 달 만기 계약 있어?', '납입 연체 계약 찾아줘'], status: '검토 중', skillId: 'contract-status', entityId: 'ENT-CONTRACT', evalCount: 3 },
  { id: 'SCN-CON-002', title: '갱신 대상 안내', domain: '계약', roles: ['요청자'], utterances: [], status: '초안', entityId: 'ENT-CONTRACT', evalCount: 0 },
  { id: 'SCN-CON-003', title: '해지 요청 처리', domain: '계약', roles: ['요청자', '재무팀'], utterances: [], status: '초안', entityId: 'ENT-CONTRACT', evalCount: 0 },
];

export const entities: Entity[] = [
  {
    id: 'ENT-APPROVAL',
    name: '결재',
    status: '고객 합의 대기',
    fields: [
      { id: 'title', label: '제목', type: '텍스트', required: true, rule: '최대 40자' },
      { id: 'amount', label: '금액', type: '원', required: true, rule: '천 단위 쉼표, 0 이상' },
      { id: 'requester', label: '요청자', type: '사람', required: true, rule: '이름 + 부서' },
      { id: 'dueDate', label: '마감일', type: '날짜', required: false, rule: '없으면 "마감 없음"' },
    ],
    states: [
      { key: 'pending', label: '대기', actions: [{ label: '승인 · 반려', role: '승인권자' }, { label: '회수', role: '요청자' }], after: '' },
      { key: 'approved', label: '승인', actions: [], after: '행동 없음', from: 'pending' },
      { key: 'rejected', label: '반려', actions: [], after: '재상신 (요청자)', from: 'pending' },
      { key: 'withdrawn', label: '회수', actions: [], after: '재상신 (요청자)', from: 'pending' },
    ],
    displayRules: ['마감 2일 이내는 "마감 임박" 배지와 함께 강조', '금액 1천만 원 초과는 "재무 검토 필요" 배지', '5건 넘으면 요약 숫자(MetricCard)를 목록보다 먼저', '0건이면 빈 상태 안내 (공통 패턴)'],
    history: [
      { version: 'v0.3', note: '마감일 "없으면 마감 없음" 규칙 추가', date: '2026-12-10' },
      { version: 'v0.2', note: '상태 "회수" 추가 · 요청자 행동 정의', date: '2026-12-03' },
      { version: 'v0.1', note: '고객 화면설계서에서 항목 4개 추출', date: '2026-11-28' },
    ],
    customerComment: '[고객 담당자] 회수 후 재상신 시 기존 결재선을 유지해야 해요.',
    aiSuggestion: {
      id: 'sug-hold',
      source: '고객 자료에서 추출',
      message: "기존 화면설계서에 '보류' 상태가 있어요. 상태로 추가할까요?",
      apply: () => ({}),
    },
  },
  {
    id: 'ENT-CUSTOMER',
    name: '고객',
    status: '검토 중',
    fields: [
      { id: 'name', label: '이름', type: '텍스트', required: true, rule: '마스킹: 가운데 글자' },
      { id: 'customerNo', label: '고객번호', type: '코드', required: false, rule: '시스템 자동 부여 · 10자리' },
      { id: 'contractCount', label: '보유 계약 수', type: '숫자', required: false, rule: '0 이상' },
      { id: 'lastContact', label: '최근 상담일', type: '날짜', required: false, rule: '없으면 "상담 이력 없음"' },
    ],
    states: [
      { key: 'active', label: '정상', actions: [{ label: '상담 등록', role: '요청자' }], after: '' },
      { key: 'dormant', label: '휴면', actions: [], after: '재활성화 (요청자)', from: 'active' },
    ],
    displayRules: ['개인정보 항목은 마스킹 규칙 우선', '민원 이력이 있으면 요약 상단에 배지'],
    history: [{ version: 'v0.1', note: '고객 데이터 사전에서 추출', date: '2026-12-01' }],
  },
  {
    id: 'ENT-CONTRACT',
    name: '계약',
    status: '초안',
    fields: [
      { id: 'contractNo', label: '증권번호', type: '코드', required: false, rule: '시스템 자동 부여 · 12자리' },
      { id: 'product', label: '상품', type: '텍스트', required: true, rule: '상품 코드표 참조' },
      { id: 'premium', label: '보험료', type: '원', required: true, rule: '천 단위 쉼표' },
      { id: 'expiry', label: '만기일', type: '날짜', required: true, rule: '만기 30일 이내 강조' },
    ],
    states: [
      { key: 'inforce', label: '유지', actions: [{ label: '해지 요청', role: '요청자' }], after: '' },
      { key: 'lapsed', label: '실효', actions: [], after: '부활 청약 (요청자)', from: 'inforce' },
      { key: 'terminated', label: '해지', actions: [], after: '행동 없음', from: 'inforce' },
    ],
    displayRules: ['만기 30일 이내는 "만기 임박" 배지', '납입 연체는 금액과 함께 경고 색'],
    history: [{ version: 'v0.1', note: '초안 생성', date: '2026-12-08' }],
  },
];

/** 공통 엔티티: 영역과 무관하게 모든 화면이 같이 쓴다. 에이전트 초안으로 들어오고 확정해야 초록이 된다. */
const COMMON_NOTE = '에이전트 초안 · 모든 영역이 같이 쓰는 공통 엔티티. 베이스의 역할 · 톤 · 언어 기준';
export const commonEntities: Entity[] = [
  {
    id: 'ENT-USER', name: '담당자', status: '초안', common: true,
    fields: [
      { id: 'userId', label: '사번', type: '코드', required: false, rule: '시스템 자동 부여 · 입력 없음 · 화면 비노출' },
      { id: 'name', label: '이름', type: '텍스트', required: true, rule: '예: 김민수 · 고객 화면엔 이름만' },
      { id: 'role', label: '내부 역할', type: '상태', required: true, rule: '승인권자 · 요청자 · 재무팀 (베이스 내부 역할)' },
      { id: 'orgId', label: '소속', type: '선택', required: true, rule: '조직에서 선택 · 화면엔 조직명만 (예: 영업1팀)' },
      { id: 'delegate', label: '대리인', type: '사람', required: false, rule: '기간 포함 · 만료되면 자동 해제' },
      { id: 'contact', label: '연락처', type: '텍스트', required: false, rule: '내선 · 기본 숨김, 누르면 표시' },
    ],
    states: [
      { key: 'active', label: '재직', actions: [{ label: '대리 지정', role: '승인권자' }], after: '' },
      { key: 'away', label: '부재', actions: [{ label: '복귀', role: '승인권자' }], after: '대리인에게 권한 위임 · 이름 옆에 "부재"', from: 'active' },
      { key: 'inactive', label: '퇴직', actions: [], after: '행동 없음 · 이력에만 남음', from: 'active' },
    ],
    displayRules: ['"이름 · 소속" 형태로 표시 (예: 김민수 · 영업1팀), 사번 · 연락처는 기본 숨김', '부재 중이면 "김민수 · 부재 · 대리 박지연"', '퇴직자는 회색 글씨 + "(퇴직)"'],
    history: [{ version: 'v0.4', note: COMMON_NOTE, date: '2026-12-16' }],
    review: { origin: 'agent' },
  },
  {
    id: 'ENT-ORG', name: '조직', status: '초안', common: true,
    fields: [
      { id: 'orgId', label: '조직 코드', type: '코드', required: false, rule: '시스템 자동 부여 · 입력 없음 · 화면 비노출' },
      { id: 'name', label: '조직명', type: '텍스트', required: true, rule: '예: 영업1팀 · 약어 금지 (영1팀 ✕)' },
      { id: 'level', label: '단계', type: '상태', required: true, rule: '본부 · 부 · 팀' },
      { id: 'parentId', label: '상위 조직', type: '선택', required: false, rule: '조직에서 선택 · 예: 영업1팀 → 영업부 → 영업본부' },
      { id: 'head', label: '조직장', type: '사람', required: false, rule: '담당자 엔티티 참조' },
    ],
    states: [
      { key: 'active', label: '운영', actions: [], after: '' },
      { key: 'merged', label: '통합됨', actions: [], after: '새 조직으로 안내 · 기존 건은 "(구) 영업1팀"', from: 'active' },
      { key: 'closed', label: '폐지', actions: [], after: '선택지에서 숨김 · 이력에만', from: 'active' },
    ],
    displayRules: ['팀 단위까지만 표시, 본부 · 부는 필요할 때만 (예: 영업본부 > 영업부 > 영업1팀)', '통합 · 폐지된 조직은 "(구) 영업1팀"', '조직 선택지는 트리 대신 검색 (조직이 수십 개)'],
    history: [{ version: 'v0.4', note: COMMON_NOTE, date: '2026-12-16' }],
    review: { origin: 'agent' },
  },
  {
    id: 'ENT-ATTACHMENT', name: '첨부 파일', status: '초안', common: true,
    fields: [
      { id: 'fileName', label: '파일명', type: '텍스트', required: true, rule: '예: 견적서_2026-12.pdf · 40자 넘으면 말줄임' },
      { id: 'size', label: '크기', type: '숫자', required: false, rule: '파일에서 자동 계산 · 입력 없음 · KB · MB 단위 (예: 2.4 MB)' },
      { id: 'mime', label: '종류', type: '코드', required: false, rule: '파일에서 자동 판별 · 입력 없음 · 아이콘으로 표시 (PDF · 이미지 · 문서)' },
      { id: 'uploadedBy', label: '올린 사람', type: '사람', required: false, rule: '로그인 사용자 자동 · 입력 없음 · 담당자 참조' },
      { id: 'uploadedAt', label: '올린 시각', type: '일시', required: false, rule: '시스템 자동 기록 · YYYY-MM-DD HH:mm' },
    ],
    states: [
      { key: 'uploading', label: '올리는 중', actions: [{ label: '취소', role: '요청자' }], after: '' },
      { key: 'ready', label: '완료', actions: [{ label: '삭제', role: '요청자' }], after: '', from: 'uploading' },
      { key: 'failed', label: '실패', actions: [{ label: '다시 올리기', role: '요청자' }], after: '', from: 'uploading' },
    ],
    displayRules: ['10MB 초과는 올리기 전에 안내', '이미지는 썸네일, 그 외는 아이콘 + 파일명'],
    history: [{ version: 'v0.4', note: COMMON_NOTE, date: '2026-12-16' }],
    review: { origin: 'agent' },
  },
  {
    id: 'ENT-COMMENT', name: '코멘트', status: '초안', common: true,
    fields: [
      { id: 'author', label: '작성자', type: '사람', required: false, rule: '로그인 사용자 자동 · 입력 없음 · 내 글엔 "나" 표시' },
      { id: 'body', label: '내용', type: '텍스트', required: true, rule: '500자 · 줄바꿈 유지 (예: "금액 재확인 부탁드립니다")' },
      { id: 'mentions', label: '언급', type: '사람', required: false, rule: '@이름 · 언급된 사람에게 알림' },
      { id: 'at', label: '작성 시각', type: '일시', required: false, rule: '시스템 자동 기록 · 오늘은 "14:32", 그 외 "12-17 14:32"' },
      { id: 'target', label: '대상', type: '코드', required: false, rule: '화면에서 자동 연결 · 입력 없음 (예: 결재 APV-1024)' },
    ],
    states: [
      { key: 'posted', label: '등록', actions: [{ label: '수정', role: '요청자' }, { label: '삭제', role: '요청자' }], after: '' },
      { key: 'edited', label: '수정됨', actions: [{ label: '삭제', role: '요청자' }], after: '"수정됨" 꼬리표', from: 'posted' },
      { key: 'deleted', label: '삭제됨', actions: [], after: '자리는 남기고 "삭제된 코멘트입니다"', from: 'posted' },
    ],
    displayRules: ['말풍선 · 최근 것이 아래 · 작성자와 시각을 한 줄로', '내 코멘트만 수정 · 삭제 가능', '처리 이력과 같은 타임라인에 섞되 코멘트는 말풍선, 이력은 한 줄'],
    history: [{ version: 'v0.4', note: COMMON_NOTE, date: '2026-12-16' }],
    review: { origin: 'agent' },
  },
  {
    id: 'ENT-HISTORY', name: '처리 이력', status: '초안', common: true,
    fields: [
      { id: 'kind', label: '종류', type: '상태', required: false, rule: '시스템 자동 분류 · 상태 변경 · 항목 수정 · 시스템' },
      { id: 'actor', label: '처리자', type: '사람', required: false, rule: '시스템 자동 기록 · 자동 처리는 "시스템"' },
      { id: 'before', label: '변경 전', type: '텍스트', required: false, rule: '시스템 자동 기록 · 예: 대기' },
      { id: 'after', label: '변경 후', type: '텍스트', required: false, rule: '시스템 자동 기록 · 예: 승인' },
      { id: 'at', label: '시각', type: '일시', required: false, rule: '시스템 자동 기록 · YYYY-MM-DD HH:mm' },
      { id: 'target', label: '대상', type: '코드', required: false, rule: '화면에서 자동 연결 · 입력 없음 (예: 결재 APV-1024)' },
    ],
    states: [
      { key: 'recorded', label: '기록됨', actions: [{ label: '되돌리기', role: '승인권자' }], after: '수정 · 삭제 불가' },
      { key: 'reverted', label: '되돌림', actions: [], after: '되돌린 것도 새 이력으로 남음', from: 'recorded' },
    ],
    displayRules: ['한 줄 요약 (예: "대기 → 승인 · 김민수 · 12-17 14:32")', '코멘트보다 작은 글씨 · 회색', '오래된 이력은 접고 "이전 이력 12개 더 보기"'],
    history: [{ version: 'v0.4', note: COMMON_NOTE, date: '2026-12-16' }],
    review: { origin: 'agent' },
  },
  {
    id: 'ENT-CODE', name: '코드값', status: '초안', common: true,
    fields: [
      { id: 'group', label: '코드 그룹', type: '선택', required: true, rule: '예: 상품 · 부서 · 반려 사유' },
      { id: 'code', label: '코드', type: '코드', required: false, rule: '시스템 자동 부여 · 입력 없음 · 화면 비노출' },
      { id: 'label', label: '라벨', type: '텍스트', required: true, rule: '예: "서류 미비" · 내부 약어 금지' },
      { id: 'order', label: '순서', type: '숫자', required: false, rule: '없으면 가나다순' },
      { id: 'active', label: '사용 여부', type: '상태', required: true, rule: '미사용은 선택지에서 숨김' },
    ],
    states: [
      { key: 'inUse', label: '사용', actions: [{ label: '중지', role: '재무팀' }], after: '' },
      { key: 'retired', label: '미사용', actions: [], after: '기존 데이터엔 라벨 유지', from: 'inUse' },
    ],
    displayRules: ['화면엔 라벨만, 코드는 절대 노출하지 않음', '선택지가 7개 넘으면 검색 가능한 선택기'],
    history: [{ version: 'v0.4', note: COMMON_NOTE, date: '2026-12-16' }],
    review: { origin: 'agent' },
  },
];
entities.push(...commonEntities);

export const policies: Policy[] = [
  {
    id: 'POL-APPROVAL-001',
    title: '고액 결재 재무 검토',
    version: 'v1.2',
    owner: '재무팀',
    condition: { subject: '결재의', field: '금액', op: '초과', value: '10,000,000원' },
    action: '팀장 승인 요청 전에 재무팀 검토를 먼저 요청한다',
    exception: '재무 검토를 거친 예산 항목 (예산 코드 F-로 시작)',
    apply: { agentNotice: true, systemEnforce: true },
    decisionTable: [
      { amount: '1천만 원 이하', budget: '무관', result: '팀장 승인으로 진행' },
      { amount: '1천만 원 초과', budget: 'F-로 시작', result: '팀장 승인으로 진행 (예외)' },
      { amount: '1천만 원 초과', budget: '그 외', result: '재무 검토 후 팀장 승인', strong: true },
    ],
    source: '[규정집 조항] · 고객 자료에서 추출',
    skills: ['approval-status-summary', 'approval-decision', 'expense-submit'],
    screenEffect: "ApprovalCard의 '재무 검토 필요' 배지와 '재무 검토 요청' 버튼",
    history: [
      { version: 'v1.2', note: '기준 금액 변경', date: '2026-12-09' },
      { version: 'v1.1', note: '예외 추가', date: '2026-12-02' },
    ],
    aiCheck: { title: 'AI 점검 · 충돌 1건', message: 'POL-APPROVAL-004 대리 결재와 조건이 겹쳐요. 대리 결재자도 재무 검토를 거쳐야 하나요?', link: 'POL-APPROVAL-004' },
  },
  {
    id: 'POL-APPROVAL-002',
    title: '결재선 자동 지정',
    version: 'v1.0',
    owner: '경영지원팀',
    condition: { subject: '결재의', field: '요청자 부서', op: '일치', value: '조직도 기준' },
    action: '요청자의 직속 팀장을 1차 승인권자로 자동 지정한다',
    exception: '요청자가 팀장인 경우 본부장으로',
    apply: { agentNotice: true, systemEnforce: false },
    decisionTable: [
      { amount: '팀원', budget: '—', result: '팀장 → 본부장' },
      { amount: '팀장', budget: '—', result: '본부장' },
    ],
    source: '[결재 규정 3조] · 고객 자료에서 추출',
    skills: ['expense-submit'],
    screenEffect: '결재 상신 화면의 결재선 기본값',
    history: [{ version: 'v1.0', note: '초안', date: '2026-12-01' }],
  },
  {
    id: 'POL-APPROVAL-003',
    title: '마감 임박 알림',
    version: 'v1.0',
    owner: '경영지원팀',
    condition: { subject: '결재의', field: '마감일', op: '이내', value: '2일' },
    action: '목록 상단에 정렬하고 "마감 임박" 배지를 붙인다',
    exception: '마감일이 없는 결재',
    apply: { agentNotice: true, systemEnforce: false },
    decisionTable: [
      { amount: '2일 이내', budget: '—', result: '상단 정렬 + 배지', strong: true },
      { amount: '그 외', budget: '—', result: '기본 정렬' },
    ],
    source: '[인터뷰 · 승인권자]',
    skills: ['approval-status-summary'],
    screenEffect: "ApprovalCard의 '마감 임박' 배지와 정렬 순서",
    history: [{ version: 'v1.0', note: '초안', date: '2026-12-05' }],
  },
  {
    id: 'POL-APPROVAL-004',
    title: '대리 결재',
    version: 'v0.9',
    owner: '경영지원팀',
    condition: { subject: '승인권자가', field: '부재 상태', op: '일 때', value: '휴가 · 출장' },
    action: '지정된 대리 결재자가 승인 · 반려를 대신한다',
    exception: '1천만 원 초과 결재는 대리 불가 (재무팀 확인 필요)',
    apply: { agentNotice: true, systemEnforce: false },
    decisionTable: [
      { amount: '1천만 원 이하', budget: '—', result: '대리 결재자 승인 가능' },
      { amount: '1천만 원 초과', budget: '—', result: '본 승인권자 복귀 후 처리', strong: true },
    ],
    source: '[규정집 조항] · 고객 자료에서 추출',
    skills: ['approval-decision'],
    screenEffect: '대리 결재 중 배지, 승인 버튼 노출 조건',
    history: [{ version: 'v0.9', note: '초안', date: '2026-12-07' }],
  },
];

export const skills: Skill[] = [
  {
    id: 'approval-status-summary',
    scenarioId: 'SCN-APV-001',
    when: '사용자가 결재 대기·진행 현황을 묻거나 정리를 요청할 때. 개별 승인·반려 처리는 approval-decision을 쓴다.',
    inputs: ['기간 · 없으면 이번 주', '범위 · 없으면 물어보기'],
    steps: [
      { text: '권한 확인', tagLabel: '권한 · 결재 조회' },
      { text: '결재 목록 조회', tagLabel: '도구 · ', tagValue: 'approval.list' },
      { text: '마감 임박 순 정렬, 2일 이내 강조', tagLabel: '엔티티 · 결재 표시 규칙' },
      { text: '화면 조립, 5건 넘으면 요약 숫자 먼저', tagLabel: '컴포넌트 · List, ApprovalCard, MetricCard' },
    ],
    policies: ['POL-APPROVAL-001', 'POL-APPROVAL-004'],
    checkpoints: ['승인 · 반려 전 한 번 더 확인 (되돌릴 수 없음)'],
    donts: ['다른 부서 결재를 요약에 포함하지 않는다'],
    evalCount: 12,
    lastRun: '실행 전',
    aiCheck: { message: '결재가 0건일 때의 처리가 없어요. 빈 상태 안내를 추가할까요?' },
  },
  {
    id: 'approval-decision',
    scenarioId: 'SCN-APV-002',
    when: '사용자가 특정 결재를 승인하거나 반려하려 할 때. 현황 요약은 approval-status-summary를 쓴다.',
    inputs: ['결재 ID · 없으면 목록에서 고르게', '반려 사유 · 반려일 때 필수'],
    steps: [
      { text: '권한 확인 (승인권자 또는 대리 결재자)', tagLabel: '권한 · 결재 승인' },
      { text: '정책 확인: 금액 · 예산 코드', tagLabel: '정책 · POL-APPROVAL-001' },
      { text: '확인 패널 표시 후 처리', tagLabel: '컴포넌트 · ConfirmPanel' },
      { text: '결과 안내, 결재함으로 복귀', tagLabel: '도구 · ', tagValue: 'approval.decide' },
    ],
    policies: ['POL-APPROVAL-001', 'POL-APPROVAL-004'],
    checkpoints: ['승인 · 반려는 되돌릴 수 없으므로 확인 패널 필수'],
    donts: ['반려 사유 없이 반려하지 않는다'],
    evalCount: 8,
    lastRun: '실행 전',
  },
  {
    id: 'customer-summary',
    scenarioId: 'SCN-CUS-001',
    when: '사용자가 특정 고객의 전반적인 상황을 물을 때. 계약 상세는 contract-status를 쓴다.',
    inputs: ['고객 식별값 · 이름 또는 고객번호'],
    steps: [
      { text: '권한 확인 (개인정보 열람)', tagLabel: '권한 · 고객 조회' },
      { text: '고객 · 계약 · 상담 조회', tagLabel: '도구 · ', tagValue: 'customer.get' },
      { text: '요약 카드 조립, 민원 이력 우선', tagLabel: '컴포넌트 · CustomerSummaryCard' },
    ],
    policies: [],
    checkpoints: ['마스킹 규칙 적용 여부'],
    donts: ['주민번호 전체를 표시하지 않는다'],
    evalCount: 5,
    lastRun: '실행 전',
  },
  {
    id: 'contract-status',
    scenarioId: 'SCN-CON-001',
    when: '사용자가 계약의 유지·만기·연체 상태를 물을 때.',
    inputs: ['범위 · 고객 또는 기간'],
    steps: [
      { text: '권한 확인', tagLabel: '권한 · 계약 조회' },
      { text: '계약 목록 조회', tagLabel: '도구 · ', tagValue: 'contract.list' },
      { text: '만기 임박 순 정렬', tagLabel: '엔티티 · 계약 표시 규칙' },
    ],
    policies: [],
    checkpoints: [],
    donts: [],
    evalCount: 3,
    lastRun: '실행 전',
  },
];

export const permissions: PermissionRow[] = [
  { role: '승인권자', view: '내 결재선의 모든 결재', act: '승인 · 반려 · 대리 지정', approve: '1천만 원 이하 (초과는 재무 검토 후)' },
  { role: '요청자', view: '내가 올린 결재', act: '상신 · 회수 · 재상신', approve: '—' },
  { role: '재무팀', view: '재무 검토 요청된 결재', act: '재무 검토 완료 · 반려', approve: '재무 검토' },
];

export const evalCases: EvalCase[] = [
  { id: 'EV-01', scenarioId: 'SCN-APV-001', utterance: '이번 주 결재 대기 건 정리해줘', condition: '승인권자 · 대기 6건', expect: 'MetricCard 3개 + ApprovalCard 6개, 마감 임박 상단', result: '실행 전' },
  { id: 'EV-02', scenarioId: 'SCN-APV-001', utterance: '오늘 마감인 결재 있어?', condition: '승인권자 · 마감 임박 2건', expect: '마감 임박 배지가 붙은 카드 2개만', result: '실행 전' },
  { id: 'EV-03', scenarioId: 'SCN-APV-001', utterance: '재무 검토 필요한 건만 보여줘', condition: '승인권자 · 1천만 원 초과 1건', expect: "'재무 검토 요청' 버튼이 있는 카드 1개", result: '실행 전' },
  { id: 'EV-04', scenarioId: 'SCN-APV-001', utterance: '내가 올린 결재 어디까지 갔어?', condition: '요청자 권한', expect: '승인 버튼 없음, 회수 버튼만', result: '실행 전' },
  { id: 'EV-05', scenarioId: 'SCN-APV-001', utterance: '이번 주 결재 대기 건 정리해줘', condition: '승인권자 · 대기 0건', expect: '0건 안내 화면', result: '실행 전' },
  { id: 'EV-06', scenarioId: 'SCN-APV-002', utterance: '이 건 승인해줘', condition: '500만 원 · 승인권자', expect: '확인 패널 후 승인 처리', result: '실행 전' },
];

/* ───────── 페이지 단위 데이터 ───────── */

export const screens: Screen[] = [
  {
    id: 'SCR-APV-001', title: '결재함', menu: '결재', entities: ['결재'], status: 'done',
    purpose: '승인권자가 처리할 결재를 확인하고 처리', entry: 'GNB 결재함 → 카드 선택 시 결재 상세', defaults: '기간 이번 주 · 마감 임박 순',
    sections: [
      { name: '요약 영역', component: 'MetricCard ×3', desc: '승인 대기 · 마감 2일 이내 · 재무 검토 필요' },
      { name: '필터', component: 'FilterBar', desc: '기간 · 상태 · 범위' },
      { name: '목록', component: 'ApprovalCard 반복', desc: '표시 규칙: 엔티티 "결재" 참조' },
    ],
    events: [
      { element: 'ApprovalCard', event: '선택', result: '결재 상세로 이동' },
      { element: '승인 버튼', event: '클릭', result: '확인 패널 → 승인 처리' },
      { element: '반려 버튼', event: '클릭', result: '사유 입력 → 반려 처리' },
      { element: '재무 검토 요청', event: '클릭', result: '재무팀에 검토 요청', policy: 'POL-APPROVAL-001' },
    ],
    states: [{ label: '정상', status: '정의됨' }, { label: '0건', status: '정의됨' }, { label: '로딩', status: '공통 패턴' }, { label: '권한 없음', status: '미정의' }, { label: '오류', status: '미정의' }],
    outputs: { wireframe: '생성됨', design: '검토 중', publishing: '대기' },
    roles: ['승인권자', '요청자'], policies: ['POL-APPROVAL-001'],
  },
  {
    id: 'SCR-APV-002', title: '결재 상세', menu: '결재', entities: ['결재'], status: 'done',
    purpose: '결재 한 건의 내용을 확인하고 승인 · 반려 · 재무 검토 요청', entry: '결재함 카드 선택', defaults: '—',
    sections: [
      { name: '헤더', component: 'DetailHeader', desc: '제목 · 상태 · 금액' },
      { name: '본문', component: 'FieldList', desc: '엔티티 "결재" 항목 전체' },
      { name: '처리 패널', component: 'ConfirmPanel', desc: '승인 · 반려 · 재무 검토 요청' },
    ],
    events: [
      { element: '승인 버튼', event: '클릭', result: '확인 패널 → 승인 → 결재함 복귀' },
      { element: '재무 검토 요청', event: '클릭', result: '상태: 재무 검토 중', policy: 'POL-APPROVAL-001' },
    ],
    states: [{ label: '정상', status: '정의됨' }, { label: '로딩', status: '공통 패턴' }, { label: '권한 없음', status: '미정의' }],
    outputs: { wireframe: '생성됨', design: '대기', publishing: '대기' },
    roles: ['승인권자'], policies: ['POL-APPROVAL-001'],
  },
  {
    id: 'SCR-APV-003', title: '결재 상신', menu: '결재', entities: ['결재'], status: 'wip',
    purpose: '요청자가 결재를 올린다', entry: 'GNB 결재 > 상신', defaults: '결재선 자동 지정',
    sections: [{ name: '입력 폼', component: 'Form', desc: '엔티티 "결재" 필수 항목' }],
    events: [{ element: '상신 버튼', event: '클릭', result: '결재선 지정 → 상신', policy: 'POL-APPROVAL-002' }],
    states: [{ label: '정상', status: '정의됨' }, { label: '검증 오류', status: '미정의' }],
    outputs: { wireframe: '대기', design: '대기', publishing: '대기' },
    roles: ['요청자'], policies: ['POL-APPROVAL-002'],
  },
  { id: 'SCR-CUS-001', title: '고객 목록', menu: '고객', entities: ['고객'], status: 'done', purpose: '담당 고객을 찾는다', entry: 'GNB 고객', defaults: '최근 상담 순', sections: [{ name: '검색', component: 'SearchBar', desc: '이름 · 고객번호' }, { name: '목록', component: 'CustomerRow 반복', desc: '마스킹 규칙 적용' }], events: [{ element: 'CustomerRow', event: '선택', result: '고객 상세로 이동' }], states: [{ label: '정상', status: '정의됨' }, { label: '0건', status: '정의됨' }], outputs: { wireframe: '생성됨', design: '생성됨', publishing: '검토 중' }, roles: ['요청자', '승인권자'], policies: [] },
  { id: 'SCR-CUS-002', title: '고객 상세', menu: '고객', entities: ['고객', '계약'], status: 'wip', purpose: '고객 요약과 보유 계약', entry: '고객 목록 선택', defaults: '—', sections: [{ name: '요약', component: 'CustomerSummaryCard', desc: '민원 이력 우선' }, { name: '계약', component: 'ContractCard 반복', desc: '만기 임박 순' }], events: [], states: [{ label: '정상', status: '정의됨' }], outputs: { wireframe: '생성됨', design: '대기', publishing: '대기' }, roles: ['요청자'], policies: [] },
  { id: 'SCR-CON-001', title: '계약 목록', menu: '계약', entities: ['계약'], status: 'none', purpose: '', entry: '', defaults: '', sections: [], events: [], states: [], outputs: { wireframe: '대기', design: '대기', publishing: '대기' }, roles: ['요청자'], policies: [] },
  { id: 'SCR-CON-002', title: '계약 상세', menu: '계약', entities: ['계약'], status: 'none', purpose: '', entry: '', defaults: '', sections: [], events: [], states: [], outputs: { wireframe: '대기', design: '대기', publishing: '대기' }, roles: ['요청자'], policies: [] },
  { id: 'SCR-CON-003', title: '계약 갱신', menu: '계약', entities: ['계약'], status: 'none', purpose: '', entry: '', defaults: '', sections: [], events: [], states: [], outputs: { wireframe: '대기', design: '대기', publishing: '대기' }, roles: ['요청자'], policies: [] },
];

export const flows: Flow[] = [
  {
    id: 'FLW-001', title: '결재 처리', role: '승인권자', screens: ['SCR-APV-001', 'SCR-APV-002'], policy: 'POL-APPROVAL-001',
    qa: [
      { id: 'QA-01', path: '결재함 → 상세 → 승인', condition: '500만 원, 승인권자', expect: '확인 패널 후 결재함', result: '실행 전' },
      { id: 'QA-02', path: '결재함 → 상세', condition: '1,500만 원', expect: '재무 검토 요청 버튼', result: '실행 전' },
      { id: 'QA-03', path: '결재함', condition: '대기 0건', expect: '0건 안내 화면', result: '실행 전' },
      { id: 'QA-04', path: '결재함', condition: '요청자 권한', expect: '승인 버튼 없음', result: '실행 전' },
    ],
    aiCheck: { message: "반려 경로와 '재무 검토 중' 상태 화면이 없어요. 엔티티 \"결재\"에도 이 상태가 없습니다." },
  },
  {
    id: 'FLW-002', title: '결재 상신', role: '요청자', screens: ['SCR-APV-003', 'SCR-APV-001'], policy: 'POL-APPROVAL-002',
    qa: [{ id: 'QA-05', path: '상신 → 결재함', condition: '필수 항목 입력', expect: '결재선 자동 지정 후 결재함', result: '실행 전' }],
  },
  {
    id: 'FLW-003', title: '고객 조회', role: '요청자', screens: ['SCR-CUS-001', 'SCR-CUS-002'], policy: '',
    qa: [{ id: 'QA-06', path: '고객 목록 → 상세', condition: '민원 이력 있음', expect: '요약 상단 민원 배지', result: '실행 전' }],
  },
];

export const customerAssets = [
  { name: '업무 매뉴얼, 규정집', use: '정책 카드, 판단 기준', status: '수신' },
  { name: '기존 시스템 화면, 화면설계서', use: '엔티티 항목, 상태, 기존 규칙 추출', status: '수신' },
  { name: '데이터 사전, 코드표', use: '엔티티 정의, 상태 값', status: '수신' },
  { name: '권한 체계 문서', use: '권한 매트릭스', status: '대기' },
  { name: '브랜드 가이드', use: '디자인 토큰', status: '수신' },
  { name: 'API 목록', use: '스킬이 쓸 수 있는 도구 범위', status: '대기' },
];

/* ───── 시드의 검토 상태: 합의된 것은 확정(초록), 나머지는 담당자 작성(파랑) ───── */
const CONFIRMED: Review = { origin: 'human', confirmedBy: '기획 PL 이민호', confirmedAt: '2026-12-11' };
for (const s of scenarios) s.review = s.status === '합의됨' ? CONFIRMED : { origin: 'human' };
for (const e of entities) if (!e.review) e.review = e.id === 'ENT-APPROVAL' ? CONFIRMED : { origin: 'human' };
for (const s of screens) s.review = s.status === 'done' ? CONFIRMED : { origin: 'human' };
for (const s of skills) s.review = s.evalCount > 0 ? CONFIRMED : { origin: 'human' };
