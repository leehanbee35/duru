import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { NavGroup, Workspace } from '../../components/Layout';
import { AiPanel, Button, InfoBox, KvRow, PageHead, Pill, SectionHead, SourceModal } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import { screenSpecMarkdown, pretty } from '../../a2ui/source';
import { A2uiPreview } from '../../a2ui/A2uiPreview';
import { buildInboxMessages, SAMPLE_APPROVALS } from '../../a2ui/messages';
import type { Domain } from '../../data/project';

const MENUS: Domain[] = ['결재', '고객', '계약'];

export default function ScreenDefPage() {
  const { id } = useParams();
  const { screens, resolved, resolveSuggestion } = useProject();
  const [showSource, setShowSource] = useState(false);
  const [showSpec, setShowSpec] = useState(false);

  const screen = screens.find((s) => s.id === id);
  const messages = useMemo(
    () => buildInboxMessages({ surfaceId: `screen-${id}`, role: '승인권자', items: SAMPLE_APPROVALS.slice(0, 5) }),
    [id],
  );

  if (!id) return <Navigate to={`/page/screens/${screens[0].id}`} replace />;
  if (!screen) return <Navigate to="/page/screens" replace />;

  const sugId = `${screen.id}-common-states`;
  const isInbox = screen.id === 'SCR-APV-001';

  return (
    <Workspace
      side={
        <>
          {MENUS.map((m) => (
            <NavGroup
              key={m}
              title={m === '결재' ? '화면 정의 · 결재' : m}
              items={screens.filter((s) => s.menu === m && s.status !== 'none').map((s) => ({ to: `/page/screens/${s.id}`, label: s.title, subLabel: s.id }))}
            />
          ))}
        </>
      }
      aside={
        <>
          <h4>와이어프레임 · 화면 정의에서 자동 생성</h4>
          <div className="mini-screen">
            <div className="mini-screen-inner">
              {isInbox ? (
                <A2uiPreview messages={messages} compact />
              ) : (
                <div className="wire-skeleton">
                  <div className="row3"><div className="blk" /><div className="blk" /><div className="blk" /></div>
                  <div className="bar" />
                  {screen.sections.map((s) => <div key={s.name} className="blk tall" />)}
                </div>
              )}
            </div>
          </div>

          <h4>생성 단계</h4>
          <KvRow k="1. 와이어프레임" v={screen.outputs.wireframe} strong={screen.outputs.wireframe === '생성됨'} />
          <div className="kv-row"><span>2. 디자인 시안</span><Button variant="primary" size="sm">생성</Button></div>
          <KvRow k="3. 퍼블리싱 코드" v="시안 확정 후" />

          <div style={{ marginTop: 20 }}>
            <AiPanel
              eyebrow="AI 점검"
              message="'권한 없음'과 '오류' 화면이 정의되지 않았어요. 공통 패턴으로 채울까요?"
              primary="공통 패턴 적용"
              secondary="직접 정의"
              resolved={resolved[sugId]}
              onPrimary={() => resolveSuggestion(sugId, '추가')}
              onSecondary={() => resolveSuggestion(sugId, '무시')}
            />
          </div>
        </>
      }
    >
      <PageHead
        eyebrow={`${screen.id} · ${screen.menu} > ${screen.title} · 엔티티: ${screen.entities.join(', ')}`}
        title={screen.title}
        actions={<><Button onClick={() => setShowSpec(true)}>화면설계서로 보기</Button><Button onClick={() => setShowSource(true)}>A2UI 원본</Button><Button variant="primary">변경 저장</Button></>}
      />

      <div className="panel-grid c3" style={{ marginBottom: 24 }}>
        <InfoBox k="목적" v={screen.purpose || '—'} />
        <InfoBox k="진입 · 이동" v={screen.entry || '—'} />
        <InfoBox k="기본값" v={screen.defaults || '—'} />
      </div>

      <SectionHead title="영역 구성" action={<Button>+ 영역</Button>} />
      {screen.sections.map((s) => (
        <div key={s.name} className="area-row">
          <span className="grip">⋮⋮</span>
          <span className="n">{s.name}</span>
          <Pill>{s.component}</Pill>
          <span className="d">{s.desc}</span>
        </div>
      ))}

      <SectionHead title="이벤트" />
      <table className="table">
        <thead><tr><th>요소</th><th>이벤트</th><th>결과</th><th>정책</th></tr></thead>
        <tbody>
          {screen.events.map((e, i) => (
            <tr key={i}>
              <td>{e.element}</td>
              <td>{e.event}</td>
              <td>{e.result}</td>
              <td>{e.policy ? <Link to={`/plan/policies/${e.policy}`}>{e.policy}</Link> : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <SectionHead title="상태별 화면" />
      <div className="state-chips">
        {screen.states.map((s) => {
          const status = resolved[sugId] === '추가' && s.status === '미정의' ? '공통 패턴' : s.status;
          return (
            <span key={s.label} className={`state-chip${status === '정의됨' ? ' done' : status === '미정의' ? ' todo' : ''}`}>
              {s.label} · {status}
            </span>
          );
        })}
      </div>

      <SourceModal title={`화면설계서 · ${screen.title}`} open={showSpec} onClose={() => setShowSpec(false)} sources={[{ label: '화면 정의 (Markdown)', text: screenSpecMarkdown(screen) }]} />
      <SourceModal
        title={`A2UI 원본 · ${screen.title}`}
        open={showSource}
        onClose={() => setShowSource(false)}
        sources={[
          { label: 'A2UI 메시지 (v1.0)', text: isInbox ? pretty(messages) : '// 이 화면은 아직 A2UI 조립 규칙이 정의되지 않았어요.\n// 영역 구성과 이벤트를 채우면 자동 생성됩니다.' },
          { label: '화면 정의 (Markdown)', text: screenSpecMarkdown(screen) },
        ]}
      />
    </Workspace>
  );
}
