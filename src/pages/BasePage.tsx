import { useState } from 'react';
import { NavGroup, Workspace } from '../components/Layout';
import { AiPanel, Button, InfoBox, KvRow, PageHead, Pill, SectionHead, StatusTag, Tabs } from '../components/ui';
import { useProject } from '../store/ProjectContext';

const ROLES = [
  { role: '기획', does: '시나리오 · 엔티티 · 정책 · 스킬 · 평가를 작성', output: '디스크립션 (Markdown / JSON)' },
  { role: '디자인', does: '토큰 · 기본 요소 · 공통 패턴 · 도메인 컴포넌트를 정의', output: '토큰 · 카탈로그 · 피그마 Variant' },
  { role: '검증', does: '기준 렌더러로 평가 케이스를 실행하고 판정', output: '평가 결과 · 수정 요청' },
];

const INTAKE_STEPS = [
  { step: '수신', desc: '고객 자료를 받아 목록에 등록' },
  { step: '추출', desc: 'AI가 엔티티 항목 · 상태 · 규칙 후보를 뽑아 제안' },
  { step: '확인', desc: '기획이 제안을 추가 / 무시로 처리' },
  { step: '반영', desc: '공통 원본 저장소에 기록, 버전 증가' },
];

export default function BasePage() {
  const { projectName, version, customerAssets, entities, policies, skills, evals, screens } = useProject();
  const [tab, setTab] = useState('프로젝트');
  const received = customerAssets.filter((a) => a.status === '수신').length;

  return (
    <Workspace
      side={
        <NavGroup
          title="베이스"
          items={['프로젝트', '고객 자료', '역할 · 방식', '공통 원본'].map((label) => ({
            to: `/base?tab=${label}`,
            label: <span onClick={() => setTab(label)}>{label}</span>,
          }))}
        />
      }
      aside={
        <>
          <AiPanel
            eyebrow="AI 제안 · 고객 자료"
            message={`아직 안 받은 자료가 ${customerAssets.length - received}건이에요. 권한 체계 문서가 없으면 권한 매트릭스를 임시 기본값으로 채울까요?`}
            primary="임시값으로 채우기"
            secondary="자료 기다리기"
            onPrimary={() => undefined}
            onSecondary={() => undefined}
            link={{ to: '/plan/permissions', label: '권한 매트릭스 열기' }}
          />
          <h4>공통 원본 현황</h4>
          <KvRow k="버전" v={version} strong />
          <KvRow k="엔티티" v={`${entities.length}개`} />
          <KvRow k="정책 카드" v={`${policies.length}개`} />
          <KvRow k="업무 스킬" v={`${skills.length}개`} />
          <KvRow k="화면" v={`${screens.length}개`} />
          <KvRow k="평가 케이스" v={`${evals.length}개`} />
          <h4>다음 단계</h4>
          <p className="muted">고객 자료가 모이면 기획 탭에서 시나리오 맵부터 시작해요.</p>
        </>
      }
    >
      <PageHead
        eyebrow="베이스 · 프로젝트 기본 설정"
        title={projectName}
        meta={version}
        actions={
          <>
            <Button>자료 올리기</Button>
            <Button variant="primary">프로젝트 설정 저장</Button>
          </>
        }
      />

      <Tabs items={['프로젝트', '고객 자료', '역할 · 방식', '공통 원본']} value={tab} onChange={setTab} />

      {tab === '프로젝트' && (
        <>
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="프로젝트명" v={projectName} />
            <InfoBox k="고객사 · 도메인" v="[고객사] · 보험 (결재 · 고객 · 계약)" />
            <InfoBox k="원본 버전" v={version} />
          </div>
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="조립 방식 기본값" v="업무 단위 (AI native)" />
            <InfoBox k="기준 렌더러" v="A2UI v1.0 · @a2ui/react" />
            <InfoBox k="산출물 형식" v="SKILL.md · 정책 Markdown · 엔티티 JSON · 카탈로그 JSON" />
          </div>

          <SectionHead title="프로젝트 목표" />
          <div className="panel" style={{ marginBottom: 24 }}>
            <p>기존에 기획 · 디자인 · 퍼블리싱이 나눠 하던 일을 구조화된 자산으로 바꿔 고객사 에이전트에게 공급한다. 화면은 에이전트가 자산을 조립해 만들고, 사람은 디스크립션 · 토큰 · 검증에 집중한다.</p>
          </div>
        </>
      )}

      {tab === '고객 자료' && (
        <>
          <SectionHead title="고객 자료 목록" action={<Pill muted>{received} / {customerAssets.length} 수신</Pill>} />
          <table className="table" style={{ marginBottom: 24 }}>
            <thead>
              <tr><th>자료</th><th>어디에 쓰나</th><th>상태</th><th></th></tr>
            </thead>
            <tbody>
              {customerAssets.map((a) => (
                <tr key={a.name}>
                  <td>{a.name}</td>
                  <td>{a.use}</td>
                  <td><StatusTag status={a.status} /></td>
                  <td style={{ textAlign: 'right' }}><Button size="sm">{a.status === '수신' ? '추출 보기' : '요청'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>

          <SectionHead title="자료가 자산이 되는 순서" />
          <div className="steps">
            {INTAKE_STEPS.map((s, i) => (
              <div key={s.step} className="step">
                <span className="n">{i + 1}</span>
                <strong>{s.step}</strong>
                <span className="muted">{s.desc}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === '역할 · 방식' && (
        <>
          <SectionHead title="역할과 산출물" />
          <table className="table" style={{ marginBottom: 24 }}>
            <thead>
              <tr><th>역할</th><th>하는 일</th><th>산출물</th></tr>
            </thead>
            <tbody>
              {ROLES.map((r) => (
                <tr key={r.role}><td><strong>{r.role}</strong></td><td>{r.does}</td><td>{r.output}</td></tr>
              ))}
            </tbody>
          </table>

          <SectionHead title="조립 방식" />
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="업무 단위 (기본)" v="엔티티 · 정책 · 스킬을 에이전트가 발화 시점에 조립. 화면은 결과물." />
            <InfoBox k="페이지 단위" v="IA · 플로우 · 화면 정의를 사람이 먼저 고정. 기존 방식과 호환." />
            <InfoBox k="전환" v="헤더의 조립 방식 토글로 프로젝트 중에도 바꿀 수 있어요." />
          </div>
        </>
      )}

      {tab === '공통 원본' && (
        <>
          <SectionHead title="공통 원본 저장소" />
          <div className="panel-grid c3" style={{ marginBottom: 24 }}>
            <InfoBox k="저장 위치" v="asset-package/ (로컬 · 메모리)" />
            <InfoBox k="버전 규칙" v="변경 저장마다 minor 증가 (v0.3 → v0.4)" />
            <InfoBox k="공유" v="고객과 공유 → 읽기 전용 링크" />
          </div>
          <div className="panel">
            <p className="muted">기획 · 디자인 · 검증 탭에서 바꾼 내용은 모두 이 저장소 한 곳에 기록돼요. 자산 패키지는 여기서 내보내요.</p>
          </div>
        </>
      )}
    </Workspace>
  );
}
