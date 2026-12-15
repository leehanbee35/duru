import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NavGroup, Workspace } from '../components/Layout';
import { Button, PageHead, SectionHead, SourceModal, Tag } from '../components/ui';
import { useProject } from '../store/ProjectContext';
import { catalogDocument, DOMAIN_COMPONENTS } from '../a2ui/catalog';
import { entityMarkdown, policyMarkdown, pretty, skillMarkdown } from '../a2ui/source';

export default function PackagePage() {
  const { version, entities, policies, skills, scenarios, evals } = useProject();
  const [open, setOpen] = useState<string | null>(null);

  const items = [
    { key: 'skills', name: '스킬', count: skills.length, format: 'SKILL.md (frontmatter + 절차)', to: '/plan/skills', text: skills.map((s) => skillMarkdown(s, scenarios.find((x) => x.id === s.scenarioId))).join('\n\n---\n\n') },
    { key: 'policies', name: '정책 카드', count: policies.length, format: 'Markdown + 의사결정표', to: '/plan/policies', text: policies.map(policyMarkdown).join('\n\n---\n\n') },
    { key: 'entities', name: '엔티티', count: entities.length, format: 'Markdown + JSON', to: '/plan/entities', text: entities.map(entityMarkdown).join('\n\n---\n\n') },
    { key: 'catalog', name: 'A2UI 카탈로그', count: DOMAIN_COMPONENTS.length, format: 'catalog.json (A2UI v1.0)', to: '/design?tab=도메인 컴포넌트', text: pretty(catalogDocument()) },
    { key: 'components', name: '코드 컴포넌트', count: DOMAIN_COMPONENTS.length, format: 'React (@a2ui/react createComponentImplementation)', to: '/design', text: DOMAIN_COMPONENTS.map((c) => `export const ${c.name} = createComponentImplementation(${c.name}Api, …)`).join('\n') },
    { key: 'evals', name: '평가 시나리오', count: evals.length, format: 'JSON', to: '/plan/evals', text: pretty(evals) },
  ];
  const current = items.find((i) => i.key === open);

  return (
    <Workspace
      side={<NavGroup title="자산 패키지" items={[{ to: '/package', label: `${version} · 현재` }]} />}
      aside={
        <>
          <h4>공급 대상</h4>
          <div>고객사 에이전트 · 실행 · 화면 생성</div>
          <h4>변경 내역 (v0.2 → {version})</h4>
          <div className="legend">
            <div>· 엔티티 결재: 마감일 규칙 추가</div>
            <div>· POL-APPROVAL-001: 기준 금액 변경 (v1.2)</div>
            <div>· ApprovalCard: dueSoon, needsFinanceReview 프로퍼티 추가</div>
          </div>
          <h4>납품 전 확인</h4>
          <div className="kv-row"><span>평가 시나리오 통과</span><span className="v">{evals.filter((e) => e.result === '통과').length} / {evals.length}</span></div>
          <div className="kv-row"><span>고객 합의</span><span className="v">{scenarios.filter((s) => s.status === '합의됨').length} / {scenarios.length} 시나리오</span></div>
          <div className="kv-row"><span>컴포넌트 불일치</span><span className="v strong">1건</span></div>
        </>
      }
    >
      <PageHead title="자산 패키지" meta={`${version} · 표준 형식으로 공급`} actions={<><Button>버전 태깅</Button><Button variant="primary">패키지 생성</Button></>} />
      <p className="legend" style={{ marginBottom: 20 }}>솔루션은 자산을 만들고, 실행은 고객사 에이전트가 합니다. 이 패키지가 에이전트에게 주는 전부예요.</p>

      <table className="table">
        <thead><tr><th>자산</th><th>수량</th><th>형식</th><th>상태</th><th></th></tr></thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.key}>
              <td style={{ fontWeight: 700 }}><Link to={it.to}>{it.name}</Link></td>
              <td>{it.count}</td>
              <td className="mono" style={{ fontSize: 13 }}>{it.format}</td>
              <td><Tag tone="ok">생성 가능</Tag></td>
              <td><Button size="sm" onClick={() => setOpen(it.key)}>내용 보기</Button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <SectionHead title="패키지 구조" />
      <div className="panel">
        <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.6 }}>{`asset-package-${version}/
├── skills/            approval-status-summary/SKILL.md …
├── policies/          POL-APPROVAL-001.md … (+ decision-table.json)
├── entities/          ENT-APPROVAL.md, ENT-APPROVAL.json …
├── catalog/           catalog.json  (A2UI v1.0 · 기본 + 도메인 컴포넌트)
├── components/        react/ApprovalCard.tsx … (카탈로그 구현)
├── tokens/            tokens.json (W3C DTCG)
├── evals/             evals.json
└── CHANGELOG.md`}</pre>
      </div>

      <SourceModal title={`자산 · ${current?.name ?? ''}`} open={!!current} onClose={() => setOpen(null)} sources={current ? [{ label: current.format, text: current.text }] : []} />
    </Workspace>
  );
}
