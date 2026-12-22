// What every cloud host's first input tells the hosted workflow beside its
// skill and story: what to verify, the start it must use, and what Start
// authorizes. Nothing here names this machine, whose dashboard the hosted
// session cannot reach.
import { hostedStartArgument } from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-start-input.mjs";
import { cloudFlags, cloudName } from "../src/cloudStory.ts";
import { hostDescription } from "../src/hostDescription.ts";
import type { StoryLaunchRequest } from "../src/launchRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";

// `launch` is the dashboard's own attempt id. Throws for a story or target
// the installed start commands could not accept.
export function cloudInstruction(
  source: PublishedSource,
  {
    host,
    identity,
    workflow,
  }: Pick<StoryLaunchRequest, "host" | "identity" | "workflow">,
  revision: string,
  launch: string,
): string {
  const target = `origin/${source.ref}`;
  const hostedStart = hostedStartArgument({
    repository: source.repository,
    target: source.ref,
    revision,
    identity,
    workflow,
    launch,
  });
  const execution = workflow === "execution";
  if (host === "cursor")
    return [
      `Run the installed tracked workflow in this hosted ${cloudName(host)} session, unattended. Nobody will answer questions: decide routine choices yourself, and stop with a report if truly blocked.`,
      `Before any mutation, verify that the GitHub origin is ${source.repository}, that freshly fetched ${target} is exactly ${revision}, and that ${identity} is ${execution ? "queued and Ready" : "queued"} there. Stop on any mismatch.`,
      `No assignment exists yet. Pass this argument unchanged to the installed ${execution ? "execution" : "preparation"} start command, and never start without it: ${hostedStart}`,
      execution
        ? `Use Story Branch Mode, never Trunk Mode. Publish one Take onto the branch this platform pushes, starting from ${revision}. Stop before wrap-up. No pull request, no force push.`
        : `Use Story Branch Mode, never Trunk Mode. Publish onto the branch this platform pushes, starting from ${revision}. Stop before land or wrap-up. No pull request, no force push.`,
      execution
        ? `Report the published branch and its Take, or any blocker. Do not wrap it up.`
        : `Report the published branch, or any blocker. Do not land it and do not wrap it up.`,
    ].join("\n");
  return [
    `Run the installed tracked workflow in this hosted ${hostDescription(host).name} cloud session, unattended. Nobody will answer questions: decide routine choices yourself, and stop with a report if truly blocked.`,
    `Before any mutation, verify that the GitHub origin is ${source.repository}, that freshly fetched ${target} is exactly ${revision}, and that ${identity} is ${execution ? "queued and Ready" : "queued"} there. Stop on any mismatch.`,
    `No assignment exists yet. Pass this argument unchanged to the installed ${execution ? "execution" : "preparation"} start command, and never start without it: ${hostedStart}`,
    execution
      ? `Use Story Branch Mode (${cloudFlags(workflow).join(" ")}), never Trunk Mode. Use stable publisher ID ${host}-cloud.${launch}.`
      : undefined,
    execution
      ? `I authorize creation of a hosted workspace, one Take on ${target}, one remote story branch, publication of execution increments and closure on that branch only, and then, once the project's normal CI checks pass, automatic Story Wrap Up integration of the finished branch into freshly fetched ${target}, its session record, and retirement including deletion of that remote branch, for this story only. Keep implementation off ${source.ref} until that integration. No pull request, no force push. If branch deletion is refused, report it as outstanding and do not repeat the integration.`
      : `I authorize creation of a hosted workspace, one preparation branch that stays unpublished in it, and publication on ${target} of one Preparing announcement, the preparation landing with its release, and its session record, for this story only. No execution, no pull request, no force push.`,
    `Report the ${execution ? "Take and completion" : "announcement and landing"} receipts, or any blocker.`,
  ]
    .filter((part) => part !== undefined)
    .join("\n");
}
