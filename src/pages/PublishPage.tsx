import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../components/Layout';
import { Button, PageDetail, PageHead, SectionHead, SourceModal, Tag } from '../components/ui';
import { useProject } from '../store/ProjectContext';
import { BASIC_NAMES, CATALOG_ID, CATALOG_PROPS, catalogDocument, DOMAIN_COMPONENTS, DOMAIN_PROPS } from '../a2ui/catalog';
import { agentsMd, buildPackageFiles, downloadPackage, packageFileName, RUNTIME_FILES, runtimeCss, sha256, type PackageInput } from '../a2ui/package';
import { entityMarkdown, policyMarkdown, pretty, screenSpecMarkdown, skillMarkdown } from '../a2ui/source';
import { publishChecks, qualityChecks, tokensCss, tokensJson, type QualityGroup } from '../a2ui/publish';

const TABS = ['점검', 'A2UI 카탈로그', '런타임', '토큰', '컴포넌트', '패키지'] as const;
const CATALOG_KEYS = new Set([...BASIC_NAMES, ...DOMAIN_COMPONENTS.map((c) => c.name)]);
const MANUAL_KEY = 'duru:build-manual-checks';
type Tab = (typeof TABS)[number];

/**
 * 빌드: 기획 · 디자인 자산에서 코드와 패키지를 뽑는다. 기획서 · 피그마 · 코딩을 따로 하던 일이 여기서 끝난다.
 * 화면은 여기서 만들지 않는다. 고객사 에이전트가 이 패키지에서 조립한다. 토큰 → CSS, 컴포넌트 → 카탈로그 구현, 전부 → 자산 패키지.
 */
export default function PublishPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = (TABS as readonly string[]).includes(params.get('tab') ?? '') ? (params.get('tab') as Tab) : '점검';
  const setTab = (t: string) => setParams((p) => { p.set('tab', t); return p; });
  const { dirty, tokens, screens, entities, scenarios, skills, policies, evals, identity, components } = useProject();
  const checks = useMemo(() => publishChecks({ screens, scenarios, entities, skills, policies, evals, tokens, dirty, components, catalogKeys: CATALOG_KEYS, runtimeCss }), [screens, scenarios, entities, skills, policies, evals, tokens, dirty, components]);
  const [manual, setManual] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem(MANUAL_KEY) ?? '{}'); } catch { return {}; } });
  useEffect(() => { localStorage.setItem(MANUAL_KEY, JSON.stringify(manual)); }, [manual]);
  const quality = useMemo<QualityGroup[]>(() => qualityChecks({ identity, screens, entities, tokens }).map((g) => ({ ...g, items: g.items.map((i) => (i.manual ? { ...i, ok: !!manual[i.key] } : i)) })), [identity, screens, entities, tokens, manual]);
  const qualityItems = quality.flatMap((g) => g.items);
  const okCount = checks.filter((c) => c.ok).length + qualityItems.filter((c) => c.ok).length;
  const total = checks.length + qualityItems.length;

  return (
    <Workspace
      side={<NavGroup items={TABS.map((t) => ({ to: `/publish?tab=${t}`, label: t === '점검' ? `점검 ${okCount}/${total}` : t, active: tab === t, onClick: () => setTab(t) }))} />}
    >
      <PageHead
        title="빌드 워크스페이스"
        meta="점검 → 토큰 → 컴포넌트 → 패키지 · 화면은 에이전트가 조립합니다"
        actions={<Button variant="primary" disabled={okCount < total} onClick={() => setTab('패키지')}>{okCount < total ? `점검 ${total - okCount}건 남음` : '배포 패키지 만들기'}</Button>}
      />
      {tab === '점검' && <ChecksTab checks={checks} quality={quality} onManual={(key, v) => setManual((m) => ({ ...m, [key]: v }))} />}
      {tab === 'A2UI 카탈로그' && <CatalogTab />}
      {tab === '런타임' && <RuntimeTab />}
      {tab === '토큰' && <TokensTab />}
      {tab === '컴포넌트' && <ComponentsTab />}
      {tab === '패키지' && <PackageTab allOk={okCount === total} remaining={total - okCount} />}
    </Workspace>
  );
}

function ChecksTab({ checks, quality, onManual }: { checks: ReturnType<typeof publishChecks>; quality: QualityGroup[]; onManual: (key: string, v: boolean) => void }) {
  const groups: QualityGroup[] = [{ group: '자산 완결', items: checks.map((c) => ({ ...c, key: c.label })) }, ...quality];
  return (
    <>
      <div className="legend" style={{ marginBottom: 16 }}>자산에서 계산할 수 있는 건 자동으로 보고, 사람이 봐야 하는 건 체크 칸입니다. 전부 초록이 되면 배포 패키지를 만들 수 있습니다.</div>
      {groups.map((g) => (
        <div key={g.group} className="check-group">
          <SectionHead title={<>{g.group} <span className="count">{g.items.filter((i) => i.ok).length}/{g.items.length}</span></>} />
          <div className="check-list">
            {g.items.map((c) => (
              <div key={c.key} className={`check-row${c.ok ? ' ok' : ''}`}>
                {c.manual
                  ? <input type="checkbox" checked={c.ok} onChange={(e) => onManual(c.key, e.target.checked)} aria-label={c.label} />
                  : <span className={`dot ${c.ok ? 'confirmed' : 'agent'}`} title="자동 점검" />}
                <strong>{c.label}</strong>
                <span className="legend">{c.detail}</span>
                {c.manual && <span className="tag">수동</span>}
                {!c.ok && c.to && <Link to={c.to} className="link-btn">{c.manual ? '보러 가기 →' : '고치러 가기 →'}</Link>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function TokensTab() {
  const { tokens } = useProject();
  const [copied, setCopied] = useState<string | null>(null);
  const css = tokensCss(tokens);
  const json = tokensJson(tokens);
  const copy = (label: string, text: string) => { void navigator.clipboard?.writeText(text); setCopied(label); setTimeout(() => setCopied(null), 1200); };
  return (
    <div className="code-grid">
      <div className="panel code-panel">
        <SectionHead title="tokens.css" action={<Button size="sm" onClick={() => copy('css', css)}>{copied === 'css' ? '복사됨' : '복사'}</Button>} />
        <pre>{css}</pre>
      </div>
      <div className="panel code-panel">
        <SectionHead title="tokens.json" action={<Button size="sm" onClick={() => copy('json', json)}>{copied === 'json' ? '복사됨' : '복사'}</Button>} />
        <pre>{json}</pre>
      </div>
    </div>
  );
}

function ComponentsTab() {
  const { components } = useProject();
  return (
    <>
      <div className="legend" style={{ marginBottom: 16 }}>디자인 탭의 컴포넌트가 A2UI 카탈로그 구현(React)으로 나갑니다. 변형 · 상태는 props 값이 되고, props 이름은 카탈로그 스키마가 정합니다.</div>
      <table className="table">
        <thead><tr><th className="fit">컴포넌트</th><th>props</th><th className="fit">A2UI</th><th className="fit">파일</th></tr></thead>
        <tbody>
          {components.map((c) => {
            const impl = DOMAIN_COMPONENTS.find((d) => d.name === c.name);
            return (
              <tr key={c.name}>
                <td className="fit"><strong>{c.name}</strong></td>
                <td className="legend">{[...c.variants.map((v) => `variant: ${v}`), ...c.states.map((s) => `state: ${s}`), ...(CATALOG_PROPS[c.key] ?? [])].join(' · ') || '—'}</td>
                <td className="fit">{impl ? <Tag tone="ok">카탈로그 등록</Tag> : <Tag tone="warn">미구현</Tag>}</td>
                <td className="fit mono">components/react/{c.name}.tsx</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}



/** 고객사 에이전트가 화면을 조립할 때 보는 부품 목록. 기본(A2UI v1.0 표준) + 도메인(우리가 구현). */
function CatalogTab() {
  const { components, screens } = useProject();
  const [open, setOpen] = useState(false);
  const usedBy = (name: string) => screens.filter((s) => s.a2ui && JSON.stringify(s.a2ui.messages).includes(`"component":"${name}"`));
  return (
    <>
      <div className="legend" style={{ marginBottom: 16 }}>화면은 이 목록에 있는 컴포넌트로만 조립됩니다. 여기 없는 건 에이전트가 못 그립니다. 미리보기와 납품 런타임이 같은 catalog.tsx 를 씁니다.</div>
      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="kv-row"><span>카탈로그 ID</span><span className="v mono" style={{ fontSize: 12 }}>{CATALOG_ID}</span></div>
        <div className="kv-row"><span>프로토콜</span><span className="v">A2UI 1.0</span></div>
        <div className="kv-row"><span>구성</span><span className="v">기본 {BASIC_NAMES.length} · 도메인 {DOMAIN_COMPONENTS.length}</span></div>
        <div style={{ marginTop: 8 }}><Button size="sm" view onClick={() => setOpen(true)}>catalog.json 보기</Button></div>
      </div>
      <SectionHead title={<>도메인 컴포넌트 <span className="count">{DOMAIN_COMPONENTS.length}</span></>} />
      <table className="table">
        <thead><tr><th className="fit">코드명</th><th className="fit">디자인 컴포넌트</th><th style={{ width: '32%' }}>props</th><th>쓰는 화면</th></tr></thead>
        <tbody>
          {DOMAIN_COMPONENTS.map((c) => {
            const d = components.find((x) => x.key === c.name);
            const used = usedBy(c.name);
            return (
              <tr key={c.name}>
                <td className="fit"><strong>{c.name}</strong></td>
                <td className="fit">{d ? <Link to={`/design?tab=컴포넌트&cmp=${d.id}`}>{d.name}</Link> : <Tag tone="warn">디자인에 없음</Tag>}</td>
                <td className="mono" style={{ fontSize: 12 }}>{(DOMAIN_PROPS[c.name] ?? []).join(' · ') || '—'}</td>
                <td>{used.length ? <div className="chip-row">{used.map((s) => <span key={s.id} className="pill">{s.title}</span>)}</div> : <span className="legend">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <SectionHead title={<>기본 컴포넌트 <span className="count">{BASIC_NAMES.length}</span></>} />
      <div className="chip-row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {BASIC_NAMES.map((n) => { const used = usedBy(n).length; return <span key={n} className="pill" title={used ? `${used}개 화면에서 사용` : '아직 안 씀'}>{n}{used ? <span className="count" style={{ marginLeft: 4 }}>{used}</span> : null}</span>; })}
      </div>
      <SourceModal title="catalog.json" open={open} onClose={() => setOpen(false)} sources={[{ label: 'catalog.json (A2UI v1.0)', text: pretty(catalogDocument()) }]} />
    </>
  );
}

/** 납품 런타임. 미리보기와 같은 파일이 그대로 나간다는 걸 해시로 보여준다. */
function RuntimeTab() {
  const { identity, version, history, screens, scenarios, entities, policies, skills, evals, tokens, components } = useProject();
  const input: PackageInput = { identity, version, history, screens, scenarios, entities, policies, skills, evals, tokens, components };
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<'agents' | string | null>(null);
  useEffect(() => { let alive = true; void Promise.all(RUNTIME_FILES.map(async (f) => [f.path, await sha256(f.text)] as const)).then((e) => { if (alive) setHashes(Object.fromEntries(e)); }); return () => { alive = false; }; }, []);
  const file = RUNTIME_FILES.find((f) => f.path === open);
  return (
    <>
      <div className="legend" style={{ marginBottom: 16 }}>패키지에 들어가는 실행기입니다. 받은 쪽에서 <code>cd runtime && npm install && npm run dev</code> 하면 미리보기와 같은 화면이 뜹니다. "미리보기와 동일" 표시가 붙은 파일은 지금 이 솔루션의 미리보기가 쓰는 파일 그대로입니다.</div>
      <table className="table">
        <thead><tr><th>파일</th><th>역할</th><th className="fit">줄</th><th className="fit">sha-256</th><th className="fit"></th></tr></thead>
        <tbody>
          {RUNTIME_FILES.map((f) => (
            <tr key={f.path}>
              <td className="mono" style={{ fontSize: 12 }}>{f.path}{f.shared && <Tag tone="ok">미리보기와 동일</Tag>}</td>
              <td className="legend">{f.role}</td>
              <td className="fit">{f.text.split('\n').length}</td>
              <td className="fit mono" style={{ fontSize: 12 }} title={hashes[f.path]}>{hashes[f.path]?.slice(0, 12) ?? '…'}</td>
              <td className="fit"><Button size="sm" view onClick={() => setOpen(f.path)}>보기</Button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="panel-grid c2" style={{ marginTop: 20 }}>
        <div className="panel">
          <SectionHead title="AGENTS.md" action={<Button size="sm" view onClick={() => setOpen('agents')}>보기</Button>} />
          <div className="legend">패키지를 받은 에이전트가 지킬 규칙. 런타임 파일 수정 금지 · 카탈로그 밖 컴포넌트 금지 · 토큰 변수만 사용 · 베이스의 "하지 않는 것". 베이스가 바뀌면 같이 바뀝니다.</div>
        </div>
        <div className="panel">
          <SectionHead title="같은 화면이 되는 조건" />
          <ul className="legend" style={{ display: 'grid', gap: 6 }}>
            <li>렌더러 · 카탈로그 · 컴포넌트 CSS가 같은 파일 (위 해시)</li>
            <li>tokens.css 가 같은 생성기에서 나옴 (미리보기도 이 값을 주입)</li>
            <li>@a2ui/react · web_core 버전 고정 (runtime/package.json)</li>
            <li>화면은 screens/*.json 을 그대로 그림 · 화면별 코드 없음</li>
          </ul>
        </div>
      </div>
      <SourceModal title={open === 'agents' ? 'AGENTS.md' : (open ?? '')} open={!!open} onClose={() => setOpen(null)} sources={open === 'agents' ? [{ label: 'AGENTS.md', text: agentsMd(input) }] : file ? [{ label: file.path, text: file.text }] : []} />
    </>
  );
}

function PackageTab({ allOk, remaining }: { allOk: boolean; remaining: number }) {
  const { version, entities, policies, skills, scenarios, evals, tokens, screens, identity, history, components } = useProject();
  const input: PackageInput = { identity, version, history, screens, scenarios, entities, policies, skills, evals, tokens, components };
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ at: string; count: number; kb: number } | null>(null);
  const download = async () => {
    setBusy(true);
    try { const r = await downloadPackage(input, { draft: !allOk, remainingChecks: remaining }); setLast({ at: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }), count: r.count, kb: Math.round(r.bytes / 1024) }); } finally { setBusy(false); }
  };
  const fileCount = buildPackageFiles(input).length + 1;
  const [open, setOpen] = useState<string | null>(null);
  const items = [
    { key: 'skills', name: '스킬', count: skills.length, format: 'SKILL.md (frontmatter + 절차)', to: '/plan/skills', text: skills.map((s) => skillMarkdown(s, scenarios.find((x) => x.id === s.scenarioId))).join('\n\n---\n\n') },
    { key: 'policies', name: '정책 카드', count: policies.length, format: 'Markdown + 의사결정표', to: '/plan/policies', text: policies.map(policyMarkdown).join('\n\n---\n\n') },
    { key: 'screens', name: '조립 결과 (A2UI JSON)', count: screens.filter((s) => s.a2ui).length, format: 'JSON (A2UI v1.0) + Markdown', to: '/plan/scenarios', text: screens.filter((s) => s.a2ui).map((s) => `// ${s.id} · ${s.title}\n${pretty(s.a2ui!.messages)}\n\n${screenSpecMarkdown(s)}`).join('\n\n---\n\n') },
    { key: 'entities', name: '엔티티', count: entities.length, format: 'Markdown + JSON', to: '/plan/entities', text: entities.map((e) => entityMarkdown(e, { scenarios, skills, policies })).join('\n\n---\n\n') },
    { key: 'catalog', name: 'A2UI 카탈로그', count: DOMAIN_COMPONENTS.length, format: 'catalog.json (A2UI v1.0)', to: '/design?tab=컴포넌트', text: pretty(catalogDocument()) },
    { key: 'components', name: '코드 컴포넌트', count: DOMAIN_COMPONENTS.length, format: 'React (@a2ui/react createComponentImplementation)', to: '/publish?tab=컴포넌트', text: DOMAIN_COMPONENTS.map((c) => `export const ${c.name} = createComponentImplementation(${c.name}Api, …)`).join('\n') },
    { key: 'tokens', name: '디자인 토큰', count: tokens.color.length + tokens.space.length + tokens.radius.length + tokens.type.length, format: 'tokens.css + tokens.json', to: '/publish?tab=토큰', text: `${tokensCss(tokens)}\n\n/* tokens.json */\n${tokensJson(tokens)}` },
    { key: 'evals', name: '평가 시나리오', count: evals.length, format: 'JSON', to: '/plan/evals', text: pretty(evals) },
    { key: 'runtime', name: '런타임 (실행기)', count: RUNTIME_FILES.length + 1, format: 'Vite + @a2ui/react · 미리보기와 같은 파일', to: '/publish?tab=런타임', text: RUNTIME_FILES.map((f) => `// ${f.path}\n${f.text}`).join('\n\n') },
    { key: 'agents', name: 'AGENTS.md · README', count: 2, format: 'Markdown', to: '/publish?tab=런타임', text: agentsMd(input) },
  ];
  const current = items.find((i) => i.key === open);
  return (
    <>
      <p className="legend" style={{ marginBottom: 16 }}>솔루션은 자산을 만들고, 화면은 고객사 에이전트가 이 패키지에서 조립합니다. 화면별 코드는 없습니다. 런타임이 같이 들어가서 받자마자 미리보기와 같은 화면이 뜹니다.</p>
      <div className="panel" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
        <Button variant={allOk ? 'primary' : 'default'} disabled={busy} onClick={() => void download()} title={packageFileName(input, !allOk)}>{busy ? '만드는 중…' : allOk ? '패키지 내려받기 (.zip)' : '초안 패키지 내려받기 (.zip)'}</Button>
        <span className="legend">{allOk ? `${packageFileName(input)} · 파일 ${fileCount}개` : <>점검 <Link to="/publish?tab=점검">{remaining}건</Link>이 아직 빨간 상태입니다. 지금 받으면 파일명에 -draft 가 붙고 manifest 에 미완료로 기록됩니다. · 파일 {fileCount}개</>}{last && ` · 마지막 ${last.at} · ${last.count}개 · ${last.kb} KB`}</span>
      </div>
      <table className="table">
        <thead><tr><th>자산</th><th className="fit">수량</th><th className="fit">형식</th><th className="fit">상태</th><th className="fit"></th></tr></thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.key}>
              <td style={{ fontWeight: 700 }}><Link to={it.to}>{it.name}</Link></td>
              <td className="fit">{it.count}</td>
              <td className="mono fit" style={{ fontSize: 12 }}>{it.format}</td>
              <td className="fit"><Tag tone="ok">생성 가능</Tag></td>
              <td className="fit"><Button size="sm" view onClick={() => setOpen(it.key)}>내용 보기</Button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <SectionHead title="패키지 구조" />
      <div className="panel">
        <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.6 }}>{`asset-package-${version}/
├── skills/            approval-status-summary/SKILL.md …
├── policies/          POL-APPROVAL-001.md … (+ decision-table.json)
├── entities/          ENT-APPROVAL.md, ENT-APPROVAL.json …
├── catalog/           catalog.json  (A2UI v1.0 · 기본 + 도메인 컴포넌트)
├── components/        react/ApprovalCard.tsx … (카탈로그 구현)
├── screens/           SCR-APV-001.json, SCR-APV-001.md … (A2UI 화면 · 코드 아님)
├── tokens/            tokens.css, tokens.json
├── evals/             evals.json
├── ia/                sitemap.json
├── runtime/           실행기 · src/runtime/{catalog.tsx, Renderer.tsx, runtime.css} = 미리보기와 같은 파일
├── AGENTS.md          에이전트 규칙 · README.md 실행 방법
├── manifest.json      런타임 파일 sha-256 · 수량 · 라이브러리 버전
└── CHANGELOG.md`}</pre>
      </div>

      <SourceModal title={`자산 · ${current?.name ?? ''}`} open={!!current} onClose={() => setOpen(null)} sources={current ? [{ label: current.format, text: current.text }] : []} />
      <PageDetail>
        <h4>공급 대상</h4>
        <div>고객사 에이전트 · 실행 · 화면 생성</div>
        <h4>납품 전 확인</h4>
        <div className="kv-row"><span>평가 시나리오 통과</span><span className="v">{evals.filter((e) => e.result === '통과').length} / {evals.length}</span></div>
        <div className="kv-row"><span>고객 합의</span><span className="v">{scenarios.filter((s) => s.status === '합의됨').length} / {scenarios.length} 시나리오</span></div>
      </PageDetail>
    </>
  );
}
