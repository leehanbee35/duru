import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PagePlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, ConfirmControl, Field, FieldSelect, ItemStrip, KvRow, PageDetail, PageHead, SectionHead, SourceModal, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import { screenSpecMarkdown, pretty } from '../../a2ui/source';
import type { Screen } from '../../data/project';


export default function ScreenDefPage() {
  const { id } = useParams();
  const { 
    
    screens, scenarios, resolved, resolveSuggestion, updateScreen, identity, setPreviewCase, setPreviewScreen, confirmItem, agentBusy, composeScreens } = useProject();
  const MENUS = identity.domains;
  const [showSource, setShowSource] = useState(false);
  const [showSpec, setShowSpec] = useState(false);

  const screen = screens.find((s) => s.id === id);
  // 결재함은 전용 케이스, 그 외 화면은 같은 영역의 첫 시나리오로 미리보기
  const previewId = id === 'SCR-APV-001' ? 'EV-01' : (scenarios.find((s) => s.domain === screen?.menu)?.id ?? null);
  useEffect(() => { setPreviewCase(previewId); }, [previewId, setPreviewCase]);
  // 이 페이지에서는 보고 있는 화면 그대로를 미리보기에 그린다 (시나리오로 고른 화면이 아니라)
  useEffect(() => { setPreviewScreen(id ?? null); return () => setPreviewScreen(null); }, [id, setPreviewScreen]);

  if (!id) return <Navigate to={`/page/screens/${screens[0].id}`} replace />;
  if (!screen) return <Navigate to="/page/screens" replace />;

  const patch = (fn: (x: Screen) => Screen) => updateScreen(screen.id, fn);
  const setSection = (i: number, key: 'name' | 'component' | 'desc', v: string) => patch((x) => ({ ...x, sections: x.sections.map((sec, j) => (j === i ? { ...sec, [key]: v } : sec)) }));
  const setEvent = (i: number, key: 'element' | 'event' | 'result' | 'policy', v: string) => patch((x) => ({ ...x, events: x.events.map((ev, j) => (j === i ? { ...ev, [key]: v } : ev)) }));
  const sugId = `${screen.id}-common-states`;
  const a2ui = screen.a2ui;

  
  return (
    <Workspace
      side={<PagePlanSide />}
    >
      {MENUS.map((m) => (
        <ItemStrip key={m} title={m} items={screens.filter((s) => s.menu === m && s.status !== 'none').map((s) => ({ to: `/page/screens/${s.id}`, label: <><StatusDot review={s.review} /> {s.title}</>, sub: s.id }))} />
      ))}
      <PageHead
        eyebrow={`${screen.id} · ${screen.menu} > ${screen.title} · 엔티티: ${screen.entities.join(', ')}`}
        title={<><Field size="title" value={screen.title} onChange={(v) => patch((x) => ({ ...x, title: v }))} /><ConfirmControl review={screen.review} onConfirm={() => confirmItem('screen', screen.id)} /></>}
        actions={<><Button view onClick={() => setShowSpec(true)}>화면설계서로 보기</Button><Button view onClick={() => setShowSource(true)}>A2UI 원본</Button><Button variant="primary" disabled={agentBusy} onClick={() => composeScreens([screen.id])}>{agentBusy ? '만드는 중…' : a2ui ? 'AI로 다시 만들기' : 'AI로 화면 만들기'}</Button></>}
      />

      <div className="edit-grid">
        <label>목적<Field value={screen.purpose} onChange={(v) => patch((x) => ({ ...x, purpose: v }))} placeholder="이 화면이 하는 일" /></label>
        <label>진입 · 이동<Field value={screen.entry} onChange={(v) => patch((x) => ({ ...x, entry: v }))} placeholder="어디서 들어오고 어디로 가나" /></label>
        <label>기본값<Field value={screen.defaults} onChange={(v) => patch((x) => ({ ...x, defaults: v }))} placeholder="처음 열렸을 때의 필터 · 정렬" /></label>
      </div>

      <SectionHead title="영역 구성" action={<Button onClick={() => patch((x) => ({ ...x, sections: [...x.sections, { name: '', component: '', desc: '' }] }))}>+ 영역</Button>} />
      {screen.sections.map((sec, i) => (
        <div key={i} className="edit-row">
          <span className="grip fixed">⋮⋮</span>
          <Field width={140} value={sec.name} onChange={(v) => setSection(i, 'name', v)} placeholder="영역 이름" />
          <Field width={180} mono value={sec.component} onChange={(v) => setSection(i, 'component', v)} placeholder="컴포넌트" />
          <Field value={sec.desc} onChange={(v) => setSection(i, 'desc', v)} placeholder="설명" />
          <button type="button" className="row-del fixed" aria-label="삭제" onClick={() => patch((x) => ({ ...x, sections: x.sections.filter((_, j) => j !== i) }))}>×</button>
        </div>
      ))}

      <SectionHead title="이벤트" action={<Button onClick={() => patch((x) => ({ ...x, events: [...x.events, { element: '', event: '', result: '' }] }))}>+ 이벤트</Button>} />
      <div className="table-scroll"><table className="table">
        <thead><tr><th className="fit">요소</th><th className="fit">이벤트</th><th>결과</th><th className="fit">정책</th><th className="fit"></th></tr></thead>
        <tbody>
          {screen.events.map((e, i) => (
            <tr key={i}>
              <td className="fit"><Field value={e.element} onChange={(v) => setEvent(i, 'element', v)} /></td>
              <td className="fit"><Field value={e.event} onChange={(v) => setEvent(i, 'event', v)} /></td>
              <td><Field value={e.result} onChange={(v) => setEvent(i, 'result', v)} /></td>
              <td className="fit">
                <Field mono value={e.policy ?? ''} onChange={(v) => setEvent(i, 'policy', v)} placeholder="POL-…" />
                {e.policy && <Link to={`/plan/policies/${e.policy}`} title="정책 열기">↗</Link>}
              </td>
              <td className="fit"><button type="button" className="row-del" aria-label="삭제" onClick={() => patch((x) => ({ ...x, events: x.events.filter((_, j) => j !== i) }))}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>

      <SectionHead title="상태별 화면" action={<Button onClick={() => patch((x) => ({ ...x, states: [...x.states, { label: '', status: '미정의' }] }))}>+ 상태</Button>} />
      <div className="state-chips">
        {screen.states.map((st, i) => {
          const status = resolved[sugId] === '추가' && st.status === '미정의' ? '공통 패턴' : st.status;
          return (
            <span key={i} className={`state-chip edit${status === '정의됨' ? ' done' : status === '미정의' ? ' todo' : ''}`}>
              <Field size="sm" width={110} value={st.label} onChange={(v) => patch((x) => ({ ...x, states: x.states.map((y, j) => (j === i ? { ...y, label: v } : y)) }))} placeholder="상태" />
              <FieldSelect value={status} options={['정의됨', '공통 패턴', '미정의']} onChange={(v) => patch((x) => ({ ...x, states: x.states.map((y, j) => (j === i ? { ...y, status: v } : y)) }))} />
              <button type="button" className="row-del" aria-label="삭제" onClick={() => patch((x) => ({ ...x, states: x.states.filter((_, j) => j !== i) }))}>×</button>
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
          { label: 'A2UI 메시지 (v1.0)', text: a2ui ? pretty(a2ui.messages) : '// 아직 화면이 없습니다.\n// "AI로 화면 만들기"를 누르면 에이전트가 영역 구성 · 엔티티 · 스킬 · 정책을 읽고 A2UI 메시지를 씁니다.' },
          { label: '화면 정의 (Markdown)', text: screenSpecMarkdown(screen) },
        ]}
      />
      <PageDetail>
        <h4>와이어프레임</h4>
        <div className="legend">{a2ui ? `우측 라이브 미리보기가 이 화면의 A2UI JSON을 그린 것입니다 · ${a2ui.by} 작성 · ${a2ui.at}` : '아직 화면 JSON이 없습니다. "AI로 화면 만들기"를 누르면 에이전트가 영역 구성 · 엔티티 · 스킬을 읽고 씁니다.'}</div>

        <h4>생성 단계</h4>
        <KvRow k="1. 와이어프레임" v={screen.outputs.wireframe} strong={screen.outputs.wireframe === '생성됨'} />
        <div className="kv-row"><span>2. 디자인 시안</span><Button variant="primary" size="sm">생성</Button></div>
        <KvRow k="3. 퍼블리싱 코드" v="시안 확정 후" />

        <div style={{ marginTop: 20 }}>
          <AiPanel
            eyebrow="AI 점검"
            message="'권한 없음'과 '오류' 화면이 정의되지 않았습니다. 공통 패턴으로 채우시겠습니까?"
            primary="공통 패턴 적용"
            secondary="직접 정의"
            resolved={resolved[sugId]}
            onPrimary={() => resolveSuggestion(sugId, '추가')}
            onSecondary={() => resolveSuggestion(sugId, '무시')}
          />
        </div>
      </PageDetail>
    </Workspace>
  );
}
