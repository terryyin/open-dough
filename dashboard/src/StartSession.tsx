// Start session owns the launcher's startup status and keyboard handoff.
// Each opening mounts its own form. Follow up uses that form to name the
// source and choose its attachments, and keeps the submitted source while
// startup or recovery is shown beside the launcher.

import {
  admitsAdHocStory,
  type AgentLaunchRequest,
  type LaunchChoices,
} from "./agentLaunch.ts";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { MachineSessions } from "./agentLaunches.ts";
import {
  openDialogFromActivation,
  useLaunchDialogLauncher,
} from "./launchDialogLauncher.ts";
import { LaunchProblemAnswer } from "./LaunchProblemAnswer.tsx";
import type { OpenTerminal } from "./pageSessions.ts";
import { keyboardRestsOn } from "./launchHandoff.ts";
import { MessageSquarePlus, SquareTerminal } from "lucide-react";
import type { FollowUpShown } from "./FollowUpSubject.tsx";
import { sameFollowUpSource, type FollowUpSource } from "./followUpRequest.ts";
import { StartSessionDialog } from "./StartSessionDialog.tsx";
import { DashboardAction } from "./DashboardAction.tsx";
import { useFrameDescription, useFrameReason } from "./protectedFrame.ts";
import { Icon, IconButton } from "./Icon.tsx";
import "./agent-launch.css";
import "./frame-controls.css";

export type AdHocLaunches = Pick<
  MachineSessions,
  "adHocAttemptOf" | "rereadOffers" | "sessionPolicyOffer" | "startAdHoc"
>;

// Session policy offer, reread, and this button's last unfinished launch
// (`adHocAttemptOf`). Line-number Follow up uses `autoOpen` / `showTrigger`.
export function StartSession({
  project,
  sourceId,
  launches,
  presentTerminal,
  inDashboardActions = false,
  followUp,
  onOpen,
  autoOpen = false,
  showTrigger = true,
  onClosed,
}: {
  // The selected project's name.
  readonly project: string;
  readonly sourceId: string;
  readonly launches: AdHocLaunches;
  readonly presentTerminal: OpenTerminal;
  readonly inDashboardActions?: boolean;
  // Set where an entry's Follow up opens the dialog.
  readonly followUp?: FollowUpShown | undefined;
  // Called as the dialog opens.
  readonly onOpen?: () => void;
  // Open once on mount (line-number Follow up).
  readonly autoOpen?: boolean;
  // When false, keep a visually hidden launcher for focus return and
  // terminal handoff without a second Follow up control in the heading.
  readonly showTrigger?: boolean;
  readonly onClosed?: () => void;
}) {
  const [host, setHost] = useState<AgentLaunchRequest["host"]>("claude");
  const [submitted, setSubmitted] = useState<{
    subject: FollowUpSource | undefined;
    source: FollowUpSource | undefined;
    admitting: boolean;
  }>();
  const subject = followUp?.source;
  const followsComparison =
    subject !== undefined &&
    "story" in subject &&
    subject.story.comparison !== undefined;
  const refusedOpening = useRef<number>(undefined);
  const attempt = launches.adHocAttemptOf(
    sourceId,
    submitted !== undefined && sameFollowUpSource(submitted.subject, subject)
      ? submitted.source
      : subject,
  );
  const starting = attempt?.kind === "starting";
  const answerId = useId();
  const progress = useRef<HTMLParagraphElement>(null);
  const { launcher, opening, openDialog, closeDialog } =
    useLaunchDialogLauncher(
      starting,
      useCallback(() => progress.current, []),
    );
  const opened = useRef(false);
  useEffect(() => {
    if (!autoOpen || opened.current) return;
    opened.current = true;
    onOpen?.();
    openDialog();
  }, [autoOpen, onOpen, openDialog]);

  const start = (
    choices: LaunchChoices,
    source: FollowUpSource | undefined,
  ) => {
    setSubmitted({
      subject,
      source,
      admitting: admitsAdHocStory({ followUp: source }),
    });
    return launches.startAdHoc(
      sourceId,
      choices,
      (record) => {
        if (launcher.current !== null)
          presentTerminal({
            record,
            control: launcher.current,
            takesKeyboard: keyboardRestsOn(progress.current, launcher.current),
          });
      },
      source,
    );
  };

  // A protected frame (`./protectedFrame.ts`) disables this launcher and
  // describes it by its startup status.
  const protectedBy = useFrameReason();
  const unavailable = starting || protectedBy !== undefined;
  const described = useFrameDescription(
    attempt === undefined ? undefined : answerId,
  );
  const trigger = {
    ref: launcher,
    "aria-haspopup": "dialog" as const,
    "aria-describedby": described,
    disabled: unavailable,
    ...openDialogFromActivation(() => {
      onOpen?.();
      openDialog();
    }, unavailable),
  };
  const action = followUp === undefined ? "Start session" : "Follow up";
  // In the Dashboard actions a Follow up names only its action, as the
  // selected story's other actions do.
  const launcherName =
    followUp === undefined
      ? `Start session in ${project}`
      : inDashboardActions
        ? action
        : `Follow up ${followUp.name}`;
  const launcherButton = (
    <button
      {...trigger}
      type="button"
      className={showTrigger ? "frame-button" : "visually-hidden"}
      aria-label={launcherName}
      tabIndex={showTrigger ? undefined : -1}
    >
      {showTrigger && (
        <>
          <Icon
            icon={followUp === undefined ? SquareTerminal : MessageSquarePlus}
          />
          {followUp === undefined || inDashboardActions ? (
            <span className="dashboard-action-label">{action}</span>
          ) : (
            action
          )}
        </>
      )}
    </button>
  );
  return (
    <>
      {showTrigger && followsComparison ? (
        <IconButton
          {...trigger}
          label="Follow up on comparison"
          icon={MessageSquarePlus}
          align="end"
        />
      ) : showTrigger && inDashboardActions ? (
        <DashboardAction name={launcherName}>{launcherButton}</DashboardAction>
      ) : (
        launcherButton
      )}
      {attempt?.kind === "starting" && (
        <p
          ref={progress}
          id={answerId}
          tabIndex={-1}
          className="launch-answer quiet start-session-answer"
        >
          Starting a session in {project}…{" "}
          {submitted?.admitting === true
            ? "Admitting a story."
            : "Local startup in progress."}
        </p>
      )}
      {attempt !== undefined && attempt.kind !== "starting" && (
        <LaunchProblemAnswer
          id={answerId}
          problem={attempt}
          className="start-session-answer"
        />
      )}
      {opening !== undefined && (
        <StartSessionDialog
          key={opening}
          project={project}
          sourceId={sourceId}
          host={host}
          followUp={followUp}
          launches={launches}
          onHost={setHost}
          onStart={start}
          onRefused={() => {
            refusedOpening.current = opening;
          }}
          onClose={(accepted) => {
            if (
              closeDialog(opening, accepted) &&
              !accepted &&
              refusedOpening.current !== opening
            )
              onClosed?.();
          }}
        />
      )}
    </>
  );
}
