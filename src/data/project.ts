// 프로젝트 샘플 데이터. PPT 1차 화면에 들어 있던 내용을 그대로 구조화했다.
// 실제 서비스에서는 공통 원본 저장소(API)에서 내려온다.

export type AgreeStatus = '합의됨' | '검토 중' | '초안';
export type Domain = '결재' | '고객' | '계약';
export type Role = '승인권자' | '요청자' | '재무팀';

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
  component: { name: string; mismatch?: string };
  skills: string[];
  policies: string[];
  customerComment?: string;
  aiSuggestion?: { id: string; source: string; message: string; apply: () => Partial<Entity> };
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
    component: { name: 'ApprovalCard', mismatch: "Variant에 '회수' 없음" },
    skills: ['approval-status-summary', 'approval-decision'],
    policies: ['POL-APPROVAL-001', 'POL-APPROVAL-004'],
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
      { id: 'customerNo', label: '고객번호', type: '코드', required: true, rule: '10자리' },
      { id: 'contractCount', label: '보유 계약 수', type: '숫자', required: false, rule: '0 이상' },
      { id: 'lastContact', label: '최근 상담일', type: '날짜', required: false, rule: '없으면 "상담 이력 없음"' },
    ],
    states: [
      { key: 'active', label: '정상', actions: [{ label: '상담 등록', role: '요청자' }], after: '' },
      { key: 'dormant', label: '휴면', actions: [], after: '재활성화 (요청자)', from: 'active' },
    ],
    displayRules: ['개인정보 항목은 마스킹 규칙 우선', '민원 이력이 있으면 요약 상단에 배지'],
    history: [{ version: 'v0.1', note: '고객 데이터 사전에서 추출', date: '2026-12-01' }],
    component: { name: 'CustomerSummaryCard' },
    skills: ['customer-summary'],
    policies: [],
  },
  {
    id: 'ENT-CONTRACT',
    name: '계약',
    status: '초안',
    fields: [
      { id: 'contractNo', label: '증권번호', type: '코드', required: true, rule: '12자리' },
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
    component: { name: 'ContractCard' },
    skills: ['contract-status'],
    policies: [],
  },
];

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
