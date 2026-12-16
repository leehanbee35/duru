import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../components/Layout';
import { AiPanel, Button, InfoBox, PageHead, Pill, SectionHead, Tabs, Tag } from '../components/ui';
import { useProject } from '../store/ProjectContext';
import { DOMAIN_COMPONENTS } from '../a2ui/catalog';

const TOKENS = {
  color: [
    ['color.primary', '--gray-900', '#111113'], ['color.surface', '--gray-0', '#ffffff'], ['color.surface.muted', '--gray-100', '#f0f0f2'],
    ['color.border', '--gray-200', '#e4e4e7'], ['color.text.muted', '--gray-500', '#71717a'], ['color.warn', '--amber-500', '#d97706'],
    ['color.danger', '--red-500', '#dc2626'], ['color.info', '--blue-500', '#2563eb'], ['color.ok', '--green-600', '#16a34a'],
  ],
  space: [['space.1', '4px'], ['space.2', '8px'], ['space.3', '12px'], ['space.4', '16px'], ['space.5', '20px'], ['space.6', '24px'], ['space.8', '32px']],
  radius: [['radius.s', '6px'], ['radius.m', '10px'], ['radius.l', '14px'], ['radius.pill', '999px']],
  type: [['text.xs', '12px'], ['text.s', '13px'], ['text.m', '15px'], ['text.l', '17px'], ['text.xl', '22px'], ['text.2xl', '30px']],
};

const DESIGN_RULES = ['화면을 그리지 않는다. 토큰과 컴포넌트 명세만 작성한다', '기본 요소는 A2UI 기본 카탈로그를 그대로 쓰고 토큰으로만 덮어쓴다', '도메인 컴포넌트의 Variant는 엔티티 상태와 1:1로 맞춘다', '피그마는 원본이 아니라 미리보기. 원본은 공통 원본 저장소'];
const PRIMITIVES = ['Button (default · primary · borderless)', 'TextField', 'CheckBox', 'ChoicePicker (chips)', 'Card', 'Divider', 'Tabs', 'Modal', 'List', 'Row · Column'];
const PATTERNS = ['요약 숫자 영역 (MetricCard ×n)', '필터 한 줄 (FilterBar)', '목록 + 카드 반복', '빈 상태 (EmptyState)', '확인 패널 (ConfirmPanel)', '정책 안내 (Notice)', '권한 없음 · 오류 (공통)'];

export default function DesignPage() {
  const [params] = useSearchParams();
  const { entities } = useProject();
  const [tab, setTab] = useState(params.get('component') ? '도메인 컴포넌트' : '베이스');
  const focus = params.get('component');

  const components = [
    { name: 'ApprovalCard', entity: 'ENT-APPROVAL', variants: ['대기', '승인', '반려', ...(entities.find((e) => e.id === 'ENT-APPROVAL')?.states.some((s) => s.key === 'hold') ? ['보류'] : [])], props: ['title', 'amount', 'requester', 'dueDate', 'status', 'dueSoon', 'needsFinanceReview', 'canDecide', 'canWithdraw'], mismatch: "엔티티 상태 '회수'가 Variant에 없음", figma: '동기화됨 · 12-10' },
    { name: 'MetricCard', entity: 'ENT-APPROVAL', variants: ['기본', '강조'], props: ['label', 'value', 'unit', 'emphasis'], figma: '동기화됨 · 12-10' },
    { name: 'FilterBar', entity: '공통', variants: ['단일 선택'], props: ['label', 'options', 'value', 'action'], figma: '동기화됨 · 12-08' },
    { name: 'EmptyState', entity: '공통', variants: ['기본'], props: ['title', 'description'], figma: '초안' },
    { name: 'ConfirmPanel', entity: '공통', variants: ['기본'], props: ['title', 'description', 'confirmLabel', 'onConfirm', 'onCancel'], figma: '초안' },
    { name: 'Notice', entity: '공통', variants: ['warn', 'info', 'ok'], props: ['text', 'tone'], figma: '초안' },
    { name: 'CustomerSummaryCard', entity: 'ENT-CUSTOMER', variants: ['정상', '휴면'], props: ['name', 'customerNo', 'contractCount', 'lastContact'], figma: '피그마 초안 대기' },
    { name: 'ContractCard', entity: 'ENT-CONTRACT', variants: ['유지', '실효', '해지'], props: ['contractNo', 'product', 'premium', 'expiry'], figma: '피그마 초안 대기' },
  ];
  const inCatalog = new Set(DOMAIN_COMPONENTS.map((c) => c.name));

  return (
    <Workspace
      side={
        <NavGroup
          title="디자인 시스템"
          items={[
            { to: '/design?tab=베이스', label: '베이스' },
            { to: '/design?tab=토큰', label: '토큰' },
            { to: '/design?tab=기본 요소', label: '기본 요소' },
            { to: '/design?tab=업무 공통 패턴', label: '업무 공통 패턴' },
            { to: '/design?tab=도메인 컴포넌트', label: '도메인 컴포넌트' },
          ].map((it) => ({ ...it, to: it.to, label: <span onClick={() => setTab(it.label as string)}>{it.label}</span> }))}
        />
      }
      aside={
        <>
          <AiPanel eyebrow="불일치 경고 · 엔티티 ↔ 컴포넌트" message="엔티티 '결재'의 상태 '회수'가 ApprovalCard Variant에 없어요. 피그마에 Variant를 추가하고 코드 컴포넌트를 다시 생성할까요?" primary="Variant 추가" secondary="나중에" onPrimary={() => undefined} onSecondary={() => undefined} link={{ to: '/plan/entities/ENT-APPROVAL', label: '엔티티 "결재" 열기' }} />
          <h4>피그마 동기화</h4>
          <div className="kv-row"><span>토큰 → Variables</span><span className="v strong">동기화됨</span></div>
          <div className="kv-row"><span>컴포넌트 → Figma</span><span className="v">2건 대기</span></div>
          <div style={{ marginTop: 8 }}><Button>피그마와 동기화</Button></div>
          <h4>A2UI 카탈로그</h4>
          <div className="legend">도메인 컴포넌트 {DOMAIN_COMPONENTS.length}개가 카탈로그에 등록돼 있어요. 에이전트는 이 이름만 써서 화면을 조립합니다. <Link to="/package">자산 패키지에서 보기 →</Link></div>
        </>
      }
    >
      <PageHead title="디자인 워크스페이스" meta="토큰 → 기본 요소 → 업무 공통 패턴 → 도메인 컴포넌트" actions={<><Button>브랜드 가이드에서 추출</Button><Button variant="primary">변경 저장</Button></>} />
      <Tabs items={['베이스', '토큰', '기본 요소', '업무 공통 패턴', '도메인 컴포넌트']} value={tab} onChange={setTab} />

      {tab === '베이스' && (
        <>
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="브랜드 가이드" v="고객 자료 · 수신 (12-08)" />
            <InfoBox k="피그마 파일" v="[고객사] Design System · Variables 연결됨" />
            <InfoBox k="기준 렌더러" v="A2UI v1.0 · @a2ui/react" />
          </div>
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="서체" v="Pretendard (본문 · 제목) · 모노: ui-monospace" />
            <InfoBox k="기준 해상도" v="데스크톱 1440 · 모바일 390" />
            <InfoBox k="토큰 형식" v="W3C DTCG → CSS 변수 · Figma Variables" />
          </div>
          <SectionHead title="디자인 원칙" />
          <div className="panel">
            {DESIGN_RULES.map((r, i) => <div key={r} className="step"><span className="n">{i + 1}</span><span className="t">{r}</span></div>)}
            <p className="hint">여기서 정한 바탕 위에 토큰 → 기본 요소 → 공통 패턴 → 도메인 컴포넌트 순서로 쌓아요.</p>
          </div>
        </>
      )}

      {tab === '토큰' && (
        <>
          <SectionHead title="색상" action={<Tag>W3C DTCG 형식으로 내보내기</Tag>} />
          <div className="token-grid">
            {TOKENS.color.map(([n, v, hex]) => (
              <div key={n} className="token"><div className="swatch" style={{ background: hex }} /><div className="n">{n}</div><div className="v">{v} · {hex}</div></div>
            ))}
          </div>
          <SectionHead title="간격" />
          <div className="token-grid">{TOKENS.space.map(([n, v]) => <div key={n} className="token"><div className="n">{n}</div><div className="v">{v}</div></div>)}</div>
          <SectionHead title="라운드" />
          <div className="token-grid">{TOKENS.radius.map(([n, v]) => <div key={n} className="token"><div className="n">{n}</div><div className="v">{v}</div></div>)}</div>
          <SectionHead title="타이포" />
          <div className="token-grid">{TOKENS.type.map(([n, v]) => <div key={n} className="token"><div className="n">{n}</div><div className="v">{v} · Pretendard</div></div>)}</div>
        </>
      )}

      {tab === '기본 요소' && (
        <>
          <SectionHead title="기본 요소 · A2UI 기본 카탈로그" />
          <div className="panel">
            <div className="chip-row">{PRIMITIVES.map((p) => <Pill key={p}>{p}</Pill>)}</div>
            <p className="hint">기본 요소는 A2UI 기본 카탈로그(v1.0)를 그대로 쓰고, 토큰만 CSS 변수로 덮어씁니다. 따로 그리지 않아요.</p>
          </div>
        </>
      )}

      {tab === '업무 공통 패턴' && (
        <>
          <SectionHead title="업무 공통 패턴" action={<Button>+ 패턴</Button>} />
          <div className="panel">
            {PATTERNS.map((p, i) => <div key={p} className="step"><span className="n">{i + 1}</span><span className="t">{p}</span></div>)}
            <p className="hint">패턴은 "어떤 컴포넌트를 어떤 순서로"의 규칙이에요. 스킬의 화면 조립 단계가 이 패턴 이름을 참조합니다.</p>
          </div>
        </>
      )}

      {tab === '도메인 컴포넌트' && (
        <>
          <SectionHead title="도메인 컴포넌트" action={<Button>피그마 초안 → 코드 · 카탈로그 초안</Button>} />
          <table className="table">
            <thead><tr><th>컴포넌트</th><th>엔티티</th><th>Variant</th><th>프로퍼티</th><th>피그마</th><th>카탈로그</th></tr></thead>
            <tbody>
              {components.map((c) => (
                <tr key={c.name} style={{ background: focus === c.name ? 'var(--gray-50)' : undefined }}>
                  <td style={{ fontWeight: 700 }}>{c.name}{c.mismatch && <div><Tag tone="warn">불일치</Tag> <span className="legend">{c.mismatch}</span></div>}</td>
                  <td>{c.entity}</td>
                  <td>{c.variants.join(' · ')}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{c.props.join(', ')}</td>
                  <td>{c.figma}</td>
                  <td>{inCatalog.has(c.name) ? <Tag tone="ok">등록됨</Tag> : <Tag>대기</Tag>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Workspace>
  );
}
