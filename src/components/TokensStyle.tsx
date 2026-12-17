import { useProject } from '../store/ProjectContext';
import { tokensCss } from '../a2ui/publish';

/**
 * 디자인 탭 · 토큰을 CSS 변수로 미리보기(.a2ui-host)에 주입한다.
 * 납품 패키지의 tokens.css와 같은 생성기(tokensCss)를 쓰므로, 미리보기 화면과 납품 화면이 같은 값을 본다.
 */
export function TokensStyle() {
  const { tokens } = useProject();
  return <style data-tokens="a2ui-host">{tokensCss(tokens, '.a2ui-host')}</style>;
}
