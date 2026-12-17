/**
 * 에이전트가 화면을 쓴다: 화면 정의(영역 · 이벤트) + 엔티티 + 스킬 + 정책을 읽고 A2UI v1.0 메시지(JSON)를 만든다.
 *
 * 지금은 서버가 없어서 템플릿으로 흉내 낸다(시뮬레이션). 서버가 생기면 이 함수 속만 Claude API 호출로 바꾸면 된다.
 * 입력(화면 + 자산)과 출력(ScreenA2ui)은 그대로다. 결과는 사람이 보고 고치고 확정해야 실제 화면이 된다.
 *
 * 화면 종류는 셋: 목록(요약 · 필터 · 카드 반복) · 상세(항목 전체 · 처리 패널) · 입력(등록 · 수정 폼).
 * 어느 쪽인지는 화면 제목과 영역 구성(sections)으로 정하고, 항목 · 상태 · 예시 값은 엔티티(와 영역 지식)에서 꺼낸다.
 */
import type { Entity, EntityField, Policy, Scenario, Screen, ScreenA2ui, Skill } from '../data/project';
import { buildInboxMessages, SAMPLE_APPROVALS } from '../a2ui/messages';
import { CATALOG_ID } from '../a2ui/catalog';
import { knowledgeFor } from './domainKnowledge';

export interface ComposeContext { entities: Entity[]; skills: Skill[]; scenarios: Scenario[]; policies: Policy[] }

const NAMES = ['김민수', '이서연', '박지훈', '최유진', '정하늘'];
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

const SYSTEM_FIELD = /^(id|updatedAt|createdAt)$/;
const isDate = (t: string) => /^date$|날짜|^일$/.test(t) && !/time|일시/.test(t);
const isDateTime = (t: string) => /time|일시/.test(t);
const isMoney = (t: string, label: string) => /money|amount|금액|원/.test(`${t} ${label}`);
const isNumber = (t: string) => /number|int|숫자|count/.test(t);
const isEnum = (f: EntityField) => /enum|상태/.test(f.type) || f.id === 'status';
const isUser = (f: EntityField) => /user|사람|person/.test(f.type) || /담당|요청|고객|계약자|참석/.test(f.label);
const isLong = (f: EntityField) => /^text$|textarea|내용|메모|비고|사유|설명/.test(`${f.type} ${f.label}`);

/** 엔티티 항목 타입별 예시 값. 영역 지식에 예시가 있으면 그것부터 */
function sampleValue(f: EntityField, i: number, entity: Entity): string {
  const ex = knowledgeFor(entity.name)?.examples[f.id];
  if (ex?.length) return ex[i % ex.length];
  const t = f.type.toLowerCase();
  if (isDateTime(t)) return `${plusDays(i)} 1${i}:30`;
  if (isDate(t)) return plusDays(1 + i * 3);
  if (isMoney(t, f.label)) return `${new Intl.NumberFormat('ko-KR').format((i + 1) * 1_250_000)}원`;
  if (isEnum(f)) return f.id === 'status' ? entity.states[i % Math.max(1, entity.states.length)]?.label ?? '대기' : (enumOptions(f, entity)[i % Math.max(1, enumOptions(f, entity).length)] ?? '—');
  if (isNumber(t)) return `${i + 2}`;
  if (isUser(f)) return NAMES[i % NAMES.length];
  if (f.id === 'id' || /번호|코드/.test(f.label)) return `${entity.id.replace('ENT-', '')}-2026-00${i + 1}`;
  return `${f.label} 예시 ${i + 1}`;
}

/** 선택 항목의 보기: 상태는 엔티티 상태 목록, 그 외는 규칙 문장의 "A · B · C" */
function enumOptions(f: EntityField, entity: Entity): string[] {
  if (f.id === 'status') return entity.states.map((s) => s.label);
  const fromRule = f.rule.split(/\s*·\s*/).map((s) => s.trim()).filter((s) => s && s.length <= 12);
  return fromRule.length >= 2 ? fromRule : [];
}

function formType(f: EntityField, entity: Entity): 'text' | 'textarea' | 'number' | 'money' | 'date' | 'datetime' | 'select' | 'user' {
  const t = f.type.toLowerCase();
  if (isEnum(f) && enumOptions(f, entity).length) return 'select';
  if (isDateTime(t)) return 'datetime';
  if (isDate(t)) return 'date';
  if (isMoney(t, f.label)) return 'money';
  if (isNumber(t)) return 'number';
  if (isUser(f)) return 'user';
  if (isLong(f)) return 'textarea';
  return 'text';
}

type Kind = 'list' | 'detail' | 'form';
function kindOf(screen: Screen, sectionText: string): Kind {
  const all = `${screen.title} ${sectionText}`;
  if (/등록|수정|상신|신청|작성|입력|FormPanel|\bForm\b/.test(all) && !/목록|반복|List\b/.test(sectionText)) return 'form';
  if (/상세|ConfirmPanel|FieldList|DetailHeader/.test(all) && !/목록|반복/.test(sectionText)) return 'detail';
  return 'list';
}

export function composeScreen(screen: Screen, ctx: ComposeContext): ScreenA2ui {
  const entity = ctx.entities.find((e) => screen.entities.includes(e.name)) ?? ctx.entities.find((e) => e.name === screen.menu);
  const scenario = ctx.scenarios.find((s) => s.domain === screen.menu && s.utterances.length > 0);
  const skill = ctx.skills.find((s) => s.scenarioId === scenario?.id) ?? ctx.skills.find((s) => entity?.skills.includes(s.id));
  const policies = ctx.policies.filter((p) => screen.policies.includes(p.id) || entity?.policies.includes(p.id));
  const knowledge = entity ? knowledgeFor(entity.name) : undefined;
  const basis = [
    `화면 정의 ${screen.title} · 영역 ${screen.sections.length}개 · 이벤트 ${screen.events.length}개`,
    entity ? `엔티티 ${entity.name} · 항목 ${entity.fields.length}개 · 상태 ${entity.states.length}개` : '엔티티 없음 · 공통 패턴으로',
    skill ? `스킬 ${skill.id} · 절차 ${skill.steps.length}단계` : '스킬 없음 · 조회만',
    ...policies.map((p) => `정책 ${p.id} · ${p.title}`),
  ];
  const surfaceId = `screen-${screen.id}`;
  const sectionText = screen.sections.map((s) => `${s.name} ${s.component} ${s.desc}`).join(' ');
  const wrap = (components: Record<string, unknown>[], root: string[], data: Record<string, unknown> = {}): ScreenA2ui => ({
    messages: [
      { version: '1.0', createSurface: { surfaceId, catalogId: CATALOG_ID } },
      { version: '1.0', updateComponents: { surfaceId, components: [{ id: 'root', component: 'Column', children: root }, ...components] } },
      { version: '1.0', updateDataModel: { surfaceId, path: '/', value: data } },
    ],
    by: '에이전트', at: today(), basis,
  });

  // 결재함: 결재 전용 컴포넌트(ApprovalCard)와 샘플 결재로
  if (entity?.id === 'ENT-APPROVAL' && /ApprovalCard/.test(sectionText)) {
    return { messages: buildInboxMessages({ surfaceId, role: screen.roles[0] ?? '승인권자', items: SAMPLE_APPROVALS }), by: '에이전트', at: today(), basis };
  }

  const name = entity?.name ?? screen.menu;
  const fields = entity?.fields ?? [];
  const kind = kindOf(screen, sectionText);
  const components: Record<string, unknown>[] = [];
  const root: string[] = [];
  const notice = policies.find((p) => p.apply.agentNotice);
  const titleField = fields.find((f) => f.id === knowledge?.titleField) ?? fields.find((f) => f.id === 'title' || f.id === 'name' || /제목|이름|상품|명$/.test(f.label));

  /* ── 입력: 등록 · 수정 폼 ── */
  if (kind === 'form') {
    const editing = /수정/.test(screen.title) && !/등록/.test(screen.title);
    const inputs = fields.filter((f) => !SYSTEM_FIELD.test(f.id) && f.id !== 'status');
    const formFields = (inputs.length ? inputs : [{ id: 'title', label: '제목', type: 'string', required: true, rule: '' }, { id: 'detail', label: '내용', type: 'text', required: false, rule: '' }]).map((f) => {
      const type = formType(f, entity ?? { states: [] } as unknown as Entity);
      return {
        id: f.id, label: f.label, type, required: f.required,
        placeholder: type === 'user' ? '이름으로 검색' : type === 'text' ? f.rule.split('·')[0].trim() || undefined : undefined,
        options: type === 'select' && entity ? enumOptions(f, entity) : undefined,
        value: editing && entity ? sampleValue(f, 0, entity) : undefined,
        hint: f.rule && f.rule.length <= 24 && type !== 'select' ? f.rule : undefined,
      };
    });
    if (notice) { components.push({ id: 'notice', component: 'Notice', tone: 'info', text: `${notice.title}: ${notice.action}` }); root.push('notice'); }
    const verb = editing ? '수정' : knowledge?.submitLabel ?? (/상신/.test(screen.title) ? '상신' : /신청/.test(screen.title) ? '신청' : '등록');
    components.push({
      id: 'form', component: 'FormPanel',
      title: editing ? `${name} 수정` : `${name} ${verb}`,
      fields: formFields,
      submitLabel: verb,
      onSubmit: { event: { name: editing ? 'update' : 'create', context: { entity: entity?.id ?? name } } },
      onCancel: { event: { name: 'cancel' } },
    });
    root.push('form');
    return wrap(components, root);
  }

  /* ── 상세: 항목 전체 + (정책 안내) + 처리 패널 ── */
  if (kind === 'detail') {
    const items = fields.length
      ? fields.filter((f) => !SYSTEM_FIELD.test(f.id) || f.id === 'id').map((f) => ({ label: f.label, value: sampleValue(f, 0, entity!) }))
      : [{ label: '제목', value: `${name} 예시 1` }, { label: '상태', value: '대기' }, { label: '담당자', value: NAMES[0] }];
    const headline = titleField && entity ? sampleValue(titleField, 0, entity) : `${name} 예시 1`;
    components.push({ id: 'fields', component: 'FieldList', title: headline, items });
    root.push('fields');
    if (notice) { components.push({ id: 'notice', component: 'Notice', tone: 'info', text: `${notice.title}: ${notice.action}` }); root.push('notice'); }
    const act = entity?.states[0]?.actions[0] ?? entity?.states.flatMap((s) => s.actions)[0];
    if (act || /ConfirmPanel/.test(sectionText)) {
      components.push({
        id: 'confirm', component: 'ConfirmPanel',
        title: act ? `${act.label} 처리할까요?` : '처리할까요?',
        description: notice ? '되돌릴 수 없습니다. 정책에 따라 한 번 더 확인합니다.' : '되돌릴 수 없습니다.',
        confirmLabel: act?.label ?? '확인',
        onConfirm: { event: { name: 'confirm', context: { id: 'sample-1' } } },
        onCancel: { event: { name: 'cancel' } },
      });
      root.push('confirm');
    }
    return wrap(components, root);
  }

  /* ── 목록: 요약 숫자 → 필터 → 카드 반복 (0건이면 EmptyState) ── */
  const states = entity?.states.length ? entity.states : [{ key: 'waiting', label: '대기' }, { key: 'doing', label: '진행 중' }, { key: 'done', label: '완료' }];
  const ownerField = fields.find((f) => f !== titleField && isUser(f));
  const dateField = fields.find((f) => isDate(f.type.toLowerCase()) || isDateTime(f.type.toLowerCase()));
  const moneyField = fields.find((f) => isMoney(f.type, f.label) && !/기준|지출/.test(f.label));
  const kindField = fields.find((f) => f !== titleField && f.id !== 'status' && isEnum(f));
  const rows = [0, 1, 2, 3].map((i) => {
    const meta = [dateField && `${dateField.label} ${sampleValue(dateField, i, entity!)}`, moneyField && sampleValue(moneyField, i, entity!), kindField && sampleValue(kindField, i, entity!)].filter(Boolean).join(' · ');
    return {
      id: `${i + 1}`,
      title: titleField && entity ? sampleValue(titleField, i, entity) : `${name} 예시 ${i + 1}`,
      subtitle: ownerField && entity ? `${ownerField.label} ${sampleValue(ownerField, i, entity)}` : NAMES[i],
      status: states[i % states.length].label,
      meta,
      badge: i === 0 && dateField ? (knowledge?.displayRules.find((r) => /배지/.test(r))?.match(/"([^"]+)"/)?.[1] ?? '마감 임박') : '',
    };
  });
  const wantSummary = /요약|Metric/.test(sectionText) || !screen.sections.length;
  const wantFilter = /필터|Filter/.test(sectionText) || !screen.sections.length;
  if (wantSummary) {
    const top = states.slice(0, 3);
    components.push({ id: 'summary', component: 'Row', children: top.map((_, i) => `m_${i}`) });
    top.forEach((s, i) => components.push({ id: `m_${i}`, component: 'MetricCard', label: s.label, value: { '@path': `/summary/${s.key}` }, emphasis: i === 0 }));
    root.push('summary');
  }
  if (wantFilter) {
    components.push({ id: 'filters', component: 'Row', children: ['f_period', 'f_status'] });
    components.push({ id: 'f_period', component: 'FilterBar', label: '기간', options: [{ label: '이번 주', value: 'week' }, { label: '이번 달', value: 'month' }, { label: '전체', value: 'all' }], value: { '@path': '/filters/period' }, action: { event: { name: 'change_filter', context: { period: { '@path': '/filters/period' } } } } });
    components.push({ id: 'f_status', component: 'FilterBar', label: '상태', options: states.slice(0, 4).map((s) => ({ label: s.label, value: s.key })), value: { '@path': '/filters/status' }, action: { event: { name: 'change_filter', context: { status: { '@path': '/filters/status' } } } } });
    root.push('filters');
  }
  if (notice) { components.push({ id: 'notice', component: 'Notice', tone: 'info', text: `${notice.title}: ${notice.action}` }); root.push('notice'); }
  components.push({ id: 'list', component: 'List', children: { componentId: 'card', path: '/items' } });
  components.push({
    id: 'card', component: 'RecordCard',
    title: { '@path': 'title' }, subtitle: { '@path': 'subtitle' }, status: { '@path': 'status' }, meta: { '@path': 'meta' }, badge: { '@path': 'badge' },
    onSelect: { event: { name: 'open_detail', context: { id: { '@path': 'id' } } } },
  });
  root.push('list');
  components.push({ id: 'empty', component: 'EmptyState', title: `처리할 ${name}이(가) 없습니다`, description: '기간을 바꾸면 지난 건을 볼 수 있습니다.' });
  const summary = Object.fromEntries(states.slice(0, 3).map((s, i) => [s.key, [rows.length, 2, 1][i] ?? 0]));
  return wrap(components, root, { summary, filters: { period: 'week', status: states[0].key }, items: rows });
}
