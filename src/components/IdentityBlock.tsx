import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../store/ProjectContext';
import { Button, ConfirmControl, Field, StatusDot, TagsField, SectionHead } from './ui';
import { suggestDomains, type DomainSuggestion } from '../agent/draftFromBase';
import { IDENTITY_FIELDS, identityText, type Identity, type Review } from '../data/project';

/**
 * 베이스(아이덴티티). 기획에서만 쓴다.
 * 한 줄 정의 + 설명 글은 아래 표의 값으로 조립되고, 표의 값은 다른 페이지의 기준이 된다. 기획 PL만 고친다.
 */
/** 맨 위 설명문. 확정된 표에서 자동으로 조립된다. */
export function IdentityStatement() {
  const { identity } = useProject();
  const text = identityText(identity);
  return (
    <div className="identity-statement">
      <div className="headline">{text.headline}</div>
      <div className="desc">{text.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="legend statement-note">아래 베이스 내용을 바탕으로 AI가 자동 생성했습니다</div>
    </div>
  );
}

export function IdentityBlock() {
  const { identity, canEditBase, updateIdentity, saved, confirmBase } = useProject();
  // 항목별 상태 점: 에이전트가 쓴 값 → 노랑, 담당자가 썼거나 고침(미확정) → 파랑, 확정 → 초록. 값을 다시 고치면 확정이 풀린다.
  const reviewOf = (key: keyof Identity): Review => {
    if (identity.agentDraft?.fields.includes(key)) return { origin: 'agent' };
    const changed = JSON.stringify(identity[key]) !== JSON.stringify(saved.identity[key]) || (identity.notes[key] ?? '') !== (saved.identity.notes[key] ?? '');
    const r = identity.fieldReview?.[key];
    return !changed && r?.confirmedAt ? r : { origin: 'human' };
  };
  // 값을 고치면 그 항목은 담당자가 쓴 것: 에이전트 초안 표시에서 뺀다 (초안 → 담당자 작성 → 확정)
  const set = <K extends keyof Identity>(key: K, v: Identity[K]) => updateIdentity((id) => {
    const fields = id.agentDraft?.fields.filter((k) => k !== key) ?? [];
    return { ...id, [key]: v, agentDraft: id.agentDraft ? (fields.length ? { ...id.agentDraft, fields } : undefined) : undefined };
  });
  /* 확정된 항목에 대한 에이전트 제안: 적용하면 값이 바뀌고(담당자 작성 → 다시 확정 필요), 무시하면 사라진다. */
  const resolveProposal = (key: keyof Identity, apply: boolean) => updateIdentity((id) => {
    const p = id.agentProposals?.[key];
    const rest = { ...id.agentProposals }; delete rest[key];
    const agentProposals = Object.keys(rest).length ? rest : undefined;
    if (!p || !apply) return { ...id, agentProposals };
    const cur = id[key] as string | string[];
    const value = Array.isArray(p.value) ? Array.from(new Set([...(Array.isArray(cur) ? cur : []), ...p.value])) : p.value;
    return { ...id, [key]: value, agentProposals };
  });
  const setNote = (key: string, v: string) => updateIdentity((id) => {
    const fields = id.agentDraft?.fields.filter((k) => k !== key) ?? [];
    return { ...id, notes: { ...id.notes, [key]: v }, agentDraft: id.agentDraft ? (fields.length ? { ...id.agentDraft, fields } : undefined) : undefined };
  });

  /* 핵심 업무 영역은 에이전트가 베이스의 다른 값을 읽고 후보를 낸다. PL 은 고르기만 한다. */
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState<DomainSuggestion[] | null>(null);
  const askDomains = () => {
    setSuggesting(true);
    setSuggestions(null);
    setTimeout(() => { setSuggestions(suggestDomains(identity)); setSuggesting(false); }, 900);
  };
  const acceptDomain = (name: string) => {
    updateIdentity((id) => (id.domains.includes(name) ? id : { ...id, domains: [...id.domains, name] }));
    setSuggestions((list) => list?.filter((x) => x.name !== name) ?? null);
  };

  return (
    <div className={`identity${canEditBase ? ' editable' : ''}`}>
      <SectionHead title={<>베이스 <span className="count">{IDENTITY_FIELDS.length}</span>{canEditBase && <span className="section-note">이 항목은 상단의 [AI 컨텍스트]를 토대로 생성되며, 수정 가능합니다</span>}</>} />
      <table className="table identity-table">
        <thead><tr><th className="fit">항목</th><th>값</th><th>결정 사항</th><th className="fit">영향도</th><th className="fit">상태</th></tr></thead>
        <tbody>
          {IDENTITY_FIELDS.map((f) => {
            const v = identity[f.key];
            const note = identity.notes[f.key] ?? f.effect;
            return (
              <tr key={f.key}>
                <td className="fit"><strong>{f.label}</strong></td>
                <td className="val">
                  <div className="val-box">
                    {!canEditBase
                      ? (Array.isArray(v) ? v.join(' · ') : String(v))
                      : f.list
                        ? <TagsField items={v as string[]} onChange={(items) => set(f.key, items as never)} />
                        : <Field value={v as string} onChange={(nv) => set(f.key, nv as never)} />}
                    {identity.agentProposals?.[f.key] && (() => { const p = identity.agentProposals![f.key]!; const list = Array.isArray(p.value); return (
                      <div className="proposal-row" title={`${p.at} · ${p.reason}`}>
                        <span className="dot agent" />
                        <span>에이전트 제안 · {list ? `+ ${(p.value as string[]).join(', ')}` : `"${p.value}"`}</span>
                        {canEditBase && <><button type="button" className="link-btn" onClick={() => resolveProposal(f.key, true)}>{list ? '추가' : '적용'}</button><button type="button" className="link-btn" onClick={() => resolveProposal(f.key, false)}>무시</button></>}
                      </div>
                    ); })()}
                    {canEditBase && f.key === 'domains' && (
                      <div className="suggest-row">
                        {suggestions === null
                          ? <Button size="sm" onClick={askDomains} disabled={suggesting}>{suggesting ? '에이전트가 고르는 중…' : '에이전트 추천'}</Button>
                          : suggestions.length === 0
                            ? <span className="legend">더 추천할 영역이 없습니다. <button type="button" className="link-btn" onClick={() => setSuggestions(null)}>닫기</button></span>
                            : (
                              <>
                                {suggestions.map((sg) => (
                                  <button key={sg.name} type="button" className="tag-chip agent" title={sg.reason} onClick={() => acceptDomain(sg.name)}>
                                    <span className="dot agent" />{sg.name}<span className="plus">+</span>
                                  </button>
                                ))}
                                <button type="button" className="link-btn" onClick={() => suggestions.forEach((sg) => acceptDomain(sg.name))}>모두 추가</button>
                                <button type="button" className="link-btn" onClick={() => setSuggestions(null)}>닫기</button>
                              </>
                            )}
                      </div>
                    )}
                  </div>
                </td>
                <td className="legend">{canEditBase ? <Field value={note} onChange={(nv) => setNote(f.key, nv)} /> : note}</td>
                <td className="fit"><div className="where">{f.where.map((w) => <Link key={w.to + w.label} to={w.to}>{w.label}</Link>)}</div></td>
                <td className="fit">{canEditBase ? <ConfirmControl compact review={reviewOf(f.key)} onConfirm={() => confirmBase(f.key)} /> : <StatusDot review={reviewOf(f.key)} label />}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

    </div>
  );
}
