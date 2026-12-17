import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { Button } from './ui';
import { useProject } from '../store/ProjectContext';

/** 경로의 "탭" 단위: /plan/entities/ENT-X → /plan/entities. 같은 탭 안(항목 전환)은 막지 않는다. */
function tabOf(pathname: string) {
  const [a, b] = pathname.split('/').filter(Boolean);
  return a === 'design' || a === 'package' ? `/${a}` : `/${a ?? ''}/${b ?? ''}`;
}

/**
 * 저장 안 한 변경이 있는 채로 다른 탭으로 넘어가면 확인창을 띄운다.
 * 저장하고 이동 · 버리고 이동 · 취소. 브라우저 닫기 · 새로고침도 경고한다.
 */
export function UnsavedGuard() {
  const { dirty, save, discardChanges } = useProject();
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && tabOf(currentLocation.pathname) !== tabOf(nextLocation.pathname));

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  if (blocker.state !== 'blocked') return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="저장하지 않은 변경">
      <div className="modal confirm">
        <div className="modal-head"><strong>저장하지 않은 변경이 있습니다</strong></div>
        <div className="modal-body">
          <p>이 탭에서 고친 내용이 아직 저장되지 않았습니다. 어떻게 하시겠습니까?</p>
          <div className="confirm-actions">
            <Button variant="primary" onClick={() => { save(); blocker.proceed(); }}>저장하고 이동</Button>
            <Button onClick={() => { discardChanges(); blocker.proceed(); }}>버리고 이동</Button>
            <Button onClick={() => blocker.reset()}>취소</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
