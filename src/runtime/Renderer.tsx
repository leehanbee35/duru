/**
 * 기준 렌더러. 메시지 묶음을 @a2ui/react로 그린다.
 *
 * 이 파일은 솔루션의 미리보기와 납품 패키지(runtime/)가 똑같이 쓴다. 여기를 고치면 둘 다 바뀐다.
 *
 * - `messages`가 바뀌면 프로세서를 새로 만든다 (시나리오 전환).
 * - 사용자의 클릭은 ActionPayload로 올라오고, 부모가 넘긴 `agent`가
 *   후속 메시지를 돌려주면 같은 서피스에 적용한다 (에이전트 왕복 시뮬레이션).
 */
import { useEffect, useMemo, useState } from 'react';
import { A2uiSurface, type ReactCatalogComponent } from '@a2ui/react';
import { MessageProcessor, type ActionPayload, type SurfaceModel } from '@a2ui/web_core/v1_0';
import { approvalCatalog } from './catalog';

/** A2UI v1.0 메시지 한 건. 화면 JSON(screens/*.json)의 messages 배열 원소. */
export type A2uiMessage = Record<string, unknown> & { version: '1.0' };

export interface AgentContext {
  /** 서피스에 메시지를 추가로 적용한다. */
  send: (messages: A2uiMessage[]) => void;
  /** 데이터 모델의 한 경로를 바꾼다 (updateDataModel 단축). */
  setData: (surfaceId: string, path: string, value: unknown) => void;
}

export type AgentHandler = (action: ActionPayload, ctx: AgentContext) => void;

export function Renderer({
  messages, agent, onEvent, compact,
}: {
  messages: A2uiMessage[];
  agent?: AgentHandler;
  onEvent?: (direction: 'in' | 'out', payload: unknown) => void;
  compact?: boolean;
}) {
  const [surfaces, setSurfaces] = useState<SurfaceModel<ReactCatalogComponent>[]>([]);
  const [error, setError] = useState<string | null>(null);

  const processor = useMemo(() => {
    const p = new MessageProcessor<ReactCatalogComponent>([approvalCatalog], (action) => {
      onEvent?.('out', action);
      const ctx: AgentContext = {
        send: (msgs) => {
          msgs.forEach((m) => onEvent?.('in', m));
          try {
            const errs = p.processMessagesWithErrors(msgs);
            if (errs.length) setError(JSON.stringify(errs, null, 1));
          } catch (e) {
            setError(String(e));
          }
        },
        setData: (surfaceId, path, value) => ctx.send([{ version: '1.0', updateDataModel: { surfaceId, path, value } }]),
      };
      agent?.(action, ctx);
    });
    return p;
    // messages가 바뀔 때마다 새 프로세서 (시나리오 전환)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  useEffect(() => {
    const sync = () => setSurfaces(Array.from(processor.model.surfacesMap.values()));
    const a = processor.onSurfaceCreated(sync);
    const b = processor.onSurfaceDeleted(sync);
    setError(null);
    // StrictMode는 effect를 두 번 돌리므로, 같은 프로세서에 초기 메시지를 두 번 넣지 않는다.
    if (processor.model.surfacesMap.size === 0) {
      try {
        messages.forEach((m) => onEvent?.('in', m));
        const errs = processor.processMessagesWithErrors(messages);
        if (errs.length) setError(JSON.stringify(errs, null, 1));
      } catch (e) {
        setError(String(e));
      }
    }
    sync();
    return () => {
      a.unsubscribe();
      b.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processor]);

  return (
    <div className={`a2ui-host${compact ? ' compact' : ''}`}>
      {error && <div className="a2-notice">렌더 오류: {error}</div>}
      {surfaces.length === 0 && !error && <div className="legend">에이전트 응답 대기 중…</div>}
      {surfaces.map((s) => (
        <A2uiSurface key={s.id} surface={s} />
      ))}
    </div>
  );
}

/** 솔루션 안에서 쓰던 이름. 같은 컴포넌트다. */
export const A2uiPreview = Renderer;
