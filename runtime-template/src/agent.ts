/**
 * 에이전트 연결 자리.
 *
 * 화면 안의 버튼 · 필터가 눌리면 A2UI 액션이 여기로 온다. 지금은 콘솔에만 찍는다.
 * 실제 운영에서는 이 액션을 고객사 에이전트(LLM)에 보내고, 에이전트가 ../skills · ../policies · ../entities · ../catalog/catalog.json 을
 * 근거로 만든 A2UI 메시지를 ctx.send(...) 로 돌려주면 같은 화면에 반영된다. 데이터 한 칸만 바꾸려면 ctx.setData(surfaceId, path, value).
 *
 * 규칙(AGENTS.md): 새 화면도 catalog.json 안의 컴포넌트로만 조립한다. 컴포넌트를 새로 만들지 않는다.
 */
import type { AgentHandler } from './runtime/Renderer';

export const agent: AgentHandler = (action, ctx) => {
  console.info('[a2ui action]', action);
  void ctx;
};
