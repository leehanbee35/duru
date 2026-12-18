import { DOMAIN_KNOWLEDGE } from './domainKnowledge';
import { entities as seedEntities } from '../data/project';

/**
 * 항목 ID 는 사람이 치지 않는다. 라벨("금액")을 보고 에이전트가 ID("amount")를 고른다.
 * 같은 뜻이면 어디서나 같은 ID 가 되도록 영역 지식 · 시드 엔티티의 라벨 → ID 사전을 쓴다.
 */
const DICT: Record<string, string> = {
  이름: 'name', 제목: 'title', 금액: 'amount', 상태: 'status', 담당자: 'owner', 요청자: 'requester', 작성자: 'author',
  마감일: 'dueDate', 시각: 'at', 일시: 'at', '작성 시각': 'at', 날짜: 'date', 시작일: 'startDate', 종료일: 'endDate',
  소속: 'orgId', 부서: 'orgId', 조직명: 'name', 연락처: 'contact', 메모: 'memo', 내용: 'body', 사유: 'reason', 비고: 'note',
  종류: 'kind', 구분: 'kind', 유형: 'type', 순서: 'order', 코드: 'code', 라벨: 'label', 수량: 'qty', 단가: 'unitPrice',
  대리인: 'delegate', 첨부: 'attachments', 파일명: 'fileName', 크기: 'size', 등록일: 'createdAt', 수정일: 'updatedAt',
};
for (const k of DOMAIN_KNOWLEDGE) for (const f of k.fields) DICT[f.label] ??= f.id;
for (const e of seedEntities) for (const f of e.fields) DICT[f.label] ??= f.id;

/** 라벨에 맞는 ID. 사전에 없으면 null (호출한 쪽이 f1 · f2 같은 임시 ID 를 준다) */
export function idForLabel(label: string): string | null {
  const l = label.trim();
  if (!l) return null;
  if (DICT[l]) return DICT[l];
  const bare = l.replace(/\s+/g, '');
  const hit = Object.keys(DICT).find((k) => k.replace(/\s+/g, '') === bare);
  if (hit) return DICT[hit];
  /* "결재 금액" 처럼 꾸밈말이 붙은 라벨은 마지막 낱말로 */
  const last = l.split(/\s+/).pop() ?? '';
  return DICT[last] ?? null;
}

/** 아직 라벨에서 ID 를 못 정한 임시 ID 인지 */
export const isTempId = (id: string) => /^(field|f)\d+$/.test(id) || id.trim() === '';
