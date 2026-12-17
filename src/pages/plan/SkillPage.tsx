import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { TaskPlanSide, Workspace } from '../../components/Layout';
import { AiPanel, Button, ConfirmControl, Field, FieldArea, ItemStrip, LinkList, ListEditor, PageDetail, PageHead, SourceModal, StatusDot } from '../../components/ui';
import { useProject } from '../../store/ProjectContext';
import type { Skill } from '../../data/project';
import { skillMarkdown } from '../../a2ui/source';
import { PREVIEW_CASES } from '../../a2ui/messages';

export default function SkillPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { skills, scenarios, policies, addSkillStep, resolveSuggestion, resolved, runEvals, evals, updateSkill, setPreviewCase, confirmItem } = useProject();
  const [showSource, setShowSource] = useState(false);

  const skill = skills.find((s) => s.id === id);
  const scenario = scenarios.find((s) => s.id === skill?.scenarioId);
  // 전용 케이스 → 같은 시나리오의 평가 발화 → 시나리오 자체. 어느 스킬이든 미리보기가 뜬다.
  const previewId = evals.find((e) => e.scenarioId === skill?.scenarioId && PREVIEW_CASES.some((c) => c.id === e.id))?.id ?? evals.find((e) => e.scenarioId === skill?.scenarioId)?.id ?? skill?.scenarioId ?? null;
  useEffect(() => { setPreviewCase(previewId); }, [previewId, setPreviewCase]);

  if (!id) return <Navigate to={`/plan/skills/${skills[0].id}`} replace />;
  if (!skill) return <Navigate to="/plan/skills" replace />;

  const checkId = `${skill.id}-empty`;
  const checkResolved = resolved[checkId];
  const skillEvals = evals.filter((e) => e.scenarioId === skill.scenarioId);
  const lastRun = skillEvals.some((e) => e.result !== '실행 전') ? `통과 ${skillEvals.filter((e) => e.result === '통과').length} · 실패 ${skillEvals.filter((e) => e.result === '실패').length}` : '실행 전';

  const patch = (fn: (x: Skill) => Skill) => updateSkill(skill.id, fn);
  const setStep = (i: number, key: 'text' | 'tagLabel' | 'tagValue', v: string) => patch((x) => ({ ...x, steps: x.steps.map((st, j) => (j === i ? { ...st, [key]: v } : st)) }));

  return (
    <Workspace
      side={<TaskPlanSide />}
    >
      <ItemStrip title="업무 스킬" items={skills.map((s) => ({ to: `/plan/skills/${s.id}`, label: <><StatusDot review={s.review} /> <span className="mono">{s.id}</span></>, sub: scenarios.find((sc) => sc.id === s.scenarioId)?.title }))} add="새 스킬" />
      <PageHead
        eyebrow={`시나리오 "${scenario?.title ?? skill.scenarioId}"`}
        title={<><span className="mono">{skill.id}</span> <ConfirmControl review={skill.review} onConfirm={() => confirmItem('skill', skill.id)} /></>}
        actions={
          <>
            <Button view onClick={() => setShowSource(true)}>AI용 원본 보기</Button>
          </>
        }
      />

      <div className="panel">
        <h3>언제 쓰나</h3>
        <FieldArea value={skill.when} rows={2} onChange={(v) => patch((x) => ({ ...x, when: v }))} />
        <p className="hint">에이전트가 이 문장만 보고 스킬을 고릅니다. 비슷한 스킬과의 경계를 함께 적어 주세요.</p>
      </div>

      <div className="panel">
        <h3>입력</h3>
        <ListEditor items={skill.inputs} onChange={(items) => patch((x) => ({ ...x, inputs: items }))} add="입력 추가" placeholder="예: 기간 · 없으면 이번 주" />
      </div>

      <div className="panel">
        <h3>절차</h3>
        <div className="steps">
          {skill.steps.map((st, i) => (
            <div key={i} className="list-row">
              <span className="n">{i + 1}</span>
              <Field value={st.text} onChange={(v) => setStep(i, 'text', v)} placeholder="단계 설명" />
              <Field width={140} size="sm" value={st.tagLabel} onChange={(v) => setStep(i, 'tagLabel', v)} placeholder="태그 (예: 컴포넌트)" />
              <Field width={200} size="sm" mono value={st.tagValue ?? ''} onChange={(v) => setStep(i, 'tagValue', v)} placeholder="값 (예: EmptyState)" />
              <button type="button" className="row-del" aria-label="삭제" onClick={() => patch((x) => ({ ...x, steps: x.steps.filter((_, j) => j !== i) }))}>×</button>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16 }}>
          <Button onClick={() => addSkillStep(skill.id, '새 단계', '미지정')}>+ 단계 추가</Button>
        </div>
      </div>

      <div className="panel-grid c3">
        <div className="panel">
          <h3>적용 규칙</h3>
          <LinkList items={skill.policies.map((p) => ({ to: `/plan/policies/${p}`, label: p }))} />
          {skill.policies.length === 0 && <div className="legend">없음</div>}
        </div>
        <div className="panel">
          <h3>확인이 필요한 지점</h3>
          <ListEditor items={skill.checkpoints} onChange={(items) => patch((x) => ({ ...x, checkpoints: items }))} add="추가" />
        </div>
        <div className="panel">
          <h3>하지 말 것</h3>
          <ListEditor items={skill.donts} onChange={(items) => patch((x) => ({ ...x, donts: items }))} add="추가" />
        </div>
      </div>

      <SourceModal
        title={`AI용 원본 · ${skill.id}`}
        open={showSource}
        onClose={() => setShowSource(false)}
        sources={[
          { label: 'SKILL.md', text: skillMarkdown(skill, scenario) },
          { label: '적용 정책', text: skill.policies.map((p) => policies.find((x) => x.id === p)?.title ?? p).join('\n') || '없음' },
        ]}
      />
      <PageDetail>
        <h4>예상 화면</h4>
        <div className="legend">우측 라이브 미리보기에서 발화 예시를 고르면 이 스킬이 만드는 화면이 보여요. <Link to={`/plan/evals?scenario=${skill.scenarioId}`}>평가 시나리오에서 실행 · 판정 →</Link></div>

        <h4>평가 시나리오</h4>
        <div>{skillEvals.length}개 연결 · 마지막 실행: {lastRun}</div>
        <div style={{ marginTop: 8 }}>
          <Button variant="primary" onClick={() => { runEvals(skillEvals.map((e) => e.id)); navigate(`/plan/evals?scenario=${skill.scenarioId}`); }}>평가 실행</Button>
        </div>

        {skill.aiCheck && (
          <div style={{ marginTop: 24 }}>
            <AiPanel
              eyebrow="AI 점검"
              message={skill.aiCheck.message}
              resolved={checkResolved}
              onPrimary={() => { addSkillStep(skill.id, '0건이면 빈 상태 안내 (공통 패턴 EmptyState)', '컴포넌트 · EmptyState'); resolveSuggestion(checkId, '추가'); }}
              onSecondary={() => resolveSuggestion(checkId, '무시')}
            />
          </div>
        )}
      </PageDetail>
    </Workspace>
  );
}
