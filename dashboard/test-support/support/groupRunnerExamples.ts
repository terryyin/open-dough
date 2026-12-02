// Each browser group with its quick case.
import { backendGroup, e2eGroup, frontendGroup } from "./browserTestGroups.mjs";

export const groupRunnerExamples = [
  {
    group: frontendGroup,
    name: "Dashboard Frontend Test",
    spec: "intent/intent-ci-comparison-head.spec.ts",
  },
  {
    group: backendGroup,
    name: "Dashboard Backend Test",
    spec: "launches/agent-launch-options-rules.spec.ts",
  },
  {
    group: e2eGroup,
    name: "E2E Test",
    spec: "runtime/browser-identity.spec.ts",
  },
] as const;
export type GroupRunnerExample = (typeof groupRunnerExamples)[number];
