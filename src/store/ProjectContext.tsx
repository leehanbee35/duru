import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  entities as seedEntities,
  scenarios as seedScenarios,
  skills as seedSkills,
  policies as seedPolicies,
  screens as seedScreens,
  flows as seedFlows,
  evalCases as seedEvals,
  permissions,
  customerAssets,
  project,
  type Entity,
  type Scenario,
  type Skill,
  type Policy,
  type Screen,
  type Flow,
  type EvalCase,
} from '../data/project';

interface ProjectState {
  version: string;
  dirty: boolean;
  scenarios: Scenario[];
  entities: Entity[];
  policies: Policy[];
  skills: Skill[];
  screens: Screen[];
  flows: Flow[];
  evals: EvalCase[];
  permissions: typeof permissions;
  customerAssets: typeof customerAssets;
  projectName: string;
  /** 처리된 AI 제안 id → 결과 */
  resolved: Record<string, '추가' | '무시'>;
  save: () => void;
  addUtterance: (scenarioId: string, text: string) => void;
  addEntityState: (entityId: string, key: string, label: string, after: string) => void;
  addSkillStep: (skillId: string, text: string, tagLabel: string) => void;
  updatePolicyApply: (policyId: string, key: 'agentNotice' | 'systemEnforce', value: boolean) => void;
  resolveSuggestion: (id: string, result: '추가' | '무시') => void;
  runEvals: (ids: string[]) => void;
  setEvalResult: (id: string, result: EvalCase['result']) => void;
  markDirty: () => void;
}

const Ctx = createContext<ProjectState | null>(null);

function bump(version: string) {
  const [major, minor] = version.replace('v', '').split('.').map(Number);
  return `v${major}.${minor + 1}`;
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(project.version);
  const [dirty, setDirty] = useState(false);
  const [scenarios, setScenarios] = useState(seedScenarios);
  const [entities, setEntities] = useState(seedEntities);
  const [policies, setPolicies] = useState(seedPolicies);
  const [skills, setSkills] = useState(seedSkills);
  const [screens] = useState(seedScreens);
  const [flows] = useState(seedFlows);
  const [evals, setEvals] = useState(seedEvals);
  const [resolved, setResolved] = useState<Record<string, '추가' | '무시'>>({});

  const markDirty = useCallback(() => setDirty(true), []);

  const save = useCallback(() => {
    setVersion((v) => (dirty ? bump(v) : v));
    setDirty(false);
  }, [dirty]);

  const addUtterance = useCallback((scenarioId: string, text: string) => {
    setScenarios((list) => list.map((s) => (s.id === scenarioId ? { ...s, utterances: [...s.utterances, text] } : s)));
    setDirty(true);
  }, []);

  const addEntityState = useCallback((entityId: string, key: string, label: string, after: string) => {
    setEntities((list) =>
      list.map((e) =>
        e.id === entityId && !e.states.some((s) => s.key === key)
          ? { ...e, states: [...e.states, { key, label, actions: [], after, from: e.states[0]?.key }] }
          : e,
      ),
    );
    setDirty(true);
  }, []);

  const addSkillStep = useCallback((skillId: string, text: string, tagLabel: string) => {
    setSkills((list) => list.map((s) => (s.id === skillId ? { ...s, steps: [...s.steps, { text, tagLabel }] } : s)));
    setDirty(true);
  }, []);

  const updatePolicyApply = useCallback((policyId: string, key: 'agentNotice' | 'systemEnforce', value: boolean) => {
    setPolicies((list) => list.map((p) => (p.id === policyId ? { ...p, apply: { ...p.apply, [key]: value } } : p)));
    setDirty(true);
  }, []);

  const resolveSuggestion = useCallback((id: string, result: '추가' | '무시') => {
    setResolved((r) => ({ ...r, [id]: result }));
  }, []);

  const setEvalResult = useCallback((id: string, result: EvalCase['result']) => {
    setEvals((list) => list.map((e) => (e.id === id ? { ...e, result } : e)));
  }, []);

  const runEvals = useCallback((ids: string[]) => {
    setEvals((list) =>
      list.map((e) => {
        if (!ids.includes(e.id)) return e;
        // 데모: 빈 상태 처리(EV-05)는 스킬에 빈 상태 단계가 없으면 실패로 본다.
        const skill = skills.find((s) => s.scenarioId === e.scenarioId);
        const hasEmptyStep = skill?.steps.some((st) => st.text.includes('0건') || st.text.includes('빈 상태'));
        const result: EvalCase['result'] = e.id === 'EV-05' && !hasEmptyStep ? '실패' : '통과';
        return { ...e, result };
      }),
    );
  }, [skills]);

  const value = useMemo<ProjectState>(
    () => ({
      version, dirty, scenarios, entities, policies, skills, screens, flows, evals, permissions, customerAssets,
      projectName: project.name, resolved,
      save, addUtterance, addEntityState, addSkillStep, updatePolicyApply, resolveSuggestion, runEvals, setEvalResult, markDirty,
    }),
    [version, dirty, scenarios, entities, policies, skills, screens, flows, evals, resolved, save, addUtterance, addEntityState, addSkillStep, updatePolicyApply, resolveSuggestion, runEvals, setEvalResult, markDirty],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProject() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useProject must be used inside ProjectProvider');
  return ctx;
}
