/**
 * 컴포넌트 미리보기 샘플. 디자인 탭의 "변형 × 상태" 격자와 상태별 미리보기가 쓴다.
 * 도메인 컴포넌트는 A2UI 카탈로그 구현과 같은 클래스(a2-*)를 써서 미리보기와 실제 화면이 같은 CSS를 탄다.
 */
export function ComponentSample({ name, variant, state }: { name: string; variant: string; state: string }) {
  const disabled = state === '비활성';
  const focus = state === '포커스';
  const error = state === '오류';
  const focusStyle = focus ? { boxShadow: '0 0 0 3px rgba(17,17,19,.14)', borderColor: 'var(--color-border-strong)' } : undefined;

  switch (name) {
    case 'Button':
      return (
        <button type="button" className={`btn${variant === 'primary' ? ' primary' : variant === 'borderless' ? ' ghost' : ''}`} disabled={disabled} style={focusStyle}>
          {state === '로딩' ? '처리 중…' : '승인'}
        </button>
      );
    case 'TextField':
      return (
        <div className="sample-col">
          <label className="legend">금액</label>
          <input className="field" type={variant === 'password' ? 'password' : 'text'} disabled={disabled} defaultValue={variant === 'number' ? '2,300,000' : variant === 'password' ? 'secret' : '12월 영업팀 회식비'} style={{ ...focusStyle, ...(error ? { borderColor: 'var(--color-danger)' } : {}) }} />
          {error && <span className="legend" style={{ color: 'var(--color-danger)' }}>필수 항목이에요</span>}
        </div>
      );
    case 'ChoicePicker':
      return variant === 'dropdown'
        ? <select className="field select" disabled={disabled} style={focusStyle}><option>이번 주</option><option>이번 달</option></select>
        : <div className="chip-row"><span className="chip active">이번 주</span><span className="chip" style={focusStyle}>이번 달</span><span className="chip">전체</span></div>;
    case 'CheckBox':
      return (
        <label className="checkline" style={{ opacity: disabled ? 0.5 : 1 }}>
          <input type="checkbox" checked={state === '선택'} disabled={disabled} readOnly style={focus ? { outline: '3px solid rgba(17,17,19,.2)', outlineOffset: 2 } : undefined} />
          <span style={error ? { color: 'var(--color-danger)' } : undefined}>개인정보 수집에 동의합니다</span>
        </label>
      );
    case 'DateTimeInput':
      return <input className="field" type={variant === 'datetime' ? 'datetime-local' : 'date'} disabled={disabled} defaultValue={variant === 'datetime' ? '2026-12-18T09:00' : '2026-12-18'} style={{ ...focusStyle, ...(error ? { borderColor: 'var(--color-danger)' } : {}), width: 'auto' }} />;
    case 'Tabs':
      return <div className="tabs" style={{ marginBottom: 0 }}><button type="button" className="active">대기</button><button type="button" style={focus ? { outline: '2px solid var(--color-border-strong)', outlineOffset: -2 } : undefined}>승인</button><button type="button">반려</button></div>;
    case 'Card':
      return <div className="panel" style={{ margin: 0, padding: 14, ...(variant === '강조' ? { borderColor: 'var(--color-border-strong)', borderWidth: 2 } : {}), ...(state === '선택' ? { background: 'var(--gray-50)' } : {}) }}><strong>카드 제목</strong><div className="legend">본문 한 줄</div></div>;
    case 'MetricCard':
      return <div className={`a2-metric${variant === '강조' ? ' emph' : ''}`}><span className="l">승인 대기</span><span className="v">{state === '로딩' ? '—' : '6'}<small>건</small></span></div>;
    case 'FilterBar':
      return <div className="a2-filter"><span className="l">기간</span><button type="button" className="on">이번 주</button><button type="button">이번 달</button><button type="button">전체</button></div>;
    case 'EmptyState':
      return <div className="a2-empty"><div className="t">대기 중인 결재가 없어요</div><div>이번 주에 올라온 결재가 없습니다</div></div>;
    case 'ConfirmPanel':
      return <div className="a2-confirm"><div className="t">"12월 영업팀 회식비"를 승인할까요?</div><div>승인 후에는 되돌릴 수 없어요.</div><div className="actions"><button type="button" className="primary" disabled={state === '처리 중'}>{state === '처리 중' ? '처리 중…' : '승인'}</button><button type="button">취소</button></div></div>;
    case 'Notice':
      return <div className={`a2-notice ${variant}`}>{variant === 'ok' ? '승인 처리됐어요.' : variant === 'info' ? '재무 검토 요청이 접수됐어요.' : '1천만 원 초과 건은 재무 검토가 필요해요.'}</div>;
    case 'ApprovalCard': {
      const due = state === '마감 임박';
      const fin = state === '재무 검토 필요';
      return (
        <div className={`a2-approval${due ? ' due' : ''}`} style={state === '호버' ? { borderColor: 'var(--color-border-strong)' } : undefined}>
          <div className="head"><span className="title">12월 영업팀 회식비</span><div className="badges">{due && <span className="tag warn">마감 임박</span>}{fin && <span className="tag info">재무 검토 필요</span>}<span className={`tag${variant === '승인' ? ' ok' : variant === '반려' ? ' danger' : ''}`}>{variant}</span></div></div>
          <div className="meta"><span className="amount">{fin ? '12,000,000원' : '480,000원'}</span><span>김민수 · 영업1팀</span><span>마감 2026-12-17</span></div>
          {variant === '대기' && <div className="actions"><button type="button" className="primary">{fin ? '재무 검토 요청' : '승인'}</button><button type="button">반려</button></div>}
        </div>
      );
    }
    case 'CustomerSummaryCard':
      return <div className="panel" style={{ margin: 0, padding: 14, opacity: variant === '휴면' ? 0.7 : 1 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>박지영</strong><span className={`tag${variant === '휴면' ? '' : ' ok'}`}>{variant}</span></div><div className="legend">고객번호 1023-****-12 · 계약 3건 · 최근 상담 2026-12-02</div>{state === '민원 있음' && <div className="a2-notice warn" style={{ marginTop: 8 }}>민원 1건 진행 중</div>}</div>;
    case 'ContractCard':
      return <div className="panel" style={{ margin: 0, padding: 14 }}><div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>무배당 든든건강보험</strong><span className={`tag${variant === '유지' ? ' ok' : variant === '해지' ? ' danger' : ''}`}>{variant}</span></div><div className="legend">계약번호 C-2026-0412 · 월 89,000원 · 만기 2031-04-12</div>{state === '만기 임박' && <span className="tag warn" style={{ marginTop: 8 }}>만기 30일 이내</span>}</div>;
    default:
      return <div className="a2-empty" style={{ padding: 20 }}>미리보기 없음 · {name}</div>;
  }
}
