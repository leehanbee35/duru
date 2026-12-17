import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../components/Layout';
import { Button, PageDetail, PageHead, SectionHead, SourceModal, Tabs, Tag } from '../components/ui';
import { useProject } from '../store/ProjectContext';
import { catalogDocument, DOMAIN_COMPONENTS } from '../a2ui/catalog';
import { entityMarkdown, policyMarkdown, pretty, screenSpecMarkdown, skillMarkdown } from '../a2ui/source';
import { publishChecks, qualityChecks, tokensCss, tokensJson, type QualityGroup } from '../a2ui/publish';

const TABS = ['점검', '토큰', '컴포넌트', '패키지'] as const;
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
  const { dirty, tokens, screens, entities, scenarios, skills, policies, evals, identity } = useProject();
  const checks = useMemo(() => publishChecks({ screens, scenarios, entities, skills, policies, evals, tokens, dirty }), [screens, scenarios, entities, skills, policies, evals, tokens, dirty]);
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
        meta="점검 → 토큰 → 컴포넌트 → 패키지 · 화면은 에이전트가 조립해요"
        actions={<Button variant="primary" disabled={okCount < total} onClick={() => setTab('패키지')}>{okCount < total ? `점검 ${total - okCount}건 남음` : '배포 패키지 만들기'}</Button>}
      />
      <Tabs items={[...TABS]} value={tab} onChange={setTab} />
      {tab === '점검' && <ChecksTab checks={checks} quality={quality} onManual={(key, v) => setManual((m) => ({ ...m, [key]: v }))} />}
      {tab === '토큰' && <TokensTab />}
      {tab === '컴포넌트' && <ComponentsTab />}
      {tab === '패키지' && <PackageTab />}
    </Workspace>
  );
}

function ChecksTab({ checks, quality, onManual }: { checks: ReturnType<typeof publishChecks>; quality: QualityGroup[]; onManual: (key: string, v: boolean) => void }) {
  const groups: QualityGroup[] = [{ group: '자산 완결', items: checks.map((c) => ({ ...c, key: c.label })) }, ...quality];
  return (
    <>
      <div className="legend" style={{ marginBottom: 16 }}>자산에서 계산할 수 있는 건 자동으로 보고, 사람이 봐야 하는 건 체크 칸이에요. 전부 초록이 되면 배포 패키지를 만들 수 있어요.</div>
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
      <div className="legend" style={{ marginBottom: 16 }}>디자인 탭의 컴포넌트가 A2UI 카탈로그 구현(React)으로 나가요. 변형 · 상태 · 프로퍼티는 그대로 props 가 돼요.</div>
      <table className="table">
        <thead><tr><th className="fit">컴포넌트</th><th>props</th><th className="fit">A2UI</th><th className="fit">파일</th></tr></thead>
        <tbody>
          {components.map((c) => {
            const impl = DOMAIN_COMPONENTS.find((d) => d.name === c.name);
            return (
              <tr key={c.name}>
                <td className="fit"><strong>{c.name}</strong></td>
                <td className="legend">{[...c.variants.map((v) => `variant: ${v}`), ...c.states.map((s) => `state: ${s}`), ...c.props].join(' · ') || '—'}</td>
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


function PackageTab() {
  const { version, entities, policies, skills, scenarios, evals, tokens, screens } = useProject();
  const [open, setOpen] = useState<string | null>(null);
  const items = [
    { key: 'skills', name: '스킬', count: skills.length, format: 'SKILL.md (frontmatter + 절차)', to: '/plan/skills', text: skills.map((s) => skillMarkdown(s, scenarios.find((x) => x.id === s.scenarioId))).join('\n\n---\n\n') },
    { key: 'policies', name: '정책 카드', count: policies.length, format: 'Markdown + 의사결정표', to: '/plan/policies', text: policies.map(policyMarkdown).join('\n\n---\n\n') },
    { key: 'screens', name: '화면 (A2UI JSON + 정의)', count: screens.filter((s) => s.a2ui).length, format: 'JSON (A2UI v1.0) + Markdown', to: '/page/screens', text: screens.filter((s) => s.a2ui).map((s) => `// ${s.id} · ${s.title}\n${pretty(s.a2ui!.messages)}\n\n${screenSpecMarkdown(s)}`).join('\n\n---\n\n') },
    { key: 'entities', name: '엔티티', count: entities.length, format: 'Markdown + JSON', to: '/plan/entities', text: entities.map(entityMarkdown).join('\n\n---\n\n') },
    { key: 'catalog', name: 'A2UI 카탈로그', count: DOMAIN_COMPONENTS.length, format: 'catalog.json (A2UI v1.0)', to: '/design?tab=컴포넌트', text: pretty(catalogDocument()) },
    { key: 'components', name: '코드 컴포넌트', count: DOMAIN_COMPONENTS.length, format: 'React (@a2ui/react createComponentImplementation)', to: '/publish?tab=컴포넌트', text: DOMAIN_COMPONENTS.map((c) => `export const ${c.name} = createComponentImplementation(${c.name}Api, …)`).join('\n') },
    { key: 'tokens', name: '디자인 토큰', count: tokens.color.length + tokens.space.length + tokens.radius.length + tokens.type.length, format: 'tokens.css + tokens.json', to: '/publish?tab=토큰', text: `${tokensCss(tokens)}\n\n/* tokens.json */\n${tokensJson(tokens)}` },
    { key: 'evals', name: '평가 시나리오', count: evals.length, format: 'JSON', to: '/plan/evals', text: pretty(evals) },
  ];
  const current = items.find((i) => i.key === open);
  return (
    <>
      <p className="legend" style={{ marginBottom: 20 }}>솔루션은 자산을 만들고, 화면은 고객사 에이전트가 이 패키지에서 조립해요. 화면별 코드는 없어요.</p>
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
