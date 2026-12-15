import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="home">
      <h1>UIUX 제작 솔루션</h1>
      <p className="lead">기획 · 디자인 · 퍼블이 하던 일을 구조화된 자산으로 바꿔 에이전트에게 공급한다. 사람은 판단하고 승인하고, 솔루션은 변환을 맡는다.</p>

      <div className="home-cards">
        <Link to="/plan/scenarios" className="home-card"><div className="n">기획 워크스페이스</div><div className="d">시나리오 맵 · 엔티티 · 정책 카드 · 권한 · 업무 스킬. 마크다운은 뒤에서 자동 생성</div></Link>
        <Link to="/design" className="home-card"><div className="n">디자인 워크스페이스</div><div className="d">토큰 → 기본 요소 → 업무 공통 패턴 → 도메인 컴포넌트, 피그마 동기화</div></Link>
        <Link to="/preview" className="home-card"><div className="n">미리보기 · 검증</div><div className="d">기준 렌더러(A2UI)로 시나리오를 화면처럼 실행. 고객 합의의 자리</div></Link>
        <Link to="/package" className="home-card"><div className="n">자산 패키지</div><div className="d">스킬 · 정책 · A2UI 카탈로그 · 컴포넌트 · 평가를 표준 형식으로 공급</div></Link>
      </div>

      <h2>근본적인 차이: 누가 언제 조합하나</h2>
      <table className="table plain">
        <thead><tr><th>구분</th><th>업무 단위 (AI native)</th><th>페이지 단위 (기존)</th></tr></thead>
        <tbody>
          <tr><td>화면이 정해지는 시점</td><td>실행 시점, 요청마다</td><td>제작 시점, 미리 고정</td></tr>
          <tr><td>조합하는 주체</td><td>에이전트</td><td>기획자 · 디자이너</td></tr>
          <tr><td>기획이 정하는 것</td><td>규칙과 판단 기준 (어떻게 고를지)</td><td>배치와 구성 (무엇을 어디에)</td></tr>
          <tr><td>사용자의 진입</td><td>요청 (발화)</td><td>위치 (메뉴, 링크)</td></tr>
          <tr><td>검증 방법</td><td>요청 → 결과가 맞는지</td><td>화면 이동 경로와 상태별 화면이 맞는지</td></tr>
        </tbody>
      </table>
      <p className="note">
        페이지 단위에서는 에이전트가 하던 판단, 즉 "5건 넘으면 요약 먼저", "마감 임박 강조"를 <strong>기획자가 화면에 미리 박아 넣어야</strong> 해요. 그래서 판단 기준을 쓰는 일이 줄고, 대신 레이아웃과 상태별 화면을 정의하는 일이 늘어납니다. 상단의 <strong>조립 방식</strong> 토글로 두 방식을 오갈 수 있어요.
      </p>

      <h2>세 가지는 업무를 서로 다른 질문으로 쪼갠 것</h2>
      <p className="note" style={{ marginTop: 0 }}>
        <strong>엔티티</strong>는 무엇을 다루나(대상), <strong>정책 카드</strong>는 어떤 조건에서 무엇을 해야 하나(규칙), <strong>업무 스킬</strong>은 이 일을 어떤 순서로 처리하나(절차). 비유하면 엔티티는 재료, 정책 카드는 지켜야 할 법, 스킬은 그 재료와 법을 써서 요리하는 레시피예요.
      </p>
      <table className="table plain" style={{ marginTop: 16 }}>
        <thead><tr><th>구분</th><th>엔티티</th><th>정책 카드</th><th>업무 스킬</th></tr></thead>
        <tbody>
          <tr><td>답하는 질문</td><td>무엇이 있나</td><td>언제 무엇을 해야/하면 안 되나</td><td>어떻게 처리하나</td></tr>
          <tr><td>형식</td><td>항목, 상태, 상태별 행동</td><td>조건 → 행동 (+ 예외)</td><td>목표, 입력, 절차, 확인 지점</td></tr>
          <tr><td>단위</td><td>업무 대상 하나 (결재)</td><td>규칙 하나 (고액 재무 검토)</td><td>업무 시나리오 하나 (결재 현황 정리)</td></tr>
          <tr><td>다른 것과의 관계</td><td>가장 기초. 아무것도 참조하지 않음</td><td>엔티티의 항목 · 상태를 기준으로 씀</td><td>엔티티와 정책을 참조해 조립</td></tr>
          <tr><td>디자인과의 연결</td><td>컴포넌트의 프로퍼티 · Variant</td><td>배지, 버튼 변화, 확인 단계</td><td>어떤 컴포넌트를 어떤 순서로 보여줄지</td></tr>
          <tr><td>바뀌는 빈도</td><td>드묾 (업무 구조가 바뀔 때)</td><td>가끔 (규정 개정)</td><td>자주 (사용 경험 개선)</td></tr>
          <tr><td>주로 누가 정하나</td><td>기획 + 개발 (데이터와 맞춰야 함)</td><td>현업 · 규정 담당 (재무팀 등)</td><td>기획</td></tr>
        </tbody>
      </table>

      <h2>진행 흐름 · 여섯 단계</h2>
      <table className="table plain">
        <thead><tr><th>단계</th><th>기획</th><th>디자인</th><th>솔루션(AI)이 돕는 일</th><th>고객 합의</th></tr></thead>
        <tbody>
          <tr><td>1. 착수 · 수집</td><td>파일럿 업무 선정, 자료 수집</td><td>브랜드 가이드 수집</td><td>용어 · 상태 · 규칙 후보 추출</td><td>파일럿 확정</td></tr>
          <tr><td>2. 시나리오 · 엔티티</td><td>시나리오, 엔티티 정의</td><td>토큰, 기본 요소 (병행)</td><td>엔티티 초안, 상태 다이어그램 생성</td><td>상태 다이어그램 합의</td></tr>
          <tr><td>3. 정책 · 스킬</td><td>정책 카드, 권한, 스킬 작성</td><td>업무 공통 패턴 정리</td><td>의사결정표 생성, 충돌 · 누락 점검</td><td>정책 의사결정표 합의</td></tr>
          <tr><td>4. 컴포넌트</td><td>표시 규칙 검수</td><td>도메인 컴포넌트 다듬기</td><td>피그마 초안 → 코드 · 카탈로그 초안</td><td>컴포넌트 라이브러리</td></tr>
          <tr><td>5. 미리보기 · 합의</td><td>평가 시나리오 작성</td><td>생성 화면 품질 검수</td><td>시나리오별 화면 생성, 평가 실행</td><td>대표 화면 시연, 인수 기준 합의</td></tr>
          <tr><td>6. 공급</td><td>변경 내역 확인</td><td>최종 검수</td><td>자산 패키지 생성, 버전 태깅</td><td>자산 패키지 v1 납품</td></tr>
        </tbody>
      </table>
    </div>
  );
}
