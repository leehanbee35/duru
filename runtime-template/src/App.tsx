/**
 * 납품 런타임 셸. 헤더 · 좌측 메뉴 · 화면 무대.
 * 화면은 ../../screens/*.json(A2UI 메시지)을 Renderer 가 그린다. 화면별 코드는 없다.
 */
import { useEffect, useMemo, useState } from 'react';
import { Renderer, type A2uiMessage } from './runtime/Renderer';
import { agent } from './agent';
import manifest from '../../manifest.json';

interface ScreenDoc { id: string; title: string; menu: string; roles: string[]; messages: A2uiMessage[]; by: string; at: string }

const mods = import.meta.glob('../../screens/*.json', { eager: true }) as Record<string, { default: ScreenDoc }>;
const SCREENS: ScreenDoc[] = Object.values(mods).map((m) => m.default).filter((s) => Array.isArray(s.messages));

function useHashId(fallback: string) {
  const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')) || fallback;
  const [id, setId] = useState(read);
  useEffect(() => {
    const on = () => setId(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return id;
}

export function App() {
  const first = SCREENS[0]?.id ?? '';
  const id = useHashId(first);
  const screen = SCREENS.find((s) => s.id === id) ?? SCREENS[0];
  const menus = useMemo(() => {
    const map = new Map<string, ScreenDoc[]>();
    for (const s of SCREENS) map.set(s.menu, [...(map.get(s.menu) ?? []), s]);
    return [...map.entries()];
  }, []);

  return (
    <div className="shell">
      <header className="shell-head">
        <strong>{manifest.name}</strong>
        <span className="shell-ver">{manifest.version} · A2UI {manifest.a2ui.protocolVersion}</span>
      </header>
      <div className="shell-body">
        <nav className="shell-nav">
          {menus.map(([menu, list]) => (
            <div key={menu} className="shell-group">
              <div className="shell-group-t">{menu}</div>
              {list.map((s) => (
                <a key={s.id} href={`#/${s.id}`} className={s.id === screen?.id ? 'on' : ''}>{s.title}</a>
              ))}
            </div>
          ))}
        </nav>
        <main className="shell-main">
          {screen ? (
            <>
              <div className="shell-title">
                <h1>{screen.title}</h1>
                <span className="shell-meta">{screen.id} · {screen.by} · {screen.at}</span>
              </div>
              <div className="stage">
                <Renderer key={screen.id} messages={screen.messages} agent={agent} />
              </div>
            </>
          ) : (
            <div className="stage empty">screens/ 에 화면 JSON이 없어요.</div>
          )}
        </main>
      </div>
    </div>
  );
}
