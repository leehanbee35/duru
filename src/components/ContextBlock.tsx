import { useRef, useState, type DragEvent } from 'react';
import { useProject, VIEWER_USERS } from '../store/ProjectContext';
import { getFile, putFile, removeFile } from '../store/files';
import { Button, FieldSelect, SectionHead } from './ui';
import { CONTEXT_KINDS, type ContextDoc, type ContextKind } from '../data/project';

const TEXT_EXT = /\.(txt|md|csv|json|tsv|log)$/i;
const MAX_TEXT = 200_000;
const ACCEPT = '.pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.hwp,.hwpx,.txt,.md,.csv,.json';

/** 파일명으로 종류를 짐작한다. 틀리면 행에서 바꾼다. */
function guessKind(name: string): ContextKind {
  if (/요구사항|요건|RFP|SRS/i.test(name)) return '요구사항 정의서';
  if (/용어|glossary/i.test(name)) return '용어집';
  if (/규정|정책|policy|약관|규제/i.test(name)) return '정책 · 규정';
  if (/가이드|guide|디자인|UI|화면/i.test(name)) return '화면 가이드';
  if (/회의|미팅|meeting|minutes/i.test(name)) return '회의록';
  return '기타';
}

function ext(name: string) { return (name.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase(); }
function fmtSize(n: number) { return n >= 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`; }
const readText = (f: File) => new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result ?? '').slice(0, MAX_TEXT)); r.onerror = () => res(''); r.readAsText(f); });

/**
 * AI 컨텍스트: 에이전트가 초안을 쓸 때 읽는 첨부 파일. 요구사항 정의서 · 규정 · 용어집 · 가이드 · 회의록.
 * PL 이 끌어다 놓거나 골라서 붙인다. 본체는 브라우저 저장소에, 메타데이터는 베이스에 들어가 변경 저장과 함께 버전에 묶인다.
 */
export function ContextBlock() {
  const { identity, canEditBase, updateIdentity, viewerRole, draftBase, agentBusy } = useProject();
  const docs = identity.contexts ?? [];
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const setDocs = (fn: (d: ContextDoc[]) => ContextDoc[]) => updateIdentity((id) => ({ ...id, contexts: fn(id.contexts ?? []) }));

  const addFiles = async (files: FileList | File[] | null | undefined) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    setBusy((b) => b + list.length);
    let n = Math.max(0, ...docs.map((d) => Number(d.id.replace('CTX-', '')) || 0));
    const added: ContextDoc[] = [];
    for (const f of list) {
      const id = `CTX-${String(++n).padStart(3, '0')}`;
      try { await putFile(id, f); } catch { /* 저장소가 막혀도 메타데이터는 남긴다 */ }
      const content = TEXT_EXT.test(f.name) ? await readText(f) : '';
      added.push({ id, kind: guessKind(f.name), title: f.name, size: f.size, mime: f.type, content, addedBy: `${viewerRole} ${VIEWER_USERS[viewerRole]}`, addedAt: new Date().toISOString().slice(0, 10) });
    }
    setDocs((d) => [...d, ...added]);
    setBusy((b) => b - list.length);
  };

  const remove = (doc: ContextDoc) => {
    setDocs((d) => d.filter((x) => x.id !== doc.id));
    if (!doc.sample) void removeFile(doc.id).catch(() => undefined);
  };

  const openFile = async (doc: ContextDoc) => {
    const blob = await getFile(doc.id).catch(() => undefined);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = doc.title; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (canEditBase) void addFiles(e.dataTransfer.files); };

  return (
    <div className="context-block">
      <SectionHead
        title={<>AI 컨텍스트 <span className="count">{docs.length}</span></>}
        action={canEditBase ? (
          <>
            <input ref={inputRef} type="file" hidden multiple accept={ACCEPT} onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
            <Button size="sm" onClick={() => inputRef.current?.click()} disabled={busy > 0}>{busy > 0 ? '붙이는 중…' : '+ 파일 첨부'}</Button>
            <Button size="sm" variant="primary" onClick={draftBase} disabled={agentBusy || docs.length === 0} title="첨부 자료를 읽고 아래 베이스 표를 씁니다">{agentBusy ? '에이전트가 읽는 중…' : '에이전트로 베이스 작성 ↓'}</Button>
          </>
        ) : undefined}
      />

      <div
        className={`context-drop${over ? ' over' : ''}${canEditBase ? ' editable' : ''}`}
        onDragOver={(e) => { if (!canEditBase) return; e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        {docs.length === 0 ? (
          <div className="context-empty">{canEditBase ? '여기에 파일을 끌어다 놓거나 "파일 첨부"를 눌러요.' : '첨부된 자료가 없어요.'}</div>
        ) : (
          <table className="table context-table">
            <thead><tr><th className="fit">ID</th><th>파일</th><th className="fit">종류</th><th className="fit">크기</th><th className="fit">등록</th><th className="fit"></th></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id}>
                  <td className="fit mono">{d.id}</td>
                  <td>
                    <span className={`file-ext ${ext(d.title)}`}>{ext(d.title) || 'file'}</span>
                    <strong>{d.title}</strong>
                    {d.sample && <span className="tag" style={{ marginLeft: 8 }}>예시</span>}
                    {d.content && <span className="legend" style={{ marginLeft: 8 }}>본문 읽음 · {d.content.length.toLocaleString()}자</span>}
                  </td>
                  <td className="fit">{canEditBase ? <FieldSelect value={d.kind} options={[...CONTEXT_KINDS]} onChange={(v) => setDocs((list) => list.map((x) => (x.id === d.id ? { ...x, kind: v } : x)))} /> : <span className="tag">{d.kind}</span>}</td>
                  <td className="fit legend">{fmtSize(d.size)}</td>
                  <td className="fit legend">{d.addedBy} · {d.addedAt}</td>
                  <td className="fit">
                    <span className="row-actions">
                      {!d.sample && <Button size="sm" onClick={() => void openFile(d)}>열기</Button>}
                      {canEditBase && <button type="button" className="row-del" aria-label="삭제" onClick={() => remove(d)}>×</button>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {over && <div className="context-drop-hint">놓으면 첨부돼요</div>}
      </div>
    </div>
  );
}
