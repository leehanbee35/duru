/**
 * 영역(도메인) 지식. 에이전트가 영역 이름만 보고도 그 업무에 맞는 엔티티 항목 · 상태 · 예시 값을 꺼내 쓴다.
 * 서버가 생기면 이 표는 Claude가 베이스 · 컨텍스트 자료를 읽고 즉석에서 만들지만, 지금은 보험 · 금융 업무에서 흔한 영역을 미리 적어 둔다.
 * 표에 없는 영역은 generic 으로 간다(번호 · 제목 · 상태 · 담당자 · 마감일).
 */
import type { EntityField, EntityState } from '../data/project';

export interface DomainKnowledge {
  /** 이 영역을 뜻하는 이름들. 영역 이름에 하나라도 들어 있으면 매칭 */
  match: string[];
  fields: EntityField[];
  /** 역할은 draftDomain 이 채운다 (r0 · r1) */
  states: { key: string; label: string; actions: { label: string; role: 'r0' | 'r1' }[]; after: string; from?: string }[];
  /** 목록 카드 제목으로 쓸 항목 id */
  titleField: string;
  /** 항목별 예시 값 (화면 조립용) */
  examples: Record<string, string[]>;
  displayRules: string[];
  /** 등록 폼의 제출 버튼 글자 (예: 일정 → 등록, 결재 → 상신) */
  submitLabel: string;
}

const f = (id: string, label: string, type: string, required: boolean, rule = ''): EntityField => ({ id, label, type, required, rule });
const sys = (id: string, label: string) => f(id, label, 'string', true, '시스템 자동 채번');
const updated = f('updatedAt', '최근 변경', 'datetime', true, '시스템 기록 · 수정 불가');

export const DOMAIN_KNOWLEDGE: DomainKnowledge[] = [
  {
    match: ['결재', '승인', '지출 결의', '품의'],
    fields: [
      sys('id', '결재 번호'),
      f('title', '제목', 'string', true, '최대 40자'),
      f('amount', '금액', 'money', true, '천 단위 쉼표, 0 이상'),
      f('requester', '요청자', 'user', true, '이름 + 부서'),
      f('dueDate', '마감일', 'date', false, '없으면 "마감 없음"'),
      f('budgetCode', '예산 코드', 'string', false, '팀 예산 코드 · F-로 시작하면 재무 예산'),
      f('status', '상태', 'enum', true, '대기 · 승인 · 반려 · 회수'),
      updated,
    ],
    states: [
      { key: 'pending', label: '대기', actions: [{ label: '승인 · 반려', role: 'r0' }, { label: '회수', role: 'r1' }], after: '' },
      { key: 'approved', label: '승인', actions: [], after: '행동 없음', from: 'pending' },
      { key: 'rejected', label: '반려', actions: [], after: '재상신 (요청자)', from: 'pending' },
      { key: 'withdrawn', label: '회수', actions: [], after: '재상신 (요청자)', from: 'pending' },
    ],
    titleField: 'title',
    examples: {
      title: ['12월 영업팀 회식비', '보험금 지급 시스템 유지보수 계약', '신규 지점 임차 보증금', '고객 사은품 구매', '영업 차량 리스 갱신', '교육 교재 인쇄비'],
      requester: ['김민수 · 영업1팀', '박지영 · IT기획팀', '이서연 · 총무팀', '최유진 · 마케팅팀', '정하늘 · 영업2팀', '박지훈 · 교육팀'],
      budgetCode: ['S-2026-11', 'IT-2026-03', 'G-2026-07', 'M-2026-02', 'S-2026-12', 'E-2026-01'],
    },
    displayRules: ['마감 2일 이내는 "마감 임박" 배지와 함께 강조', '금액 1천만 원 초과는 "재무 검토 필요" 배지', '5건 넘으면 요약 숫자(MetricCard)를 목록보다 먼저'],
    submitLabel: '상신',
  },
  {
    match: ['일정', '미팅', '약속', '방문'],
    fields: [
      sys('id', '일정 번호'),
      f('title', '일정명', 'string', true, '40자 이내'),
      f('startAt', '시작 일시', 'datetime', true, '10분 단위'),
      f('endAt', '종료 일시', 'datetime', false, '시작 이후'),
      f('place', '장소', 'string', false, '온라인이면 링크'),
      f('customer', '고객', 'user', false, '고객 검색으로 선택'),
      f('attendees', '참석자', 'user', false, '여러 명'),
      f('kind', '유형', 'enum', true, '상담 · 방문 · 내부 회의 · 교육'),
      f('memo', '메모', 'text', false, '500자'),
      f('status', '상태', 'enum', true, '예정 · 진행 중 · 완료 · 취소'),
      updated,
    ],
    states: [
      { key: 'planned', label: '예정', actions: [{ label: '시작', role: 'r0' }, { label: '취소', role: 'r0' }], after: '진행 중 또는 취소' },
      { key: 'ongoing', label: '진행 중', actions: [{ label: '완료', role: 'r0' }], after: '완료', from: 'planned' },
      { key: 'done', label: '완료', actions: [], after: '결과 메모 남김', from: 'ongoing' },
      { key: 'canceled', label: '취소', actions: [{ label: '다시 잡기', role: 'r0' }], after: '새 일정으로', from: 'planned' },
    ],
    titleField: 'title',
    examples: { title: ['김민수 고객 보장 분석 상담', '지점 월간 회의', '신상품 교육', '이서연 고객 방문'], place: ['강남 지점 2층 상담실', '온라인 (Teams)', '본사 교육장', '고객 사무실'], kind: ['상담', '내부 회의', '교육', '방문'], customer: ['김민수', '—', '—', '이서연'], memo: ['보장 공백 자료 준비', '', '', '갱신 안내'] },
    displayRules: ['오늘 일정은 시간순으로 맨 위, 지난 일정은 접어 둔다', '30분 이내 시작은 "곧 시작" 배지', '취소된 일정은 흐리게 · 사유 표시'],
    submitLabel: '등록',
  },
  {
    match: ['상담', '콜', '문의 응대'],
    fields: [
      sys('id', '상담 번호'),
      f('customer', '고객', 'user', true, '고객 검색으로 선택'),
      f('channel', '채널', 'enum', true, '전화 · 방문 · 온라인 · 문자'),
      f('topic', '상담 주제', 'enum', true, '신규 가입 · 보장 분석 · 변경 · 민원 · 기타'),
      f('consultedAt', '상담 일시', 'datetime', true, ''),
      f('summary', '상담 내용', 'text', true, '요점 3줄 이내 · 개인정보 마스킹'),
      f('followUp', '후속 조치', 'text', false, '다음 연락일 · 할 일'),
      f('status', '상태', 'enum', true, '접수 · 진행 중 · 완료'),
      updated,
    ],
    states: [
      { key: 'received', label: '접수', actions: [{ label: '상담 시작', role: 'r0' }], after: '진행 중' },
      { key: 'ongoing', label: '진행 중', actions: [{ label: '완료', role: 'r0' }, { label: '이관', role: 'r1' }], after: '완료 또는 다른 담당자', from: 'received' },
      { key: 'done', label: '완료', actions: [], after: '이력에 남음', from: 'ongoing' },
    ],
    titleField: 'customer',
    examples: { customer: ['김민수', '이서연', '박지훈', '최유진'], channel: ['전화', '방문', '온라인', '문자'], topic: ['보장 분석', '변경', '신규 가입', '민원'], summary: ['실손 보장 공백 확인, 특약 추가 검토', '수익자 변경 요청', '종신 가입 상담, 견적 송부', '청구 지연 불만'], followUp: ['12-20 견적 전달', '서류 접수 대기', '', '지급팀 확인 후 회신'] },
    displayRules: ['고객 이름 옆에 최근 상담일', '후속 조치가 있는 상담은 "할 일" 배지', '상담 내용은 요약 한 줄, 펼치면 전문'],
    submitLabel: '등록',
  },
  {
    match: ['수수료', '커미션', '인센티브'],
    fields: [
      sys('id', '수수료 번호'),
      f('agent', '설계사', 'user', true, '사번 · 이름'),
      f('contractNo', '계약 번호', 'string', true, '계약과 연결'),
      f('kind', '수수료 종류', 'enum', true, '초년도 · 계속 · 유지 · 환수'),
      f('baseAmount', '기준 보험료', 'money', true, '원'),
      f('rate', '요율', 'number', true, '% · 상품 요율표'),
      f('amount', '수수료 금액', 'money', true, '기준 보험료 × 요율'),
      f('payMonth', '지급 월', 'date', true, 'YYYY-MM'),
      f('status', '상태', 'enum', true, '산출 · 확정 · 지급 · 환수'),
      updated,
    ],
    states: [
      { key: 'calculated', label: '산출', actions: [{ label: '확정', role: 'r1' }, { label: '재산출', role: 'r0' }], after: '확정' },
      { key: 'fixed', label: '확정', actions: [{ label: '지급', role: 'r1' }], after: '지급', from: 'calculated' },
      { key: 'paid', label: '지급', actions: [{ label: '환수', role: 'r1' }], after: '환수 가능', from: 'fixed' },
      { key: 'clawback', label: '환수', actions: [], after: '사유 기록', from: 'paid' },
    ],
    titleField: 'contractNo',
    examples: { agent: ['김민수', '이서연', '박지훈', '최유진'], contractNo: ['C-2026-0412', 'C-2026-0398', 'C-2025-9871', 'C-2026-0105'], kind: ['초년도', '계속', '유지', '환수'], baseAmount: ['125,000원', '89,000원', '210,000원', '64,000원'], rate: ['35', '5', '3', '35'], amount: ['43,750원', '4,450원', '6,300원', '-22,400원'], payMonth: ['2026-12', '2026-12', '2026-12', '2027-01'] },
    displayRules: ['금액은 천 단위 콤마 · 환수는 음수와 붉은색', '설계사 화면에는 요율 공식을 숨기고 결과만', '지급 월 기준으로 묶어서 합계 먼저'],
    submitLabel: '산출',
  },
  {
    match: ['정산', '마감', '결산'],
    fields: [
      sys('id', '정산 번호'),
      f('period', '정산 기간', 'date', true, 'YYYY-MM'),
      f('target', '정산 대상', 'enum', true, '지점 · 설계사 · 제휴사'),
      f('targetName', '대상 이름', 'string', true, ''),
      f('income', '수입 합계', 'money', true, '원'),
      f('expense', '지출 합계', 'money', true, '원'),
      f('net', '정산 금액', 'money', true, '수입 − 지출'),
      f('note', '비고', 'text', false, '조정 사유'),
      f('status', '상태', 'enum', true, '집계 · 검토 · 확정 · 마감'),
      updated,
    ],
    states: [
      { key: 'collecting', label: '집계', actions: [{ label: '검토 요청', role: 'r0' }], after: '검토' },
      { key: 'review', label: '검토', actions: [{ label: '확정', role: 'r1' }, { label: '반려', role: 'r1' }], after: '확정 또는 집계로 복귀', from: 'collecting' },
      { key: 'fixed', label: '확정', actions: [{ label: '마감', role: 'r1' }], after: '마감', from: 'review' },
      { key: 'closed', label: '마감', actions: [], after: '수정 불가', from: 'fixed' },
    ],
    titleField: 'targetName',
    examples: { period: ['2026-11', '2026-11', '2026-11', '2026-10'], target: ['지점', '설계사', '제휴사', '지점'], targetName: ['강남 지점', '김민수', '○○카드', '분당 지점'], income: ['84,200,000원', '3,120,000원', '12,000,000원', '61,500,000원'], expense: ['51,300,000원', '420,000원', '9,800,000원', '40,100,000원'], net: ['32,900,000원', '2,700,000원', '2,200,000원', '21,400,000원'], note: ['', '환수 1건 반영', '', ''] },
    displayRules: ['정산 금액은 합계 먼저, 상세는 펼쳐서', '마감된 정산은 수정 버튼 없음 · 잠금 표시', '검토 반려 사유는 상단에 고정'],
    submitLabel: '집계',
  },
  {
    match: ['보전', '계약 변경', '변경'],
    fields: [
      sys('id', '보전 번호'),
      f('contractNo', '계약 번호', 'string', true, '계약과 연결'),
      f('customer', '계약자', 'user', true, ''),
      f('kind', '변경 종류', 'enum', true, '수익자 변경 · 납입 방법 · 주소 · 감액 · 부활 · 해지'),
      f('requestedAt', '접수일', 'date', true, ''),
      f('detail', '변경 내용', 'text', true, '변경 전 → 변경 후'),
      f('documents', '구비 서류', 'text', false, '신분증 · 위임장 등'),
      f('status', '상태', 'enum', true, '접수 · 심사 · 완료 · 반려'),
      updated,
    ],
    states: [
      { key: 'received', label: '접수', actions: [{ label: '심사 시작', role: 'r1' }], after: '심사' },
      { key: 'review', label: '심사', actions: [{ label: '완료', role: 'r1' }, { label: '반려', role: 'r1' }], after: '완료 또는 반려', from: 'received' },
      { key: 'done', label: '완료', actions: [], after: '계약에 반영', from: 'review' },
      { key: 'rejected', label: '반려', actions: [{ label: '재접수', role: 'r0' }], after: '서류 보완 후', from: 'review' },
    ],
    titleField: 'kind',
    examples: { contractNo: ['C-2026-0412', 'C-2025-7710', 'C-2024-3321', 'C-2026-0105'], customer: ['김민수', '이서연', '박지훈', '최유진'], kind: ['수익자 변경', '납입 방법', '감액', '주소'], detail: ['배우자 → 자녀', '자동이체 → 카드', '월 12만 → 8만', '서울 → 성남'], documents: ['가족관계증명서', '카드 정보', '', ''] },
    displayRules: ['반려 사유와 보완 서류를 맨 위에', '서류 미비는 "서류 필요" 배지', '완료 건은 계약 상세로 바로 가는 링크'],
    submitLabel: '접수',
  },
  {
    match: ['상품', '보험 상품', '플랜'],
    fields: [
      sys('id', '상품 코드'),
      f('name', '상품명', 'string', true, '공식 명칭'),
      f('category', '종류', 'enum', true, '종신 · 정기 · 실손 · 암 · 연금 · 저축'),
      f('premiumFrom', '최저 보험료', 'money', true, '월 · 원'),
      f('ageRange', '가입 연령', 'string', true, '예: 20~65세'),
      f('term', '보험 기간', 'string', true, '예: 20년 · 종신'),
      f('saleFrom', '판매 시작', 'date', true, ''),
      f('saleTo', '판매 종료', 'date', false, '비면 판매 중'),
      f('status', '상태', 'enum', true, '준비 · 판매 중 · 판매 중지'),
      updated,
    ],
    states: [
      { key: 'preparing', label: '준비', actions: [{ label: '판매 시작', role: 'r1' }], after: '판매 중' },
      { key: 'onSale', label: '판매 중', actions: [{ label: '판매 중지', role: 'r1' }], after: '판매 중지', from: 'preparing' },
      { key: 'stopped', label: '판매 중지', actions: [], after: '기존 계약만 유지', from: 'onSale' },
    ],
    titleField: 'name',
    examples: { name: ['(무)든든 종신보험', '(무)실손의료비', '(무)암보장 플러스', '(무)연금저축'], category: ['종신', '실손', '암', '연금'], premiumFrom: ['월 85,000원', '월 12,000원', '월 32,000원', '월 100,000원'], ageRange: ['20~65세', '0~70세', '15~70세', '20~60세'], term: ['종신', '1년 갱신', '20년', '10년 납'] },
    displayRules: ['판매 중지 상품은 목록 끝으로 · 회색', '보험료는 "월 ○○원부터"로', '가입 연령 밖이면 추천에서 제외'],
    submitLabel: '등록',
  },
  {
    match: ['청약', '가입 신청', '신계약'],
    fields: [
      sys('id', '청약 번호'),
      f('customer', '계약자', 'user', true, ''),
      f('insured', '피보험자', 'user', true, '계약자와 같으면 자동'),
      f('product', '상품', 'string', true, '상품 검색'),
      f('premium', '월 보험료', 'money', true, '원'),
      f('payMethod', '납입 방법', 'enum', true, '자동이체 · 카드 · 가상계좌'),
      f('appliedAt', '청약일', 'date', true, ''),
      f('underwriting', '심사 메모', 'text', false, '고지 사항 · 추가 서류'),
      f('status', '상태', 'enum', true, '작성 · 접수 · 심사 · 승낙 · 거절'),
      updated,
    ],
    states: [
      { key: 'drafting', label: '작성', actions: [{ label: '접수', role: 'r0' }], after: '접수' },
      { key: 'received', label: '접수', actions: [{ label: '심사 시작', role: 'r1' }], after: '심사', from: 'drafting' },
      { key: 'review', label: '심사', actions: [{ label: '승낙', role: 'r1' }, { label: '거절', role: 'r1' }], after: '승낙 또는 거절', from: 'received' },
      { key: 'accepted', label: '승낙', actions: [], after: '계약으로 전환', from: 'review' },
      { key: 'declined', label: '거절', actions: [], after: '사유 안내', from: 'review' },
    ],
    titleField: 'product',
    examples: { customer: ['김민수', '이서연', '박지훈', '최유진'], insured: ['김민수', '이서연', '박지훈 (자녀)', '최유진'], product: ['(무)든든 종신보험', '(무)실손의료비', '(무)암보장 플러스', '(무)연금저축'], premium: ['85,000원', '12,400원', '32,000원', '150,000원'], payMethod: ['자동이체', '카드', '자동이체', '가상계좌'], underwriting: ['고혈압 고지 · 추가 서류', '', '', ''] },
    displayRules: ['심사 중인 청약은 예상 소요일 표시', '거절은 사유를 계약자 화면에서 순화해서', '월 보험료는 천 단위 콤마'],
    submitLabel: '접수',
  },
  {
    match: ['계약', '보유 계약'],
    fields: [
      sys('id', '계약 번호'),
      f('customer', '계약자', 'user', true, ''),
      f('product', '상품', 'string', true, ''),
      f('premium', '월 보험료', 'money', true, '원'),
      f('startAt', '계약일', 'date', true, ''),
      f('expiry', '만기일', 'date', false, '종신이면 비움'),
      f('payStatus', '납입 상태', 'enum', true, '정상 · 연체 · 완납'),
      f('status', '상태', 'enum', true, '유지 · 실효 · 해지'),
      updated,
    ],
    states: [
      { key: 'active', label: '유지', actions: [{ label: '해지 요청', role: 'r0' }], after: '해지 심사' },
      { key: 'lapsed', label: '실효', actions: [{ label: '부활 신청', role: 'r0' }], after: '부활 심사', from: 'active' },
      { key: 'terminated', label: '해지', actions: [], after: '환급금 지급', from: 'active' },
    ],
    titleField: 'product',
    examples: { customer: ['김민수', '이서연', '박지훈', '최유진'], product: ['(무)든든 종신보험', '(무)실손의료비', '(무)암보장 플러스', '(무)연금저축'], premium: ['85,000원', '12,400원', '32,000원', '150,000원'], payStatus: ['정상', '연체', '정상', '완납'] },
    displayRules: ['만기 60일 이내는 "만기 임박" 배지', '연체는 횟수와 함께 붉은색', '해지된 계약은 흐리게'],
    submitLabel: '등록',
  },
  {
    match: ['고객', '계약자', '가망 고객'],
    fields: [
      sys('id', '고객 번호'),
      f('name', '이름', 'string', true, '실명'),
      f('phone', '연락처', 'string', true, '마스킹 010-****-1234'),
      f('birth', '생년월일', 'date', true, ''),
      f('grade', '등급', 'enum', false, 'VIP · 우수 · 일반 · 가망'),
      f('contractCount', '보유 계약', 'number', false, '건'),
      f('lastContact', '최근 접촉', 'date', false, ''),
      f('memo', '메모', 'text', false, '관심사 · 주의 사항'),
      f('status', '상태', 'enum', true, '정상 · 휴면 · 이탈'),
      updated,
    ],
    states: [
      { key: 'active', label: '정상', actions: [{ label: '상담 등록', role: 'r0' }], after: '' },
      { key: 'dormant', label: '휴면', actions: [{ label: '재접촉', role: 'r0' }], after: '정상으로', from: 'active' },
      { key: 'churned', label: '이탈', actions: [], after: '마케팅 제외', from: 'dormant' },
    ],
    titleField: 'name',
    examples: { name: ['김민수', '이서연', '박지훈', '최유진'], phone: ['010-****-1234', '010-****-5678', '010-****-9012', '010-****-3456'], grade: ['VIP', '일반', '우수', '가망'], contractCount: ['3건', '1건', '2건', '0건'], memo: ['자녀 교육비 관심', '', '갱신 안내 필요', '12월 상담 예정'] },
    displayRules: ['연락처 · 생년월일은 마스킹', '휴면 고객은 최근 접촉일과 함께', '등급은 배지로'],
    submitLabel: '등록',
  },
  {
    match: ['민원', '불만', 'VOC'],
    fields: [
      sys('id', '민원 번호'),
      f('customer', '고객', 'user', true, ''),
      f('channel', '접수 채널', 'enum', true, '전화 · 홈페이지 · 금감원 · 방문'),
      f('category', '유형', 'enum', true, '불완전판매 · 지급 지연 · 응대 · 시스템 · 기타'),
      f('receivedAt', '접수일', 'date', true, ''),
      f('dueAt', '처리 기한', 'date', true, '접수일 + 14일'),
      f('content', '민원 내용', 'text', true, ''),
      f('answer', '답변', 'text', false, ''),
      f('status', '상태', 'enum', true, '접수 · 조사 · 답변 · 종결'),
      updated,
    ],
    states: [
      { key: 'received', label: '접수', actions: [{ label: '조사 시작', role: 'r1' }], after: '조사' },
      { key: 'investigating', label: '조사', actions: [{ label: '답변', role: 'r1' }], after: '답변', from: 'received' },
      { key: 'answered', label: '답변', actions: [{ label: '종결', role: 'r1' }, { label: '재조사', role: 'r1' }], after: '종결', from: 'investigating' },
      { key: 'closed', label: '종결', actions: [], after: '수정 불가', from: 'answered' },
    ],
    titleField: 'category',
    examples: { customer: ['김민수', '이서연', '박지훈', '최유진'], channel: ['전화', '홈페이지', '금감원', '방문'], category: ['지급 지연', '응대', '불완전판매', '시스템'], content: ['청구 후 3주째 미지급', '상담원 불친절', '특약 설명 미흡', '앱 로그인 오류'], answer: ['', '사과 및 재교육', '', ''] },
    displayRules: ['기한 3일 이내는 "기한 임박" 배지 · 지난 건은 붉은색', '금감원 민원은 맨 위 고정', '답변은 고객 화면에서 순화된 문장으로'],
    submitLabel: '접수',
  },
  {
    match: ['청구', '보험금', '지급', '보상', '사고'],
    fields: [
      sys('id', '청구 번호'),
      f('customer', '청구인', 'user', true, ''),
      f('contractNo', '계약 번호', 'string', true, ''),
      f('kind', '사고 유형', 'enum', true, '질병 · 상해 · 입원 · 수술 · 사망'),
      f('accidentAt', '사고일', 'date', true, ''),
      f('claimAmount', '청구 금액', 'money', true, '원'),
      f('paidAmount', '지급 금액', 'money', false, '심사 후'),
      f('documents', '서류', 'text', false, '진단서 · 영수증'),
      f('status', '상태', 'enum', true, '접수 · 심사 · 지급 · 부지급'),
      updated,
    ],
    states: [
      { key: 'received', label: '접수', actions: [{ label: '심사 시작', role: 'r1' }], after: '심사' },
      { key: 'review', label: '심사', actions: [{ label: '지급', role: 'r1' }, { label: '부지급', role: 'r1' }], after: '지급 또는 부지급', from: 'received' },
      { key: 'paid', label: '지급', actions: [], after: '입금 완료', from: 'review' },
      { key: 'declined', label: '부지급', actions: [{ label: '이의 신청', role: 'r0' }], after: '재심사', from: 'review' },
    ],
    titleField: 'kind',
    examples: { customer: ['김민수', '이서연', '박지훈', '최유진'], contractNo: ['C-2026-0412', 'C-2025-7710', 'C-2024-3321', 'C-2026-0105'], kind: ['입원', '수술', '상해', '질병'], claimAmount: ['1,250,000원', '3,400,000원', '480,000원', '920,000원'], paidAmount: ['', '3,400,000원', '', ''], documents: ['진단서 · 입퇴원 확인서', '수술 확인서', '', '진단서'] },
    displayRules: ['지급 금액이 청구 금액보다 적으면 차액 사유 표시', '서류 미비는 "서류 필요" 배지', '부지급 사유는 고객 화면에서 순화'],
    submitLabel: '접수',
  },
];

/** 영역 이름에 맞는 지식. 긴 이름(예: "수수료 정산")은 먼저 매칭되는 쪽 */
export function knowledgeFor(domain: string): DomainKnowledge | undefined {
  const d = domain.trim();
  return DOMAIN_KNOWLEDGE.find((k) => k.match.some((m) => d === m)) ?? DOMAIN_KNOWLEDGE.find((k) => k.match.some((m) => d.includes(m)));
}

/** 범용 지식: 표에 없는 영역 */
export function genericKnowledge(domain: string, userLabel: string): DomainKnowledge {
  return {
    match: [domain],
    fields: [
      f('id', `${domain} 번호`, 'string', true, '시스템 자동 채번'),
      f('title', '제목', 'string', true, '60자 이내 · 내부 용어 금지'),
      f('owner', '담당자', 'user', true, `${userLabel} 화면에는 이름만, 소속은 숨김`),
      f('dueDate', '마감일', 'date', false, 'YYYY-MM-DD'),
      f('detail', '내용', 'text', false, ''),
      f('status', '상태', 'enum', true, '대기 · 진행 중 · 완료 · 보류'),
      updated,
    ],
    states: [
      { key: 'waiting', label: '대기', actions: [{ label: '처리 시작', role: 'r0' }], after: '진행 중으로 전이' },
      { key: 'inProgress', label: '진행 중', actions: [{ label: '완료', role: 'r0' }, { label: '보류', role: 'r1' }], after: '완료 또는 보류', from: 'waiting' },
      { key: 'done', label: '완료', actions: [], after: '이력에만 남고 수정 불가', from: 'inProgress' },
      { key: 'hold', label: '보류', actions: [{ label: '재개', role: 'r0' }], after: '진행 중으로 복귀', from: 'inProgress' },
    ],
    titleField: 'title',
    examples: { title: [`${domain} 예시 1`, `${domain} 예시 2`, `${domain} 예시 3`, `${domain} 예시 4`] },
    displayRules: [`마감 2일 이내 ${domain}은 "마감 임박" 배지로 강조`, `${userLabel}에게는 내부 담당자 소속 · 코드값을 그대로 노출하지 않는다`, '숫자는 단위와 함께'],
    submitLabel: '등록',
  };
}
