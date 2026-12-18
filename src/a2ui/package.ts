/**
 * 자산 패키지 생성기. 빌드 탭 "패키지 내려받기"가 쓴다.
 *
 * 패키지 = 자산(스킬 · 정책 · 엔티티 · 카탈로그 · 화면 JSON · 토큰 · 평가) + 런타임(얇은 Vite 앱).
 * 런타임의 catalog.tsx · Renderer.tsx · runtime.css 는 솔루션 미리보기가 쓰는 파일을 그대로(?raw) 넣는다.
 * 그래서 받은 쪽에서 `npm install && npm run dev` 하면 미리보기와 같은 화면이 뜬다. manifest.json 의 해시로 같은 파일임을 확인한다.
 */
import { strToU8, zipSync } from 'fflate';
import catalogSrc from '../runtime/catalog.tsx?raw';
import rendererSrc from '../runtime/Renderer.tsx?raw';
import runtimeCss from '../runtime/runtime.css?raw';
import tplIndex from '../../runtime-template/index.html?raw';
import tplVite from '../../runtime-template/vite.config.ts?raw';
import tplTsconfig from '../../runtime-template/tsconfig.json?raw';
import tplMain from '../../runtime-template/src/main.tsx?raw';
import tplApp from '../../runtime-template/src/App.tsx?raw';
import tplAgent from '../../runtime-template/src/agent.ts?raw';
import tplShell from '../../runtime-template/src/shell.css?raw';
import pkg from '../../package.json';
import type { DesignComponent, DesignTokens, Entity, EvalCase, Identity, Policy, Scenario, Screen, Skill } from '../data/project';
import { IDENTITY_FIELDS } from '../data/project';
import { BASIC_NAMES, CATALOG_ID, catalogDocument, DOMAIN_COMPONENTS, DOMAIN_PROPS } from '../runtime/catalog';
import { entityJson, entityMarkdown, policyMarkdown, pretty, screenSpecMarkdown, skillMarkdown } from './source';
import { tokensCss, tokensJson } from './publish';

export { runtimeCss };

export interface PackageFile { path: string; text: string; /** 솔루션 미리보기와 같은 파일 */ shared?: boolean; role?: string }

/** 런타임으로 나가는 파일. shared 가 true 면 미리보기가 쓰는 파일 그대로다. */
export const RUNTIME_FILES: PackageFile[] = [
  { path: 'runtime/src/runtime/catalog.tsx', text: catalogSrc, shared: true, role: 'A2UI 카탈로그 · 도메인 컴포넌트 8개 구현' },
  { path: 'runtime/src/runtime/Renderer.tsx', text: rendererSrc, shared: true, role: '기준 렌더러(@a2ui/react) · 에이전트 왕복' },
  { path: 'runtime/src/runtime/runtime.css', text: runtimeCss, shared: true, role: '컴포넌트 스타일 · 값은 전부 토큰 변수' },
  { path: 'runtime/src/App.tsx', text: tplApp, role: '셸: 헤더 · 메뉴 · 무대. screens/*.json 을 그린다' },
  { path: 'runtime/src/agent.ts', text: tplAgent, role: '에이전트 연결 자리(액션 → LLM → 메시지)' },
  { path: 'runtime/src/shell.css', text: tplShell, role: '셸 스타일 · 값은 전부 토큰 변수' },
  { path: 'runtime/src/main.tsx', text: tplMain, role: '진입점 · tokens.css · runtime.css 로드' },
  { path: 'runtime/index.html', text: tplIndex, role: 'HTML' },
  { path: 'runtime/vite.config.ts', text: tplVite, role: 'Vite 설정 · 패키지 루트 읽기 허용' },
  { path: 'runtime/tsconfig.json', text: tplTsconfig, role: 'TypeScript 설정' },
];

/** 런타임 package.json. 솔루션과 같은 라이브러리 버전을 고정한다. */
export function runtimePackageJson(name: string, version: string): string {
  const d = pkg.dependencies as Record<string, string>;
  const dd = pkg.devDependencies as Record<string, string>;
  const pick = (src: Record<string, string>, keys: string[]) => Object.fromEntries(keys.filter((k) => src[k]).map((k) => [k, src[k]]));
  return JSON.stringify({
    name: `${slug(name)}-runtime`, private: true, version: version.replace(/^v/, ''), type: 'module',
    scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
    dependencies: pick(d, ['@a2ui/markdown-it', '@a2ui/react', '@a2ui/web_core', 'pretendard', 'react', 'react-dom', 'zod']),
    devDependencies: pick(dd, ['@types/react', '@types/react-dom', '@vitejs/plugin-react', 'typescript', 'vite']),
  }, null, 2);
}

const slug = (s: string) => s.replace(/[^\w가-힣-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'project';

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface PackageInput {
  identity: Identity; version: string; history: { version: string; at: string; changed: string[]; by?: string }[];
  screens: Screen[]; scenarios: Scenario[]; entities: Entity[]; policies: Policy[]; skills: Skill[]; evals: EvalCase[]; tokens: DesignTokens; components: DesignComponent[];
}

export function agentsMd(x: PackageInput): string {
  const id = x.identity;
  const field = (k: keyof Identity) => IDENTITY_FIELDS.find((f) => f.key === k);
  const v = (k: keyof Identity) => { const val = id[k]; return Array.isArray(val) ? val.join(', ') : String(val ?? ''); };
  return [
    `# AGENTS.md — ${id.name} 자산 패키지 ${x.version}`,
    '',
    '이 패키지를 받은 에이전트(사람이든 LLM이든)가 지켜야 할 규칙. 목표는 하나다: **여기서 만든 화면은 솔루션 미리보기와 똑같이 보여야 한다.**',
    '',
    '## 먼저 할 일',
    '```',
    'cd runtime && npm install && npm run dev',
    '```',
    '열리는 사이트가 기준 화면이다. 그 뒤에 무엇을 하든 이 화면과 달라지면 안 된다.',
    '',
    '## 하지 말 것',
    '- `runtime/src/runtime/` 의 파일(catalog.tsx · Renderer.tsx · runtime.css)을 고치거나 다시 쓰지 않는다. 솔루션 미리보기와 같은 파일이고, manifest.json 의 sha256 으로 검증된다.',
    '- 컴포넌트를 새로 만들지 않는다. 화면은 `catalog/catalog.json` 에 있는 컴포넌트로만 조립한다.',
    '- 색 · 간격 · 모서리 · 글자 크기를 숫자로 쓰지 않는다. `tokens/tokens.css` 의 변수만 쓴다. Tailwind 등 다른 스타일 체계를 붙이지 않는다.',
    '- `screens/*.json` 을 손으로 고쳐 화면 코드를 만들지 않는다. 화면은 코드가 아니라 자산에서 생성된다.',
    ...(id.donts ?? []).map((d) => `- 베이스 "하지 않는 것": ${d}`),
    '',
    '## 새 화면이 필요할 때',
    '1. `entities/` 에서 다룰 엔티티를, `skills/` 에서 절차를, `policies/` 에서 규칙을 읽는다.',
    '2. `catalog/catalog.json` 의 컴포넌트로 A2UI v1.0 메시지(`screens/*.json` 과 같은 형식)를 만든다.',
    '3. `runtime/src/agent.ts` 의 `ctx.send(messages)` 로 보내거나, `screens/<ID>.json` 으로 저장해 메뉴에 올린다.',
    '4. `evals/evals.json` 의 시나리오를 돌려 통과를 확인한다.',
    '',
    '## 베이스(이 서비스의 기준)',
    ...(['industry', 'serviceType', 'user', 'roles', 'domains', 'channel', 'locale', 'tone'] as (keyof Identity)[]).map((k) => `- ${field(k)?.label ?? k}: ${v(k)}`),
    '',
    '## 카탈로그',
    `- ID: ${CATALOG_ID}`,
    `- 기본 컴포넌트(${BASIC_NAMES.length}): ${BASIC_NAMES.join(', ')}`,
    `- 도메인 컴포넌트(${DOMAIN_COMPONENTS.length}):`,
    ...DOMAIN_COMPONENTS.map((c) => `  - ${c.name}(${(DOMAIN_PROPS[c.name] ?? []).join(', ')})`),
    '',
    '## 구조',
    '- `screens/<ID>.json` 화면(A2UI 메시지 · 목 데이터 포함) · `screens/<ID>.md` 화면 정의',
    '- `skills/<id>/SKILL.md` 업무 절차 · `policies/<ID>.md` 정책 카드 · `entities/<ID>.md|json` 엔티티',
    '- `catalog/catalog.json` · `tokens/tokens.css|json` · `evals/evals.json` · `ia/sitemap.json`',
    '- `runtime/` 실행기 · `manifest.json` 해시 · `CHANGELOG.md`',
  ].join('\n');
}

export function readmeMd(x: PackageInput): string {
  return [
    `# ${x.identity.name} · 자산 패키지 ${x.version}`,
    '',
    '솔루션에서 만든 기획 · 디자인 자산과, 그걸 그대로 그리는 런타임이다. 화면별 코드는 없다.',
    '',
    '## 바로 보기',
    '```',
    'cd runtime',
    'npm install',
    'npm run dev',
    '```',
    '',
    '## 같은 화면인지 확인',
    '`manifest.json` 의 `runtime.files[].sha256` 이 솔루션 빌드 탭 "런타임"에 적힌 값과 같으면, 미리보기와 같은 코드로 그린 것이다.',
    '',
    '## 에이전트에게 줄 때',
    '`AGENTS.md` 를 먼저 읽게 한다.',
  ].join('\n');
}

/** 패키지에 들어갈 파일 전부(manifest 제외). */
export function buildPackageFiles(x: PackageInput): PackageFile[] {
  const files: PackageFile[] = [];
  const add = (path: string, text: string, role?: string) => files.push({ path, text, role });
  add('README.md', readmeMd(x));
  add('AGENTS.md', agentsMd(x));
  add('CHANGELOG.md', ['# 변경 이력', '', ...x.history.map((h) => `- ${h.version} · ${h.at}${h.by ? ` · ${h.by}` : ''} — ${h.changed.join(', ')}`)].join('\n'));
  for (const s of x.skills) add(`skills/${s.id}/SKILL.md`, skillMarkdown(s, x.scenarios.find((sc) => sc.id === s.scenarioId)));
  for (const p of x.policies) add(`policies/${p.id}.md`, policyMarkdown(p));
  for (const e of x.entities) { add(`entities/${e.id}.md`, entityMarkdown(e, x)); add(`entities/${e.id}.json`, entityJson(e, x)); }
  add('catalog/catalog.json', pretty(catalogDocument()));
  for (const s of x.screens) {
    add(`screens/${s.id}.md`, screenSpecMarkdown(s));
    if (s.a2ui) add(`screens/${s.id}.json`, pretty({ id: s.id, title: s.title, menu: s.menu, roles: s.roles, entities: s.entities, by: s.a2ui.by, at: s.a2ui.at, basis: s.a2ui.basis, messages: s.a2ui.messages }));
  }
  add('tokens/tokens.css', tokensCss(x.tokens));
  add('tokens/tokens.json', tokensJson(x.tokens));
  add('evals/evals.json', pretty(x.evals));
  const menus = [...new Set(x.screens.map((s) => s.menu))];
  add('ia/sitemap.json', pretty(menus.map((menu) => ({ menu, screens: x.screens.filter((s) => s.menu === menu).map((s) => ({ id: s.id, title: s.title, roles: s.roles, hasA2ui: !!s.a2ui })) }))));
  add('runtime/package.json', runtimePackageJson(x.identity.name ?? 'project', x.version));
  // 셸 파일의 자리표시자(__PROJECT_NAME__)만 채운다. 미리보기와 같은 파일(shared)은 손대지 않는다.
  files.push(...RUNTIME_FILES.map((f) => (f.shared ? f : { ...f, text: f.text.replace(/__PROJECT_NAME__/g, x.identity.name ?? 'project') })));
  return files;
}

export async function buildManifest(x: PackageInput, files: PackageFile[]) {
  const runtime = await Promise.all(files.filter((f) => f.path.startsWith('runtime/')).map(async (f) => ({ path: f.path, sha256: await sha256(f.text), sharedWithPreview: !!f.shared })));
  return {
    name: x.identity.name, version: x.version, createdAt: new Date().toISOString(),
    a2ui: { protocolVersion: '1.0', catalogId: CATALOG_ID },
    counts: { screens: x.screens.length, screensWithA2ui: x.screens.filter((s) => s.a2ui).length, skills: x.skills.length, policies: x.policies.length, entities: x.entities.length, evals: x.evals.length, components: x.components.length },
    runtime: { files: runtime, deps: JSON.parse(runtimePackageJson('x', x.version)).dependencies },
  };
}

export function packageFileName(x: PackageInput, draft = false) {
  return `asset-package-${slug(x.identity.name ?? 'project')}-${x.version}${draft ? '-draft' : ''}.zip`;
}

/** zip 을 만들어 브라우저 다운로드로 내려준다. 돌려주는 값은 파일 수와 manifest. */
export async function downloadPackage(x: PackageInput, opts: { draft?: boolean; remainingChecks?: number } = {}) {
  const files = buildPackageFiles(x);
  const manifest = { ...(await buildManifest(x, files)), checks: opts.draft ? { passed: false, remaining: opts.remainingChecks ?? 0, note: '점검이 끝나기 전 뽑은 초안 패키지' } : { passed: true } };
  const all = [...files, { path: 'manifest.json', text: pretty(manifest) }];
  const root = `asset-package-${x.version}/`;
  const zipped = zipSync(Object.fromEntries(all.map((f) => [root + f.path, strToU8(f.text)])), { level: 6 });
  const blob = new Blob([zipped as BlobPart], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = packageFileName(x, !!opts.draft); a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { count: all.length, manifest, bytes: zipped.length };
}
