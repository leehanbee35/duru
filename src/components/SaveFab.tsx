import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './ui';
import { useProject } from '../store/ProjectContext';
import { diffList, identityImpact } from '../data/cascade';
import { IDENTITY_FIELDS } from '../data/project';

/**
 * 페이지 우측 하단에 떠 있는 "반영하기" 버튼. 저장 안 된 변경이 있을 때만 보인다.
 * 누르면 팝업에서 바뀐 영역 · 베이스 변경의 영향 · 에이전트가 이어서 쓸 초안을 보여주고, 확인하면 저장한다.
 * 에이전트가 쓴 베이스 초안이 확정을 기다리는 동안에도 보인다(그 안내는 페이지가 아니라 이 팝업에 있다).
 */
export function SaveFab() {
  const { dirty, changedAreas, changedDetails, saved, identity, entities, save, discardChanges } = useProject();
  const [open, setOpen] = useState(false);
  const draft = identity.agentDraft;
  const draftFields = draft?.fields.map((k) => IDENTITY_FIELDS.find((f) => f.key === k)?.label ?? String(k)) ?? [];
  const proposalCount = Object.keys(identity.agentProposals ?? {}).length;
  if (!dirty && draftFields.length === 0 && proposalCount === 0) return null;

  const impact = identityImpact(saved.identity, identity);
  const addedDomains = diffList(saved.identity.domains, identity.domains).added.filter((d) => (entities.find((e) => e.name === d)?.fields.length ?? 0) === 0);
  const addedRoles = diffList(saved.identity.roles, identity.roles).added;
  const agentRuns = addedDomains.length > 0 || addedRoles.length > 0;

  return (
    <>
      <button type="button" className="save-fab" onClick={() => setOpen(true)} title={dirty ? '저장 안 된 변경이 있습니다' : `에이전트가 쓴 베이스 초안 ${draftFields.length}개가 확정을 기다립니다`}>
        반영하기<span className="save-fab-count">{dirty ? changedAreas.length : draftFields.length + proposalCount}</span>
      </button>
      {open && (
        <div className="modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div className="modal save" role="dialog" aria-modal="true" aria-label="변경 반영" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><strong>변경 반영</strong><span className="legend">저장하면 새 버전이 되고, 미리보기 · 평가가 이 내용을 봅니다.</span></div>
            <div className="modal-body">
              {changedDetails.length > 0 && (
                <div className="save-areas">
                  <span className="k">바뀐 내용</span>
                  <ul className="save-detail">
                    {changedDetails.map((d) => (
                      <li key={d.area}><span className="pill">{d.area}</span><span className="items">{d.items.length ? d.items.join(', ') : '내용 변경'}</span></li>
                    ))}
                  </ul>
                </div>
              )}
              {proposalCount > 0 && (
                <div className="identity-draft">
                  <span className="dot agent" />
                  <strong>확정된 항목에 대한 에이전트 제안 {proposalCount}</strong>
                  <span className="legend">확정된 값은 덮어쓰지 않았습니다. 베이스 표의 해당 항목 아래에서 "추가 · 적용" 또는 "무시"로 정리합니다. 적용하면 그 항목은 다시 확정이 필요합니다.</span>
                </div>
              )}
              {draft && draftFields.length > 0 && (
                <div className="identity-draft">
                  <span className="dot agent" />
                  <strong>에이전트가 쓴 베이스 초안 {draftFields.length}</strong>
                  <span className="legend">{draft.at} · {draft.basis}</span>
                  <span className="chip-row">{draftFields.map((l) => <Link key={l} to="/plan/base" className="pill" onClick={() => setOpen(false)}>{l}</Link>)}</span>
                  <span className="legend">베이스 표의 "상태" 열에서 항목마다 값을 보고 "확정"을 누르면 그 항목이 저장되고 확정됩니다.</span>
                </div>
              )}
              {agentRuns && (
                <div className="save-agent"><span className="dot agent" /><span>저장하면 에이전트가 {addedDomains.length > 0 && <>새 영역 {addedDomains.length}개의 엔티티 · 시나리오 · 화면 · 정책 · 스킬 · 평가 초안</>}{addedDomains.length > 0 && addedRoles.length > 0 && '과 '}{addedRoles.length > 0 && <>새 역할 {addedRoles.length}개의 권한 행</>}을 이어서 씁니다. 헤더 "확정 대기"에서 확인합니다.</span></div>
              )}
              {impact.length > 0 && (
                <div className="impact-panel">
                  <div className="impact-head"><strong>베이스 변경이 바꾸는 것</strong></div>
                  {impact.map((l) => (
                    <div key={l.field} className="impact-row">
                      <div className="k">{l.field}</div>
                      <div className="v">
                        <div className="change">{l.change}</div>
                        <ul>{l.effects.map((e) => <li key={e}>{e}</li>)}</ul>
                        <div className="where">{l.where.map((w) => <Link key={w.to} to={w.to} onClick={() => setOpen(false)}>{w.label}</Link>)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="confirm-actions">
                {dirty ? (
                  <>
                    <Button onClick={() => { discardChanges(); setOpen(false); }}>변경 버리기</Button>
                    <Button onClick={() => setOpen(false)}>계속 편집</Button>
                    <Button variant="primary" onClick={() => { save(); setOpen(false); }}>{agentRuns ? '저장 · 에이전트 실행' : '저장'}</Button>
                  </>
                ) : (
                  <Button onClick={() => setOpen(false)}>닫기</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
