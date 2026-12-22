import { sessionPolicyFlags } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-policy.mjs";
import { cloudFlags } from "./cloudStory.ts";
import { skillInvocation, type HostIdentity } from "./hostDescription.ts";
import { launchWorkflows, type LaunchWorkflow } from "./launchWorkflow.ts";
import { policyOf, type SessionPolicy } from "./launchRequestSessionPolicy.ts";

// A story's command line, as every host and the dialog spell it: the
// workflow's skill on the work item's identity, the flags of its policy, the
// options selected, then, in the cloud, its cloud's flags.
export function storyCommand(
  host: HostIdentity,
  request: {
    readonly identity: string;
    readonly workflow: LaunchWorkflow;
    readonly location?: "cloud" | undefined;
    readonly policy?: SessionPolicy | undefined;
    readonly options?: readonly string[] | undefined;
  },
): string {
  return [
    skillInvocation(host, launchWorkflows[request.workflow].skill),
    request.identity,
    ...sessionPolicyFlags(policyOf(request)),
    ...(request.options ?? []),
    ...(request.location === "cloud" ? cloudFlags(request.workflow) : []),
  ].join(" ");
}
