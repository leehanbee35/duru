/**
 * 베이스가 바뀌었을 때 에이전트가 하위 자산 초안을 쓴다.
 *
 * 지금은 서버가 없어서 템플릿으로 흉내 낸다(시뮬레이션). 서버가 생기면 이 파일의 draftDomain 속만
 * Claude API 호출로 바꾸면 된다. 입력(베이스 + 영역)과 출력(엔티티 · 시나리오 · 화면 JSON)은 그대로다.
 * 결과물은 전부 review.origin = 'agent'(노란 점)로 들어오고, 사람이 "확정"을 눌러야 초록이 된다.
 */
import type { Entity, EvalCase, Identity, PermissionRow, Policy, Scenario, Screen, Skill } from '../data/project';
import { IDENTITY_FIELDS } from '../data/project';
import { codeOf } from '../data/cascade';
import { genericKnowledge, knowledgeFor } from './domainKnowledge';
import { draftSkillForScenario } from './draftSkill';

export interface DomainDraft { entity: Entity; scenarios: Scenario[]; screens: Screen[]; policies: Policy[]; skills: Skill[]; evals: EvalCase[] }

export function draftDomain(domain: string, identity: Identity, version: string): DomainDraft {
  const code = codeOf(domain);
  const roles = identity.roles.length ? identity.roles : ['담당자'];
  const r0 = roles[0];
  const r1 = roles[1] ?? roles[0];
  const today = new Date().toISOString().slice(0, 10);
  const entityId = `ENT-${code}`;
  const ctx = (identity.contexts ?? []).filter((c) => c.content.includes(domain) || c.title.includes(domain));
  const basis = `에이전트 초안 · 베이스 기준: 산업 ${identity.industry}, 사용자 ${identity.user}, 역할 ${roles.join(' · ')}, 톤 "${identity.tone}"${ctx.length ? ` · 컨텍스트: ${ctx.map((c) => c.title).join(', ')}` : ''}`;
  const agent = { origin: 'agent' as const };

  /* 영역 지식: 일정이면 일시 · 장소 · 참석자, 수수료면 금액 · 요율처럼 그 업무에 맞는 항목 · 상태. 표에 없는 영역은 범용 */
  const know = knowledgeFor(domain) ?? genericKnowledge(domain, identity.user);
  const roleOf = (r: 'r0' | 'r1') => (r === 'r0' ? r0 : r1);
  const entity: Entity = {
    id: entityId,
    name: domain,
    status: '초안',
    fields: know.fields.map((f) => ({ ...f })),
    states: know.states.map((st) => ({ key: st.key, label: st.label, actions: st.actions.map((a) => ({ label: a.label, role: roleOf(a.role) })), after: st.after, from: st.from })),
    displayRules: [], // 아래에서 항목 · 상태로부터 뽑는다
    history: [{ version, note: basis, date: today }],
    review: agent,
  };
  entity.displayRules = deriveDisplayRules(entity, { locale: identity.locale });

  const scenarios: Scenario[] = [
    { id: `SCN-${code}-001`, title: `${domain} 현황 조회`, domain, roles: [r0, r1].filter((r, i, a) => a.indexOf(r) === i), utterances: [`이번 달 ${domain} 현황 정리해줘`, `처리 안 된 ${domain} 건만 보여줘`, `오늘 마감인 ${domain} 있어?`, `내 담당 ${domain} 어디까지 갔어?`], status: '초안', entityId, evalCount: 0, review: agent },
    { id: `SCN-${code}-002`, title: `${domain} 등록 · 수정`, domain, roles: [r0], utterances: [`${domain} 하나 새로 올려줘`, `어제 올린 ${domain} 마감일 바꿔줘`, `이 ${domain} 담당자 바꿔줘`], status: '초안', entityId, evalCount: 0, review: agent },
    { id: `SCN-${code}-003`, title: `${domain} 이력 확인`, domain, roles: [r0, r1].filter((r, i, a) => a.indexOf(r) === i), utterances: [`이 ${domain} 처리 이력 보여줘`, `지난달 완료된 ${domain} 몇 건이야?`], status: '초안', entityId, evalCount: 0, review: agent },
  ];

  const screens: Screen[] = [
    {
      id: `SCR-${code}-001`, title: `${domain} 목록`, menu: domain, entities: [domain], status: 'wip',
      purpose: `${identity.user}이(가) 자기 ${domain}을 한눈에 보고 처리할 것을 고른다`, entry: `GNB ${domain} · 발화 "${domain} 현황"`, defaults: '마감 임박 순 · 내 담당만',
      sections: [
        { name: '요약 숫자', component: 'MetricCard ×3', desc: '대기 · 진행 중 · 오늘 마감' },
        { name: '필터', component: 'FilterBar', desc: '기간 · 상태 · 담당자' },
        { name: '목록', component: 'Card 반복', desc: '마감 임박은 배지 강조 · 0건이면 EmptyState' },
      ],
      events: [{ element: 'Card', event: '선택', result: `${domain} 상세로 이동` }, { element: 'FilterBar', event: '변경', result: '목록 재조회' }],
      states: [{ label: '정상', status: '정의됨' }, { label: '0건', status: '공통 패턴' }, { label: '오류', status: '공통 패턴' }],
      outputs: { wireframe: '생성됨', design: '대기', publishing: '대기' }, roles: [r0, r1].filter((r, i, a) => a.indexOf(r) === i), policies: [], review: agent,
    },
    {
      id: `SCR-${code}-002`, title: `${domain} 상세`, menu: domain, entities: [domain], status: 'wip',
      purpose: `${domain} 하나의 내용과 이력을 보고 다음 행동을 한다`, entry: `${domain} 목록 선택`, defaults: '—',
      sections: [
        { name: '요약', component: 'Card', desc: '제목 · 상태 · 담당자 · 마감일' },
        { name: '행동', component: 'ConfirmPanel', desc: '상태별 행동 버튼 · 되돌릴 수 없는 행동은 확인 먼저' },
        { name: '이력', component: 'List', desc: '상태 변경 이력 최근순' },
      ],
      events: [{ element: 'ConfirmPanel', event: '확인', result: '상태 전이 · Notice 표시' }],
      states: [{ label: '정상', status: '정의됨' }, { label: '처리 중', status: '공통 패턴' }],
      outputs: { wireframe: '생성됨', design: '대기', publishing: '대기' }, roles: [r0], policies: [], review: agent,
    },
    {
      id: `SCR-${code}-003`, title: `${domain} 등록 · 수정`, menu: domain, entities: [domain], status: 'wip',
      purpose: `${r0}이(가) ${domain} 하나를 새로 올리거나 고친다`, entry: `${domain} 목록 "+ ${know.submitLabel}" · 발화 "${domain} 올려줘"`, defaults: '필수 항목만 먼저, 선택 항목은 접힘',
      sections: [
        { name: '입력 폼', component: 'FormPanel', desc: `${know.fields.filter((f) => f.required && !/^(id|updatedAt|status)$/.test(f.id)).map((f) => f.label).join(' · ')} 필수` },
        { name: '안내', component: 'Notice', desc: '정책 안내 · 입력 오류는 항목 아래에' },
      ],
      events: [{ element: 'FormPanel', event: '제출', result: `${domain} 저장 · 상세로 이동` }, { element: 'FormPanel', event: '취소', result: '목록으로' }],
      states: [{ label: '신규', status: '정의됨' }, { label: '수정', status: '정의됨' }, { label: '입력 오류', status: '공통 패턴' }],
      outputs: { wireframe: '생성됨', design: '대기', publishing: '대기' }, roles: [r0], policies: [], review: agent,
    },
  ];

  const slug = code.toLowerCase();
  const policies: Policy[] = [{
    id: `POL-${code}-001`, title: `${domain} 완료 전 확인`, version: 'v0.1', owner: r1,
    condition: { subject: `${domain}의`, field: '상태', op: '전이', value: '완료' },
    action: `완료로 바꾸기 전에 ${r0}에게 한 번 더 확인을 받는다. 완료는 되돌릴 수 없다`,
    exception: `${r1}이(가) 직접 처리한 ${domain}`,
    apply: { agentNotice: true, systemEnforce: true },
    decisionTable: [
      { amount: '진행 중 → 완료', budget: `${r0} 확인`, result: '완료 처리' },
      { amount: '진행 중 → 완료', budget: '확인 없음', result: '확인 요청 먼저', strong: true },
      { amount: '대기 → 보류', budget: '무관', result: '사유 입력 후 보류' },
    ],
    source: ctx.length ? `[${ctx.map((c) => c.title).join(', ')}] 에서 추출` : '베이스 표에서 추론 · 자료 없음',
    skills: [`${slug}-status-summary`], screenEffect: `${domain} 상세의 ConfirmPanel 에 "확인 먼저" 안내`,
    history: [{ version, note: basis, date: today }], review: agent,
  }];
  const skills: Skill[] = [{
    id: `${slug}-status-summary`, scenarioId: `SCN-${code}-001`,
    when: `사용자가 ${domain} 대기 · 진행 현황을 묻거나 정리를 요청할 때`,
    inputs: ['기간 · 없으면 이번 주', '범위 · 없으면 내 담당'],
    steps: [
      { text: '권한 확인', tagLabel: `권한 · ${domain} 조회` },
      { text: `${domain} 목록 조회`, tagLabel: '도구 · ', tagValue: `${slug}.list` },
      { text: '마감 임박 순 정렬, 2일 이내 강조', tagLabel: `엔티티 · ${domain} 표시 규칙` },
      { text: '화면 조립, 5건 넘으면 요약 숫자 먼저', tagLabel: '컴포넌트 · MetricCard, FilterBar, Card' },
    ],
    policies: [`POL-${code}-001`], checkpoints: ['완료 처리 전 한 번 더 확인 (되돌릴 수 없음)'], donts: [`다른 담당자의 ${domain}을 요약에 섞지 않는다`],
    evalCount: 2, lastRun: '실행 전', review: agent,
  }];
  const evals: EvalCase[] = [
    { id: `EV-${code}-01`, scenarioId: `SCN-${code}-001`, utterance: `이번 주 ${domain} 현황 정리해줘`, condition: `${r0} · 대기 4건`, expect: 'MetricCard 3개 + Card 4개, 마감 임박 상단', result: '실행 전' },
    { id: `EV-${code}-02`, scenarioId: `SCN-${code}-001`, utterance: `처리 안 된 ${domain} 있어?`, condition: `${r0} · 대기 0건`, expect: 'EmptyState 하나, 요약 숫자 없음', result: '실행 전' },
  ];
  scenarios[0].skillId = skills[0].id;
  // 나머지 시나리오도 스킬 · 평가 없이 남기지 않는다
  for (const s of scenarios.slice(1)) {
    const d = draftSkillForScenario(s, { entity, policyIds: [policies[0].id], existingIds: skills.map((k) => k.id) });
    skills.push(d.skill); evals.push(...d.evals); s.skillId = d.skill.id; s.evalCount = d.evals.length;
  }
  return { entity, scenarios, screens, policies, skills, evals };
}

/** 베이스에 없는 역할 행(권한이 비어 있음)에 영역 기준 기본 권한을 채운다. 사람이 쓴 행은 건드리지 않는다. */
export function fillPermissions(rows: PermissionRow[], domains: string[]): PermissionRow[] {
  const d = domains.join(' · ');
  return rows.map((p) => (p.view || p.act || p.approve ? p : { ...p, view: `내 담당 ${d}`, act: `${d} 등록 · 수정`, approve: '—' }));
}

export interface IdentityDraft { next: Identity; fields: (keyof Identity)[]; basis: string }

/**
 * AI 컨텍스트(첨부 자료의 본문 · 파일명)를 읽고 베이스 표를 쓴다. 미확정 항목만 쓰고, 확정된 항목은 제안으로 남긴다(덮어쓰지 않음).
 * 지금은 키워드 규칙(시뮬레이션). 서버가 생기면 이 함수 속만 Claude 호출로 바꾼다. 입력은 베이스 + 자료, 출력은 표 값 + 근거.
 */
export function draftIdentity(identity: Identity): IdentityDraft {
  const docs = identity.contexts ?? [];
  const text = docs.map((c) => `${c.title}\n${c.content}`).join('\n');
  const pick = (pairs: [RegExp, string][]) => pairs.find(([re]) => re.test(text))?.[1];

  /* 자료에서 읽어낸 후보. 어디에 넣을지는 아래에서 확정 여부를 보고 정한다. */
  const cand: Partial<Record<keyof Identity, string | string[]>> = {};
  const reason: Partial<Record<keyof Identity, string>> = {};
  const industry = pick([[/보험/, '금융 · 보험'], [/은행|증권|카드|대출/, '금융'], [/병원|의료|진료/, '의료'], [/학교|교육|수강/, '교육'], [/공공|민원|행정/, '공공'], [/제조|생산|공정/, '제조'], [/물류|배송|재고/, '유통 · 물류']]);
  if (industry) { cand.industry = industry; reason.industry = `자료에 "${industry}" 계열 용어`; }
  const serviceType = pick([[/영업\s*지원|영업/, '영업지원시스템'], [/고객\s*센터|상담/, '고객센터 시스템'], [/결재|승인/, '결재 시스템'], [/관리/, '업무 관리 시스템']]);
  if (serviceType) { cand.serviceType = serviceType; reason.serviceType = `"${serviceType}"`; }
  const user = pick([[/설계사|FC|모집인/, '설계사'], [/고객/, '고객'], [/직원|임직원/, '직원'], [/관리자/, '관리자']]);
  if (user) { cand.user = user; reason.user = `"${user}"`; }
  const ROLE_WORDS = ['승인권자', '요청자', '재무팀', '설계사', '지점장', '심사자', '관리자', '상담사', '운영팀', '검토자', '팀장'];
  const roles = ROLE_WORDS.filter((r) => text.includes(r));
  if (roles.length) { cand.roles = roles; reason.roles = `자료에 등장: ${roles.join(' · ')}`; }
  const DOMAIN_WORDS = ['결재', '고객', '계약', '청약', '상품', '정산', '수수료', '보전', '상담', '민원', '일정', '예산', '문의'];
  const domains = DOMAIN_WORDS.filter((w) => new RegExp(`${w}(?!자|권자)`).test(text));
  if (domains.length) { cand.domains = domains; reason.domains = `자료에 등장: ${domains.join(' · ')}`; }
  const channel = pick([[/태블릿/, '태블릿 우선, 웹 대응'], [/모바일|앱/, '모바일 우선, 웹 대응'], [/웹|PC|데스크톱/, '웹 · 데스크톱 우선, 모바일 대응']]);
  if (channel) { cand.channel = channel; reason.channel = `"${channel}"`; }
  const donts = text.split(/\n/).map((l) => l.trim()).filter((l) => /하지 않는다|금지|노출하지|안 된다/.test(l)).map((l) => l.replace(/^REQ-\d+\s*/, '').slice(0, 40));
  if (donts.length) { cand.donts = donts; reason.donts = `금지 문장 ${donts.length}건`; }

  /* 확정된 항목은 덮어쓰지 않는다: 다른 값이면 제안(agentProposals)으로만 남긴다. 미확정 항목은 초안으로 쓴다(목록은 기존 값과 합침). */
  const fields: (keyof Identity)[] = [];
  const why: string[] = [];
  const kept: string[] = [];
  const next: Identity = { ...identity };
  const proposals: NonNullable<Identity['agentProposals']> = {};
  const at = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const label = (k: keyof Identity) => IDENTITY_FIELDS.find((f) => f.key === k)?.label ?? String(k);
  for (const k of Object.keys(cand) as (keyof Identity)[]) {
    const c = cand[k]!;
    const confirmed = !!identity.fieldReview?.[k]?.confirmedAt;
    const cur = identity[k] as string | string[];
    if (Array.isArray(c)) {
      const have = Array.isArray(cur) ? cur : [];
      const added = c.filter((x) => !have.includes(x));
      if (confirmed) { if (added.length) { proposals[k] = { value: added, at, reason: reason[k] ?? '' }; kept.push(label(k)); } continue; }
      if (!added.length && have.length) continue;
      (next as Record<string, unknown>)[k] = Array.from(new Set([...have, ...added]));
    } else {
      if (confirmed) { if (c !== cur) { proposals[k] = { value: c, at, reason: reason[k] ?? '' }; kept.push(label(k)); } continue; }
      if (c === cur) continue;
      (next as Record<string, unknown>)[k] = c;
    }
    fields.push(k); why.push(`${label(k)} ← ${reason[k]}`);
  }

  const basis = docs.length
    ? `AI 컨텍스트 ${docs.length}건(${docs.map((c) => c.title).join(', ')})에서 추출${why.length ? ` · ${why.join(' / ')}` : ''}${kept.length ? ` · 확정된 ${kept.join(' · ')}은(는) 덮어쓰지 않고 제안으로 남김` : ''}`
    : '자료가 없어 베이스를 바꾸지 않음';
  next.contexts = docs.map((c) => ({ ...c, analyzedAt: at }));
  next.agentDraft = fields.length ? { at, fields, basis } : undefined;
  next.agentProposals = Object.keys(proposals).length ? proposals : undefined;
  return { next, fields, basis };
}

export interface DomainSuggestion { name: string; reason: string }

/**
 * 베이스의 산업 · 서비스 성격 · 사용자 · 내부 역할을 읽고 핵심 업무 영역 후보를 고른다.
 * 지금은 키워드 규칙(시뮬레이션). 서버가 생기면 이 함수 속만 Claude 호출로 바꾼다. 이미 있는 영역은 뺀다.
 */
export function suggestDomains(identity: Identity): DomainSuggestion[] {
  const text = `${identity.industry} ${identity.serviceType} ${identity.user}`;
  const roles = identity.roles.join(' ');
  const out: DomainSuggestion[] = [];
  const add = (name: string, reason: string) => { if (!identity.domains.includes(name) && !out.some((o) => o.name === name)) out.push({ name, reason }); };

  if (/보험/.test(text)) { add('청약', `산업 "${identity.industry}": 계약 체결 전 단계`); add('상품', `산업 "${identity.industry}": 판매 대상을 고르는 업무`); add('보전', '보험 계약 유지 · 변경 업무'); }
  if (/금융|보험|증권|은행/.test(text)) { add('정산', '금융 거래의 마감 · 대사'); add('수수료', '영업 실적에 따른 지급'); }
  if (/영업/.test(text)) { add('고객', `서비스 성격 "${identity.serviceType}": 영업의 대상`); add('상담', '영업 접점의 기록'); add('일정', '방문 · 통화 계획'); }
  if (/승인권자|요청자/.test(roles)) add('결재', `내부 역할 ${identity.roles.filter((r) => /승인권자|요청자/.test(r)).join(' · ')}: 요청 → 승인 흐름`);
  if (/재무/.test(roles)) { add('정산', '내부 역할 재무팀: 마감 · 대사'); add('예산', '내부 역할 재무팀: 한도 관리'); }
  if (/고객/.test(identity.user)) { add('민원', `사용자 "${identity.user}": 불만 · 요청 접수`); add('문의', `사용자 "${identity.user}": 질문 응대`); }
  if (/계약|청약/.test(text) || identity.domains.includes('계약')) add('계약', '거래의 법적 단위');
  if (out.length === 0) { add('고객', '대부분의 업무 시스템의 공통 대상'); add('알림', '상태 변화를 사용자에게 전하는 업무'); }
  return out.slice(0, 6);
}
