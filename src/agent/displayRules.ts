import type { Entity, EntityField, EntityState } from '../data/project';
import { knowledgeFor } from './domainKnowledge';

/**
 * 표시 규칙은 사람이 쓰지 않는다. 기획자가 적은 항목(타입 · 필수 · 규칙)과 상태(행동 · 전이 후)에서
 * 에이전트가 "이 엔티티를 화면에 어떻게 보여 줄지"를 뽑아 쓴다. 사람은 고치거나 확정만 한다.
 */
export function deriveDisplayRules(entity: Pick<Entity, 'name' | 'fields' | 'states'>, opts: { locale?: string; /** 손으로 쓴 관례(공통 엔티티의 시드 등) */ extra?: string[] } = {}): string[] {
  const out: string[] = [];
  const push = (r: string) => { if (r && !out.includes(r)) out.push(r); };
  const fields = entity.fields.filter((f) => f.id.trim() && f.label.trim());
  const states = entity.states.filter((s) => s.label.trim());

  /* 1. 카드 제목 · 요약 줄: 첫 필수 텍스트 항목이 제목, 그다음 필수 항목들이 요약 */
  const title = fields.find((f) => f.required && f.type === '텍스트') ?? fields.find((f) => f.type === '텍스트');
  if (title) {
    const rest = fields.filter((f) => f !== title && f.required && !hidden(f)).slice(0, 3).map((f) => f.label);
    push(rest.length ? `카드 제목: ${title.label} · 요약 줄: ${rest.join(' · ')}` : `카드 제목: ${title.label}`);
  }

  /* 2. 항목 타입별 보기 방식 */
  const hiddenFields = fields.filter(hidden);
  if (hiddenFields.length) push(`${hiddenFields.map((f) => f.label).join(' · ')}${josa(hiddenFields[hiddenFields.length - 1].label, '은', '는')} 화면 비노출`);
  const money = fields.filter((f) => f.type === '원' && !hidden(f));
  if (money.length) push(`${money.map((f) => f.label).join(' · ')}${josa(money[money.length - 1].label, '은', '는')} 천 단위 구분 + "원" · 0은 "0원"`);
  const dates = fields.filter((f) => (f.type === '날짜' || f.type === '일시') && !hidden(f));
  for (const f of dates) {
    const fmt = /YYYY|HH:mm|MM-DD/.test(f.rule) ? f.rule : f.type === '일시' ? '오늘이면 "HH:mm", 그 외 "MM-DD HH:mm"' : opts.locale ? `${opts.locale} 날짜 형식` : 'YYYY-MM-DD';
    push(`${f.label}${josa(f.label, '은', '는')} ${fmt}${f.required ? '' : ' · 미입력 시 "—"'}`);
  }
  const people = fields.filter((f) => f.type === '사람' && !hidden(f));
  if (people.length) push(`${people.map((f) => f.label).join(' · ')}${josa(people[people.length - 1].label, '은', '는')} "이름 · 소속" 형식 (담당자 참조) · 부재 시 대리인 병기`);
  const picks = fields.filter((f) => f.type === '선택' && !hidden(f));
  if (picks.length) push(`${picks.map((f) => f.label).join(' · ')}${josa(picks[picks.length - 1].label, '은', '는')} 목록에서 선택 · 코드 비노출, 이름만 표시`);
  for (const f of fields) {
    /* 항목 규칙에 적힌 조건부 표시("없으면 …", "넘으면 말줄임", "마스킹")는 그대로 규칙이 된다 */
    if (!hidden(f) && /없으면|말줄임|마스킹|배지|강조|붉은|회색/.test(f.rule)) push(`${f.label}: ${f.rule}`);
  }

  /* 3. 필수 항목 */
  const req = fields.filter((f) => f.required && !hidden(f) && !auto(f));
  const autos = fields.filter((f) => auto(f) && !hidden(f));
  if (autos.length) push(`${autos.map((f) => f.label).join(' · ')}${josa(autos[autos.length - 1].label, '은', '는')} 시스템이 채움 · 입력 폼에 없음 · 조회 화면엔 표시`);
  if (req.length) push(`입력 폼 필수 항목: ${req.map((f) => f.label).join(' · ')} (* 표시 · 미입력 시 저장 불가)`);

  /* 4. 상태: 순서 · 배지 · 상태별 행동 · 전이 후 */
  if (states.length > 1) push(`상태 순서: ${states.map((s) => s.label).join(' → ')} · 상태 배지는 색상과 텍스트 병행`);
  for (const s of states) {
    for (const a of s.actions) push(`${s.label} 상태: ${a.role}에게만 "${a.label}" 액션 노출`);
    if (s.after.trim()) push(`${s.label} 전이 후: ${s.after.trim()}`);
  }
  const terminal = states.filter((s) => s.actions.length === 0 && s.from);
  if (terminal.length) push(`${terminal.map((s) => s.label).join(' · ')} 상태는 읽기 전용 · 목록 하단 정렬`);

  /* 5. 영역 지식(있으면): 그 업무에서 통하는 관례 */
  for (const r of knowledgeFor(entity.name)?.displayRules ?? []) push(r);
  for (const r of opts.extra ?? []) push(r);

  return out.slice(0, 14);
}

function hidden(f: EntityField) { return /비노출|숨김|노출하지/.test(f.rule); }
/** 시스템이 채우는 속성: 입력 폼에 없다 */
function auto(f: EntityField) { return f.type === '코드' || /자동|입력 없음/.test(f.rule); }

/** 받침 유무로 은/는 · 이/가 고르기 */
function josa(word: string, withBatchim: string, without: string) {
  const c = word.trim().charCodeAt(word.trim().length - 1);
  if (c < 0xac00 || c > 0xd7a3) return without;
  return (c - 0xac00) % 28 === 0 ? without : withBatchim;
}

export type { EntityState };
