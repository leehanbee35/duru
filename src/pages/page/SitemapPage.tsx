import { useState } from 'react';
import { PagePlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, Field, FieldSelect, KvRow, LinkList, PageDetail, PageHead, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';

export default function SitemapPage() {
  const { screens, entities, policies, resolved, resolveSuggestion, updateScreen, identity } = useProject();
  const MENUS = identity.domains; // 메뉴는 베이스의 핵심 업무 영역
  const [selectedId, setSelectedId] = useState(screens[0].id);
  const selected = screens.find((s) => s.id === selectedId) ?? screens[0];
  const done = screens.filter((s) => s.status === 'done').length;
  const sugId = 'sitemap-history';

  return (
    <Workspace
      side={<PagePlanSide />}
    >
      <PageHead
        title="IA · 사이트맵"
        meta={`${identity.channel} · 메뉴 ${MENUS.length} · 페이지 ${screens.length} · 정의 완료 ${done}`}
        actions={<><Button>기존 메뉴에서 추출</Button><Button variant="primary">+ 페이지</Button></>}
      />
      <p className="legend" style={{ marginBottom: 20 }}>굵은 테두리 = 정의 완료 · 얇은 테두리 = 작성 중 · 점선 = 미작성</p>

      <div className="tree-root">
        <div className="flow-node"><div className="k">홈</div></div>
        <div className="stem" />
        <div className="bar" />
      </div>

      <div className="board">
        {MENUS.map((m) => (
          <div key={m} className="board-col centered">
            <h3>{m}</h3>
            {screens.filter((s) => s.menu === m).map((s) => (
              <button
                key={s.id}
                type="button"
                className={['node-card', s.status === 'none' ? 'dashed' : s.status === 'wip' ? 'thin' : '', s.id === selected.id ? 'selected' : ''].filter(Boolean).join(' ')}
                onClick={() => setSelectedId(s.id)}
              >
                <div className="t"><StatusDot review={s.review} /> {s.title}</div>
                <div className="s">{s.id} · {s.entities.join(', ')}</div>
              </button>
            ))}
          </div>
        ))}
      </div>
      <PageDetail>
        <h4>선택한 페이지 · {selected.id}</h4>
        <Field size="title" value={selected.title} onChange={(v) => updateScreen(selected.id, (sc) => ({ ...sc, title: v }))} />
        <div className="edit-row" style={{ marginTop: 8 }}>
          <span className="fixed legend">{selected.menu} &gt;</span>
          <FieldSelect value={selected.status === 'done' ? '화면 정의 완료' : selected.status === 'wip' ? '작성 중' : '미작성'} options={['화면 정의 완료', '작성 중', '미작성']} onChange={(v) => updateScreen(selected.id, (sc) => ({ ...sc, status: v === '화면 정의 완료' ? 'done' : v === '작성 중' ? 'wip' : 'none' }))} />
        </div>

        <h4>연결</h4>
        <LinkList
          items={[
            ...selected.entities.map((n) => ({ to: `/plan/entities/${entities.find((e) => e.name === n)?.id ?? ''}`, label: `엔티티 · ${n}` })),
            { to: '/plan/permissions', label: `권한 · ${selected.roles.join(', ') || '미정'}` },
            ...selected.policies.map((p) => ({ to: `/plan/policies/${p}`, label: `정책 · ${p} ${policies.find((x) => x.id === p)?.title ?? ''}` })),
          ]}
        />

        <h4>산출물</h4>
        <KvRow k="와이어프레임" v={selected.outputs.wireframe} />
        <KvRow k="디자인 시안" v={selected.outputs.design} />
        <KvRow k="퍼블리싱" v={selected.outputs.publishing} />
        <LinkList items={[{ to: `/page/screens/${selected.id}`, label: '화면 정의 열기 →' }]} />

        <div style={{ marginTop: 20 }}>
          <AiPanel
            eyebrow="AI 제안 · 기존 메뉴에서 추출"
            message="기존 시스템에 '결재 이력' 페이지가 있습니다. 결재 메뉴에 추가하시겠습니까?"
            resolved={resolved[sugId]}
            onPrimary={() => resolveSuggestion(sugId, '추가')}
            onSecondary={() => resolveSuggestion(sugId, '무시')}
          />
        </div>
      </PageDetail>
    </Workspace>
  );
}
