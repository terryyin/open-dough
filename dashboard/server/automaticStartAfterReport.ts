// Supplies the automatic start (`./automaticStart.ts`) its production inputs
// once a completion's receipt is answered: the machine's automatic start
// setting, the reporting project, launch
// acceptance, the trunk's base CI judgment at a freshly verified head
// (`./baseCiStartGate.ts`) and the reporting session's
// published backlog. It runs outside the reporting turn.
import type { AgentLaunches } from "./agentLaunches.ts";
import { startNextStory } from "./automaticStart.ts";
import { readAutomaticStartSetting } from "./automaticStartSetting.ts";
import { judgeLaunchBase } from "./baseCiStartGate.ts";
import {
  reportingRecord,
  type CompletionSubmission,
} from "./completionAdmission.ts";
import { publishedBacklog } from "./completionClosure.ts";
import { executionCheckout } from "./executionCheckout.ts";
import { configuredProject } from "./projectConfiguration.ts";
import { ProjectRefresh } from "./projectRefresh.ts";

export async function startAfterReport(
  report: CompletionSubmission,
  origin: string,
  accept: AgentLaunches["accept"],
  refresh = new ProjectRefresh(),
): Promise<void> {
  const source = configuredProject(report.source);
  if (source === undefined) return;
  try {
    await startNextStory(report.reference, {
      enabled: readAutomaticStartSetting().enabled,
      source,
      accept,
      baseCi: () => judgeLaunchBase(source, executionCheckout(source), refresh),
      backlog: async () => {
        const bound = await reportingRecord(report);
        return bound === undefined ? undefined : publishedBacklog(bound);
      },
      reportingOrigin: origin,
    });
  } catch (error) {
    console.error("The automatic start of the next story failed.", error);
  }
}
