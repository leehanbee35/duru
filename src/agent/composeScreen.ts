/**
 * 에이전트가 화면을 쓴다: 화면 정의(영역 · 이벤트) + 엔티티 + 스킬 + 정책을 읽고 A2UI v1.0 메시지(JSON)를 만든다.
 *
 * 지금은 서버가 없어서 템플릿으로 흉내 낸다(시뮬레이션). 서버가 생기면 이 함수 속만 Claude API 호출로 바꾸면 된다.
 * 입력(화면 + 자산)과 출력(ScreenA2ui)은 그대로다. 결과는 사람이 보고 고치고 확정해야 실제 화면이 된다.
 */
import type { Entity, Policy, Scenario, Screen, ScreenA2ui, Skill } from '../data/project';
import { buildInboxMessages, SAMPLE_APPROVALS } from '../a2ui/messages';
import { CATALOG_ID } from '../a2ui/catalog';

export interface ComposeContext { entities: Entity[]; skills: Skill[]; scenarios: Scenario[]; policies: Policy[] }

const NAMES = ['김민수', '이서연', '박지훈', '최유진', '정하늘'];
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

/** 엔티티 항목 타입별 예시 값 */
function sampleValue(f: Entity['fields'][number], i: number, entity: Entity): string {
  const t = f.type.toLowerCase();
  if (/date|날짜|일/.test(t) && !/time/.test(t)) return plusDays(1 + i * 3);
  if (/time/.test(t)) return `${plusDays(-i)} 1${i}:30`;
  if (/money|amount|금액|number|원|int/.test(t)) return `${new Intl.NumberFormat('ko-KR').format((i + 1) * 1_250_000)}원`;
  if (/enum|상태/.test(t) || f.id === 'status') return entity.states[i % Math.max(1, entity.states.length)]?.label ?? '대기';
  if (/user|담당|person/.test(t) || /담당|요청/.test(f.label)) return NAMES[i % NAMES.length];
  if (f.id === 'id' || /번호|코드/.test(f.label)) return `${entity.id.replace('ENT-', '')}-2026-00${i + 1}`;
  return `${f.label} 예시 ${i + 1}`;
}

export function composeScreen(screen: Screen, ctx: ComposeContext): ScreenA2ui {
  const entity = ctx.entities.find((e) => screen.entities.includes(e.name)) ?? ctx.entities.find((e) => e.name === screen.menu);
  const scenario = ctx.scenarios.find((s) => s.domain === screen.menu && s.utterances.length > 0);
  const skill = ctx.skills.find((s) => s.scenarioId === scenario?.id) ?? ctx.skills.find((s) => entity?.skills.includes(s.id));
  const policies = ctx.policies.filter((p) => screen.policies.includes(p.id) || entity?.policies.includes(p.id));
  const basis = [
    `화면 정의 ${screen.title} · 영역 ${screen.sections.length}개 · 이벤트 ${screen.events.length}개`,
    entity ? `엔티티 ${entity.name} · 항목 ${entity.fields.length}개 · 상태 ${entity.states.length}개` : '엔티티 없음 · 공통 패턴으로',
    skill ? `스킬 ${skill.id} · 절차 ${skill.steps.length}단계` : '스킬 없음 · 조회만',
    ...policies.map((p) => `정책 ${p.id} · ${p.title}`),
  ];
  const surfaceId = `screen-${screen.id}`;
  const sectionText = screen.sections.map((s) => `${s.name} ${s.component} ${s.desc}`).join(' ');

  // 결재함: 결재 전용 컴포넌트(ApprovalCard)와 샘플 결재로
  if (entity?.id === 'ENT-APPROVAL' && /ApprovalCard/.test(sectionText)) {
    return { messages: buildInboxMessages({ surfaceId, role: screen.roles[0] ?? '승인권자', items: SAMPLE_APPROVALS }), by: '에이전트', at: today(), basis };
  }

  const name = entity?.name ?? screen.menu;
  const fields = entity?.fields ?? [];
  const isDetail = /상세|ConfirmPanel|FieldList|DetailHeader/.test(`${screen.title} ${sectionText}`) && !/목록|List|반복/.test(sectionText);
  const components: Record<string, unknown>[] = [];
  const root: string[] = [];
  const notice = policies.find((p) => p.apply.agentNotice);

  if (isDetail) {
    // 상세: 항목 전체 + (정책 안내) + 처리 패널
    const items = fields.length
      ? fields.map((f, i) => ({ label: f.label, value: sampleValue(f, i % 3, entity!) }))
      : [{ label: '제목', value: `${name} 예시 1` }, { label: '상태', value: '대기' }, { label: '담당자', value: NAMES[0] }];
    components.push({ id: 'fields', component: 'FieldList', title: `${name} 상세 (예시)`, items });
    root.push('fields');
    if (notice) { components.push({ id: 'notice', component: 'Notice', tone: 'info', text: `${notice.title}: ${notice.action}` }); root.push('notice'); }
    const act = entity?.states.flatMap((s) => s.actions)[0];
    if (act || /ConfirmPanel/.test(sectionText)) {
      components.push({
        id: 'confirm', component: 'ConfirmPanel',
        title: act ? `${act.label} 처리할까요?` : '처리할까요?',
        description: notice ? '되돌릴 수 없어요. 정책에 따라 한 번 더 확인해요.' : '되돌릴 수 없어요.',
        confirmLabel: act?.label ?? '확인',
        onConfirm: { event: { name: 'confirm', context: { id: 'sample-1' } } },
        onCancel: { event: { name: 'cancel' } },
      });
      root.push('confirm');
    }
    components.unshift({ id: 'root', component: 'Column', children: root });
    return {
      messages: [
        { version: '1.0', createSurface: { surfaceId, catalogId: CATALOG_ID } },
        { version: '1.0', updateComponents: { surfaceId, components } },
        { version: '1.0', updateDataModel: { surfaceId, path: '/', value: {} } },
      ],
      by: '에이전트', at: today(), basis,
    };
  }

  // 목록: 요약 숫자 → 필터 → 카드 반복 (0건이면 EmptyState)
  const states = entity?.states.length ? entity.states : [{ key: 'waiting', label: '대기' }, { key: 'doing', label: '진행 중' }, { key: 'done', label: '완료' }];
  const rows = [0, 1, 2, 3].map((i) => {
    const titleField = fields.find((f) => f.id === 'title' || f.id === 'name' || /제목|이름|상품/.test(f.label));
    const ownerField = fields.find((f) => /user|person/.test(f.type) || /담당|요청|고객/.test(f.label));
    const dateField = fields.find((f) => /date/.test(f.type.toLowerCase()) && !/time/.test(f.type.toLowerCase()));
    const moneyField = fields.find((f) => /money|amount|금액|원/.test(`${f.type} ${f.label}`));
    const meta = [dateField && `${dateField.label} ${plusDays(1 + i * 3)}`, moneyField && sampleValue(moneyField, i, entity!)].filter(Boolean).join(' · ');
    return {
      id: `${i + 1}`,
      title: titleField && entity ? sampleValue(titleField, i, entity) : `${name} 예시 ${i + 1}`,
      subtitle: ownerField ? `${ownerField.label} ${NAMES[i]}` : NAMES[i],
      status: states[i % states.length].label,
      meta,
      badge: i === 0 && dateField ? '마감 임박' : '',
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
    components.push({ id: 'f_status', component: 'FilterBar', label: '상태', options: states.slice(0, 3).map((s) => ({ label: s.label, value: s.key })), value: { '@path': '/filters/status' }, action: { event: { name: 'change_filter', context: { status: { '@path': '/filters/status' } } } } });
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
  components.push({ id: 'empty', component: 'EmptyState', title: `처리할 ${name}이(가) 없어요`, description: '기간을 바꾸면 지난 건을 볼 수 있어요.' });
  components.unshift({ id: 'root', component: 'Column', children: root });
  const summary = Object.fromEntries(states.slice(0, 3).map((s, i) => [s.key, [rows.length, 2, 1][i] ?? 0]));
  return {
    messages: [
      { version: '1.0', createSurface: { surfaceId, catalogId: CATALOG_ID } },
      { version: '1.0', updateComponents: { surfaceId, components } },
      { version: '1.0', updateDataModel: { surfaceId, path: '/', value: { summary, filters: { period: 'week', status: states[0].key }, items: rows } } },
    ],
    by: '에이전트', at: today(), basis,
  };
}
