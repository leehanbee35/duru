# UIUX 제작 솔루션 (1차 화면 기준)

기획 · 디자인 · 퍼블의 산출물을 구조화된 자산(엔티티 · 정책 카드 · 스킬 · A2UI 카탈로그 · 평가)으로 바꿔
고객사 에이전트에게 공급하는 솔루션의 프론트엔드. `UIUX제작솔루션-아이데이션.pptx`의 1차 화면을 그대로 옮겼다.

## 실행

```powershell
npm install
npm run dev
```

브라우저에서 http://localhost:5173 을 연다. 빌드는 `npm run build`, 타입 검사는 `npx tsc -p tsconfig.app.json`.

## 구조

| 경로 | 내용 |
|---|---|
| `src/data/project.ts` | 샘플 데이터 (시나리오 · 엔티티 · 정책 · 스킬 · 권한 · 평가 · 화면 · 플로우). 실제로는 공통 원본 저장소 API |
| `src/store/ProjectContext.tsx` | 화면 상태 (버전, 저장, AI 제안 처리, 발화 · 상태 · 단계 추가, 평가 실행) |
| `src/components/` | 공통 UI(`ui.tsx`)와 3단 레이아웃 · 헤더 · 사이드 내비(`Layout.tsx`) |
| `src/pages/plan/` | 기획 · 업무 단위: 시나리오 맵, 엔티티, 정책 카드, 권한 매트릭스, 업무 스킬, 평가 시나리오 |
| `src/pages/page/` | 기획 · 페이지 단위: IA 사이트맵, 유저 플로우, 화면 정의, 검수 시나리오 |
| `src/pages/DesignPage.tsx` | 디자인: 토큰 → 기본 요소 → 업무 공통 패턴 → 도메인 컴포넌트 |
| `src/components/LivePreview.tsx` | 전 페이지 우측 라이브 미리보기: 현재 자산으로 규칙 조립(토큰 0), 에이전트 생성은 버튼으로만 |
| `src/components/EvalRunner.tsx` | 평가 케이스 실행: 기준 렌더러 + 판정 + 에이전트 왕복 로그 (평가 시나리오 페이지 안) |
| `src/pages/PackagePage.tsx` | 자산 패키지: 스킬 · 정책 · 엔티티 · 카탈로그 · 컴포넌트 · 평가 내보내기 |
| `src/a2ui/` | A2UI 연동 (아래) |
| `src/styles/app.css` | 디자인 토큰(CSS 변수)과 전체 스타일 |

## A2UI 연동 (`src/a2ui/`)

[A2UI](https://a2ui.org/) v1.0, `@a2ui/react` + `@a2ui/web_core` 사용.

- `catalog.tsx` — 도메인 카탈로그. 기본 카탈로그(Column, Row, Text, Button …)에 도메인 컴포넌트
  `MetricCard`, `FilterBar`, `ApprovalCard`, `EmptyState`, `ConfirmPanel`, `Notice`를 React로 구현해 합친다.
  자산 패키지의 "A2UI 카탈로그"가 이것.
- `messages.ts` — 에이전트가 보낼 메시지 생성. `buildInboxMessages()`가 엔티티 "결재"의 표시 규칙과
  정책(POL-APPROVAL-001 재무 검토, 003 마감 임박)과 권한을 적용해 결재함 화면을 조립한다.
- `A2uiPreview.tsx` — 기준 렌더러. 메시지를 `MessageProcessor`에 넣고 `A2uiSurface`로 그린다.
  클릭은 `ActionPayload`로 올라오고, `agent` 콜백이 후속 메시지(확인 패널, 상태 변경, 안내)를 돌려준다.
- `source.ts` — "AI용 원본" 생성 (엔티티 · 정책 · 스킬 Markdown, 화면 정의, JSON).

기획 → 평가 시나리오에서 케이스(EV-01~05)를 실행하면 발화 · 역할 · 데이터에 따라 다른 화면이 생성되고,
카드의 승인 · 반려 · 재무 검토 요청 버튼을 누르면 에이전트 ↔ 렌더러 메시지가 우측 로그에 쌓인다.

## 아직 비어 있는 것

- 서버 · 저장소 없음: 모든 데이터는 메모리. 새로고침하면 초기화.
- 피그마 동기화, 고객 자료 추출, 패키지 생성 버튼은 UI만 있음.
- A2UI 조립 규칙은 결재함(SCR-APV-001) 한 화면만 구현. 다른 화면은 스켈레톤 와이어프레임.
