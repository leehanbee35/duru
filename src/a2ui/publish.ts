/**
 * 빌드 산출물 생성기. 기획 · 디자인 자산에서 코드를 만든다.
 * 토큰 → CSS 변수 · JSON, 화면 정의 → React 페이지 골격, 전체 → 배포 전 점검표.
 */
import type { DesignTokens, EvalCase, Identity, Screen, Scenario, Entity, Skill, Policy } from '../data/project';
import { reviewDot } from '../data/project';

const cssVarOf = (name: string) => `--${name.replace(/\./g, '-')}`;

/** 디자인 토큰 → CSS 변수. 납품 패키지는 :root, 솔루션 미리보기는 .a2ui-host 범위로 같은 내용을 주입한다. */
export function tokensCss(t: DesignTokens, scope: ':root' | '.a2ui-host' = ':root'): string {
  const lines: string[] = [];
  const line = (x: { name: string; value: string; label?: string }) => lines.push(`  ${cssVarOf(x.name)}: ${x.value};${x.label ? ` /* ${x.label} */` : ''}`);
  lines.push('  /* color */');
  const rawDone = new Set<string>();
  for (const c of t.color) {
    if (c.cssVar) { if (!rawDone.has(c.cssVar)) { rawDone.add(c.cssVar); lines.push(`  ${c.cssVar}: ${c.value};`); } lines.push(`  ${cssVarOf(c.name)}: var(${c.cssVar});${c.label ? ` /* ${c.label} */` : ''}`); } else line(c);
  }
  lines.push('  /* space */'); t.space.forEach(line);
  lines.push('  /* radius */'); t.radius.forEach(line);
  lines.push('  /* type */');
  const font = t.type.find((x) => x.name === 'type.font');
  if (font) lines.push(`  --font-sans: ${font.value};`);
  for (const x of t.type) {
    if (x.name === 'type.font') continue;
    const key = cssVarOf(x.name);
    const px = x.value.match(/(\d+)px/)?.[1];
    const weight = x.value.match(/\((\d{3})\)/)?.[1];
    const lh = x.value.match(/[Ll]ine-height\s*(\d+)px/)?.[1];
    lines.push(`  ${key}: ${x.value.replace(/\s*\/\s*/g, ' / ')};${x.label ? ` /* ${x.label} */` : ''}`);
    if (px) lines.push(`  ${key}-size: ${px}px;`);
    if (weight) lines.push(`  ${key}-weight: ${weight};`);
    if (lh) lines.push(`  ${key}-lh: ${lh}px;`);
  }
  const has = (n: string) => t.type.some((x) => x.name === n && /\d+px/.test(x.value));
  lines.push('  /* 글자 크기 별칭 (런타임 CSS가 쓴다) */');
  if (has('type.caption')) { lines.push('  --text-xs: var(--type-caption-size);'); lines.push('  --text-s: var(--type-caption-size);'); }
  if (has('type.body')) lines.push('  --text-m: var(--type-body-size);');
  if (has('type.h2')) lines.push('  --text-l: var(--type-h2-size);');
  if (has('type.h1')) lines.push('  --text-xl: var(--type-h1-size);');
  const head = scope === ':root'
    ? ['/* tokens.css — 디자인 탭 · 토큰에서 자동 생성. 손으로 고치지 말고 토큰을 고치십시오. */', ':root {']
    : ['/* 솔루션 미리보기용. 납품 tokens.css와 같은 값을 .a2ui-host 범위에 준다. */', '.a2ui-host {'];
  const tail = scope === ':root' ? ['}', '', 'body { margin: 0; font-family: var(--font-sans); color: var(--color-text); background: var(--color-surface); }'] : ['}'];
  return [...head, ...lines, ...tail].join('\n');
}

/** tokens.css가 정의하는 변수 이름들 */
export function tokenVarNames(t: DesignTokens): Set<string> {
  return new Set([...tokensCss(t).matchAll(/^\s*(--[a-z0-9-]+):/gim)].map((m) => m[1]));
}

/** CSS 본문이 참조하는 변수 중 토큰에 없는 것. 비어 있어야 미리보기 = 납품 화면이다. */
export function missingTokenVars(css: string, t: DesignTokens): string[] {
  const defined = tokenVarNames(t);
  const body = css.replace(/\/\*[\s\S]*?\*\//g, ''); // 주석 속 예시(var(--token))는 세지 않는다
  const used = new Set([...body.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]));
  return [...used].filter((v) => !defined.has(v)).sort();
}

/** 디자인 토큰 → W3C DTCG 비슷한 JSON */
export function tokensJson(t: DesignTokens): string {
  const group = (list: { name: string; value: string; label?: string }[], type: string) =>
    Object.fromEntries(list.map((x) => [x.name.split('.').slice(1).join('.') || x.name, { $type: type, $value: x.value, ...(x.label ? { $description: x.label } : {}) }]));
  return JSON.stringify({ color: group(t.color, 'color'), space: group(t.space, 'dimension'), radius: group(t.radius, 'dimension'), type: group(t.type, 'typography') }, null, 2);
}


export interface PublishCheck { label: string; ok: boolean; detail: string; to?: string }

/** 배포 전 점검표. 전부 통과해야 빌드 완료다. */
export function publishChecks(x: { screens: Screen[]; scenarios: Scenario[]; entities: Entity[]; skills: Skill[]; policies: Policy[]; evals: EvalCase[]; tokens: DesignTokens; dirty: boolean; components?: { key: string; name: string }[]; catalogKeys?: Set<string>; runtimeCss?: string }): PublishCheck[] {
  const missingVars = x.runtimeCss ? missingTokenVars(x.runtimeCss, x.tokens) : [];
  const notInCatalog = x.components && x.catalogKeys ? x.components.filter((c) => !x.catalogKeys!.has(c.key)) : [];
  const drafts = [...x.scenarios, ...x.entities, ...x.screens, ...x.skills, ...x.policies].filter((a) => reviewDot(a.review) === 'agent').length;
  const unconfirmed = [...x.scenarios, ...x.entities, ...x.screens, ...x.skills, ...x.policies].filter((a) => reviewDot(a.review) !== 'confirmed').length;
  const emptyScreens = x.screens.filter((s) => s.sections.length === 0);
  const live = x.screens.filter((s) => s.status !== 'none');
  const noJson = live.filter((s) => !s.a2ui);
  const passed = x.evals.filter((e) => e.result === '통과').length;
  const failed = x.evals.filter((e) => e.result === '실패').length;
  return [
    { label: '저장 안 한 변경 없음', ok: !x.dirty, detail: x.dirty ? '우측 아래 "반영하기"를 먼저 누르십시오' : '현재 원본과 같음' },
    { label: '에이전트 초안 전부 확인', ok: drafts === 0, detail: drafts ? `노란 점 ${drafts}건 남음` : '남은 초안 없음', to: '/plan/scenarios' },
    { label: '모든 자산 확정(초록)', ok: unconfirmed === 0, detail: unconfirmed ? `확정 안 된 자산 ${unconfirmed}건` : '전부 확정', to: '/plan/base' },
    { label: '조립 결과 영역 구성 채움', ok: emptyScreens.length === 0, detail: emptyScreens.length ? `${emptyScreens.map((s) => s.title).join(', ')} 비어 있음` : `${x.screens.length}개 화면 모두 구성됨`, to: '/page/screens' },
    { label: '조립 결과(A2UI JSON) 있음', ok: noJson.length === 0, detail: noJson.length ? `없음: ${noJson.map((s) => s.title).join(', ')} · 미리보기에서 "AI로 화면 만들기"` : `${live.length}개 화면 모두 있음`, to: noJson[0] ? `/page/screens/${noJson[0].id}` : '/page/screens' },
    { label: '평가 시나리오 통과', ok: failed === 0 && passed === x.evals.length && x.evals.length > 0, detail: `통과 ${passed} / ${x.evals.length}${failed ? ` · 실패 ${failed}` : ''}`, to: '/plan/evals' },
    { label: '디자인 토큰 정의', ok: x.tokens.color.length > 0 && x.tokens.type.length > 0, detail: `색 ${x.tokens.color.length} · 간격 ${x.tokens.space.length} · 모서리 ${x.tokens.radius.length} · 글자 ${x.tokens.type.length}`, to: '/design?tab=토큰' },
    { label: '런타임 CSS 변수가 토큰에 있음', ok: missingVars.length === 0, detail: missingVars.length ? `토큰에 없는 변수: ${missingVars.join(', ')} · 납품 화면에서 값이 비게 됩니다` : '런타임 CSS가 쓰는 변수 전부 tokens.css에 있음 · 미리보기 = 납품 화면', to: '/publish?tab=런타임' },
    { label: '컴포넌트 전부 카탈로그에 있음', ok: notInCatalog.length === 0, detail: notInCatalog.length ? `카탈로그 구현 없음: ${notInCatalog.map((c) => c.key).join(', ')} · 에이전트가 이 컴포넌트로 화면을 못 그립니다` : '디자인 컴포넌트 전부 A2UI 카탈로그(기본 + 도메인)에 있음', to: '/publish?tab=카탈로그' },
  ];
}

/* ───────── 품질 점검: 접근성 · 반응형 · 상태 · 형식 · 성능 ───────── */

export interface QualityCheck extends PublishCheck { key: string; manual?: boolean }
export interface QualityGroup { group: string; items: QualityCheck[] }

function luminance(hex: string) {
  const m = hex.replace('#', '');
  const n = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG 명도 대비. 본문 4.5 : 1, 큰 글자 3 : 1 */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
}

/**
 * 자동으로 볼 수 있는 건 자산에서 계산하고, 사람이 봐야 하는 건 체크 항목으로 남긴다(manual).
 * 퍼블리싱에서 늘 하던 점검: 접근성(대비 · 라벨 · 터치 · 키보드 · 대체 텍스트), 반응형, 빈 · 오류 상태, 언어 · 형식, 성능.
 */
export function qualityChecks(x: { identity: Identity; screens: Screen[]; entities: Entity[]; tokens: DesignTokens }): QualityGroup[] {
  const t = x.tokens;
  const find = (name: string) => t.color.find((c) => c.name === name)?.value;
  const surface = find('color.surface') ?? '#ffffff';
  const text = find('color.text') ?? find('color.primary') ?? '#111111';
  const muted = find('color.text.muted');
  const cText = contrast(text, surface);
  const cMuted = muted ? contrast(muted, surface) : 21;
  const minPx = Math.min(...t.type.map((v) => Number(v.value.match(/(\d+)\s*px/)?.[1] ?? 99)).filter((n) => !Number.isNaN(n)));
  const unlabeled = x.entities.flatMap((e) => e.fields.filter((f) => !f.label.trim()).map((f) => `${e.name}.${f.id}`));
  const noEmpty = x.screens.filter((s) => s.sections.length > 0 && !s.states.some((st) => /0건|빈|없음|empty/i.test(st.label)));
  const noError = x.screens.filter((s) => s.sections.length > 0 && !s.states.some((st) => /오류|에러|error/i.test(st.label)));
  const undefinedStates = x.screens.flatMap((s) => s.states.filter((st) => st.status === '미정의').map((st) => `${s.title} · ${st.label}`));
  const mobile = /모바일|태블릿/.test(x.identity.channel);
  const dateFields = x.entities.flatMap((e) => e.fields.filter((f) => /date|time/i.test(f.type)));
  const dateNoRule = dateFields.filter((f) => !/YYYY|MM|DD|HH|형식/.test(f.rule));

  return [
    { group: '접근성', items: [
      { key: 'a11y-contrast', label: '본문 글자 대비 4.5 : 1', ok: cText >= 4.5, detail: `글자 ${text} / 바탕 ${surface} = ${cText} : 1`, to: '/design?tab=토큰' },
      { key: 'a11y-contrast-muted', label: '보조 글자 대비 4.5 : 1', ok: cMuted >= 4.5, detail: muted ? `${muted} / ${surface} = ${cMuted} : 1` : '보조 글자 색 토큰 없음', to: '/design?tab=토큰' },
      { key: 'a11y-labels', label: '입력 항목마다 라벨', ok: unlabeled.length === 0, detail: unlabeled.length ? `라벨 없는 항목: ${unlabeled.join(', ')}` : `${x.entities.reduce((n, e) => n + e.fields.length, 0)}개 항목 전부 라벨 있음`, to: '/plan/entities' },
      { key: 'a11y-touch', label: mobile ? '터치 대상 44px 이상' : '클릭 대상 24px 이상', ok: false, manual: true, detail: mobile ? `채널 "${x.identity.channel}" · 버튼 · 체크박스 · 행 선택 영역` : '마우스 중심 채널 · 작은 아이콘 버튼', to: '/design?tab=컴포넌트' },
      { key: 'a11y-keyboard', label: '키보드만으로 전 흐름 조작', ok: false, manual: true, detail: 'Tab 순서 · 포커스 표시 · Esc 로 패널 닫기', to: '/page/flows' },
      { key: 'a11y-alt', label: '아이콘 · 이미지 대체 텍스트', ok: false, manual: true, detail: '의미 있는 아이콘은 aria-label, 장식은 aria-hidden', to: '/design?tab=컴포넌트' },
    ] },
    { group: '반응형 · 채널', items: [
      { key: 'rwd-min-font', label: '최소 글자 12px 이상', ok: minPx >= 12, detail: `가장 작은 글자 토큰 ${minPx}px`, to: '/design?tab=토큰' },
      { key: 'rwd-breakpoints', label: mobile ? '1440 · 390 두 해상도에서 화면 확인' : '1440 기준 해상도에서 화면 확인', ok: false, manual: true, detail: `채널: ${x.identity.channel}`, to: '/page/screens' },
      { key: 'rwd-tables', label: '넓은 표 · 매트릭스의 좁은 화면 처리', ok: !mobile, manual: mobile, detail: mobile ? '가로 스크롤 또는 카드 전환' : '데스크톱 전용 · 해당 없음', to: '/design?tab=업무 공통 패턴' },
    ] },
    { group: '상태 처리', items: [
      { key: 'state-empty', label: '조립 결과마다 0건 상태', ok: noEmpty.length === 0, detail: noEmpty.length ? `없음: ${noEmpty.map((s) => s.title).join(', ')}` : '전부 정의됨', to: '/page/screens' },
      { key: 'state-error', label: '조립 결과마다 오류 상태', ok: noError.length === 0, detail: noError.length ? `없음: ${noError.map((s) => s.title).join(', ')}` : '전부 정의됨', to: '/page/screens' },
      { key: 'state-undefined', label: '"미정의" 상태 없음', ok: undefinedStates.length === 0, detail: undefinedStates.length ? undefinedStates.join(', ') : '없음', to: '/page/screens' },
    ] },
    { group: '언어 · 형식', items: [
      { key: 'i18n-tone', label: `톤 · 문체 적용 (${x.identity.tone.split('·')[0].trim()})`, ok: false, manual: true, detail: '버튼 · 안내문 · 오류 문구 샘플 읽어 보기', to: '/plan/base' },
      { key: 'i18n-date', label: '날짜 · 시각 항목에 형식 규칙', ok: dateNoRule.length === 0, detail: dateNoRule.length ? `형식 없음: ${dateNoRule.map((f) => f.label).join(', ')}` : `${dateFields.length}개 항목 형식 있음 (${x.identity.locale})`, to: '/plan/entities' },
      { key: 'i18n-terms', label: '내부 용어 노출 없음', ok: false, manual: true, detail: `${x.identity.user} 화면의 코드값 · 부서명 · 약어`, to: '/plan/entities' },
    ] },
    { group: '성능', items: [
      { key: 'perf-font', label: '폰트 자체 호스팅 · 서브셋', ok: true, detail: 'Pretendard Variable dynamic subset, 프로젝트 안에서 서빙' },
      { key: 'perf-images', label: '이미지 크기 · 포맷', ok: false, manual: true, detail: 'WebP · 2x 이하 · lazy', to: '/design?tab=컴포넌트' },
      { key: 'perf-list', label: '긴 목록 페이지 처리', ok: false, manual: true, detail: '20건 넘으면 더 보기 또는 페이지', to: '/design?tab=업무 공통 패턴' },
    ] },
  ];
}
