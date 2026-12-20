// A story's Start for one launch workflow: the developer asks the selected
// host to start a background session that runs the workflow
// on the story, with an optional instruction of their own. A cloud start
// leaves assignment and publication to the hosted workflow. Its control is a Dashboard
// action (`./StartLaunchTrigger.tsx`): the selected story's Starts
// (`./SelectedBacklogStarts.tsx`, `./SelectedKeptStart.tsx`). A failed or
// uncertain answer shows on the story's card (`./StoryCardLaunches.tsx`),
// which the Start names among what describes it; while the story starts, its
// card says so and its startup frame protects the Start
// (`./StartupFrame.tsx`). The dialog's mechanics, including the keyboard's
// return to the Start and its handoff to the story's card, belong to
// `LaunchDialog` and `useLaunchDialogLauncher`. A resume names the published
// claim's host/model and opens in its kept workspace.
// A story's Session choices (`LaunchSessionPolicy`) decide its tracking,
// workspace and landing; the line beside Start (`StartEffects`) says what
// follows from them. A kept start shows the policy it was started with.

import { hostName } from "./sessionCapabilities.ts";
import { skillInvocation } from "./hostDescription.ts";
import type { AgentLaunchRequest } from "./agentLaunch.ts";
import { useCallback, useRef, useState } from "react";
import {
  defaultSessionPolicy,
  launchArguments,
  launchWorkflows,
  policyOf,
  type KeptStart,
  type LaunchChoices,
  type SessionPolicy,
  type LaunchWorkflow,
} from "./agentLaunch.ts";
import type { SessionPolicyOffer } from "./launchOffers.ts";
import { StartDetails, StartEffects } from "./StartEffects.tsx";
import type { LaunchAttempt } from "./launchAttempts.ts";
import type { WorkEntry } from "./publishedWork.ts";
import { cloudFlags, cloudHostRefusal, cloudWords } from "./cloudStory.ts";
import {
  notOfferedLine,
  optionsLine,
  type OptionsOffer,
} from "./optionsOffer.ts";
import { LaunchDialog } from "./LaunchDialog.tsx";
import { instructionTranscription } from "./instructionTranscriptionSource.ts";
import { requestLaunchHostOptions } from "./launchHostOptionsClient.ts";
import { storySession } from "./LaunchSessionPolicy.tsx";
import type { StartAnswer } from "./useLaunchConfirmation.tsx";
import { useLaunchDialogLauncher } from "./launchDialogLauncher.ts";
import { DashboardStartTrigger } from "./StartLaunchTrigger.tsx";
import { useFrameDescription } from "./protectedFrame.ts";
import { storyCard } from "./storyCardFocus.ts";
import { storyReasonIds } from "./storyReasons.ts";
import "./agent-launch.css";

export function StartLaunch({
  work,
  sourceId,
  target,
  workflow,
  establishesStart: establishesForHost,
  options: optionsForHost,
  sessionPolicy: sessionPolicyForHost,
  onHostChanged,
  resumes,
  note,
  attempt,
  unavailable = false,
  unavailableReason,
  onStart,
}: {
  readonly onHostChanged?: () => void;
  readonly work: Pick<WorkEntry, "identity" | "title" | "cloudExecution">;
  readonly sourceId: string;
  // The branch of origin the project integrates into.
  readonly target: string;
  readonly workflow: LaunchWorkflow;
  // Whether the project's installed skill establishes a start for this
  // workflow's Start; without it the words are those of a plain session start.
  readonly establishesStart:
    boolean | ((host: AgentLaunchRequest["host"]) => boolean);
  // What the project's installed skill offers this workflow's launch, if the
  // workflow defines options.
  readonly options:
    | OptionsOffer
    | undefined
    | ((host: AgentLaunchRequest["host"]) => OptionsOffer | undefined);
  // Whether the selected host's installed skills take a session policy at
  // this workflow's start; none offers only standard tracking.
  readonly sessionPolicy?: (
    host: AgentLaunchRequest["host"],
  ) => SessionPolicyOffer;
  // The kept claim's host/model and shown workspace when this Start resumes
  // a start whose claim or announcement is already published.
  readonly resumes?: KeptStart;
  // The workflow's note on this story, if any, which the dialog states.
  readonly note: string | undefined;
  // The story's launch attempt for this workflow; the story's card shows its
  // answer.
  readonly attempt: LaunchAttempt | undefined;
  // Whether the action is unavailable -- open session, unread evidence, or
  // dependency gate. Startup handoff focus is timed by the attempt's
  // starting state; lasting unavailability does not defer reclaiming Start.
  readonly unavailable?: boolean;
  // The ids of what says why the action is unavailable, when the story's
  // protected frame does not (`./protectedFrame.ts`).
  readonly unavailableReason?: string | undefined;
  // Answers whether the launch was accepted.
  readonly onStart: (choices: LaunchChoices) => Promise<StartAnswer>;
}) {
  const [selectedHost, setHost] =
    useState<AgentLaunchRequest["host"]>("claude");
  const host = resumes?.host ?? selectedHost;
  const options =
    typeof optionsForHost === "function"
      ? optionsForHost(host)
      : optionsForHost;
  const spec = launchWorkflows[workflow];
  const { name, verb, skill } = spec;
  const establishesStart =
    typeof establishesForHost === "function"
      ? establishesForHost(host)
      : establishesForHost;
  const [cloud, setCloud] = useState(false);
  const hosted = cloudWords(host, workflow, target);
  const offersCloud =
    cloudHostRefusal(host, workflow) === undefined &&
    (workflow === "refinement" || work.cloudExecution === true) &&
    establishesStart &&
    resumes === undefined &&
    note === undefined;
  const named = name.toLowerCase();
  const starting = attempt?.kind === "starting";
  // At handoff the keyboard goes to the story's card, which its startup
  // status describes. Open-session unavailability is held separately so
  // clearing it (Mark as done / Delete) does not reclaim this button.
  const { launcher, opening, openDialog, closeDialog } =
    useLaunchDialogLauncher(
      starting,
      useCallback(() => storyCard(work.identity), [work.identity]),
      unavailable,
    );
  // The selection of the launch that failed, which the next opening keeps.
  const [kept, setKept] = useState<ReadonlySet<string>>();
  // The session policy chosen; a failed launch's stays for the next opening.
  const [chosenPolicy, setPolicy] =
    useState<SessionPolicy>(defaultSessionPolicy);
  const policy = resumes === undefined ? chosenPolicy : policyOf(resumes);
  const words = { workflow, policy, establishesStart, resumes };
  const refused = useRef(false);
  const described = useFrameDescription(
    unavailableReason,
    attempt !== undefined && !starting
      ? storyReasonIds(work.identity).answer(workflow)
      : undefined,
  );

  return (
    <div className="start-launch">
      <DashboardStartTrigger
        workflow={workflow}
        label={`Start ${named}`}
        launcher={launcher}
        described={described}
        unavailable={unavailable}
        openDialog={openDialog}
      />
      {opening !== undefined && (
        <LaunchDialog
          key={opening}
          readOptions={requestLaunchHostOptions}
          transcription={instructionTranscription}
          sourceId={sourceId}
          host={host}
          onHost={
            resumes === undefined
              ? (next) => {
                  setCloud(false);
                  setHost(next);
                  onHostChanged?.();
                }
              : undefined
          }
          heading={`Start ${named} in ${hostName(host)}`}
          subject={
            <>
              <strong>{work.title}</strong>{" "}
              <span className="record-identity">{work.identity}</span>
            </>
          }
          cloud={
            offersCloud || cloud
              ? { selected: cloud, select: setCloud }
              : undefined
          }
          description={
            cloud
              ? hosted.description
              : `${hostName(host)} starts a background session on this machine to ${verb} this story.`
          }
          effects={cloud ? hosted.effects : <StartEffects {...words} />}
          details={cloud ? undefined : <StartDetails {...words} />}
          note={
            note !== undefined
              ? `This story is ${note.charAt(0).toLowerCase()}${note.slice(1)}.`
              : undefined
          }
          fieldLabel="Instruction (optional)"
          command={[
            skillInvocation(host, skill),
            ...launchArguments({ identity: work.identity, policy }),
            ...(cloud ? cloudFlags(workflow) : []),
          ].join(" ")}
          session={storySession({
            policy,
            onPolicy: setPolicy,
            offer: sessionPolicyForHost?.(host) ?? "unavailable",
            kept: resumes !== undefined,
            workflowName: named,
          })}
          optionsReading={options?.kind === "reading"}
          options={options?.kind === "offered" ? options : undefined}
          optionsLabel={`${name} options`}
          optionsHint="Choose any combination; they apply together. None means straightforward refinement."
          optionsLine={optionsLine(options, skill, named)}
          kept={kept}
          notOfferedLine={notOfferedLine(options, kept)}
          onStart={onStart}
          {...(workflow === "execution" && resumes === undefined
            ? { submittingStatus: "Checking base CI…" }
            : {})}
          onRefused={(selected) => {
            refused.current = true;
            setKept(selected);
          }}
          onClose={(accepted) => {
            setCloud(false);
            const wasRefused = refused.current;
            refused.current = false;
            if (!closeDialog(opening, accepted)) return;
            if (!wasRefused) {
              setKept(undefined);
              setPolicy(defaultSessionPolicy);
            }
          }}
        />
      )}
    </div>
  );
}
