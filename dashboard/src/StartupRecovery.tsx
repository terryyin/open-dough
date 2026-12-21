// Startup recovery outside the story frame (`./startupRecoveries.ts`): known
// facts, Recheck, Continue, Update worktree and retry for incomplete install,
// and No session started in place of Continue for a cloud start. Unaccepted
// answers keep the attempt; unread attempts may still leave an earlier startup
// unresolved.

import { useId } from "react";
import {
  isCloudRequest,
  startName,
  publicationRecordingStopped,
  sessionStartRetained,
  type AgentLaunchRequest,
} from "./agentLaunch.ts";
import { KeptAttemptFacts } from "./KeptAttemptFacts.tsx";
import { noSessionAdvice } from "./cloudStory.ts";
import { hostDescription } from "./hostDescription.ts";
import { hostName } from "./sessionCapabilities.ts";
import {
  LaunchExplanation,
  LaunchProblemAnswer,
} from "./LaunchProblemAnswer.tsx";
import { reconciliationCause } from "./StartupStatus.tsx";
import type {
  AttemptEvidence,
  RecoveryActions,
  StartupRecoveryItem,
} from "./startupRecoveries.ts";
import "./agent-launch.css";
import "./startup-recovery.css";

// What the startup is of: its story, or the project's ad hoc session.
function subjectOf(request: AgentLaunchRequest): string {
  return request.workflow === "ad-hoc"
    ? "Ad hoc session"
    : `${request.title} (${request.identity})`;
}

function RecoveryEntry({
  item,
  actions,
}: {
  readonly item: StartupRecoveryItem;
  readonly actions: RecoveryActions;
}) {
  const id = useId();
  const {
    request,
    cause,
    attempt,
    problem,
    answer,
    continuing,
    offersWorktreeUpdate,
  } = item;
  const subject = subjectOf(request);
  const named = startName(request.workflow);
  const cloud = isCloudRequest(request);
  const continues =
    attempt !== undefined && cause !== "waiting" && cause !== "unacknowledged";
  const nativeCheckAdvice =
    continues &&
    !publicationRecordingStopped(attempt) &&
    !sessionStartRetained(attempt) &&
    !offersWorktreeUpdate
      ? cloud
        ? noSessionAdvice(request.host)
        : hostDescription(request.host).nativeCheckAdvice
      : undefined;
  const advised = nativeCheckAdvice === undefined ? undefined : `${id}-check`;
  return (
    <article
      className="startup-recovery-entry"
      aria-labelledby={`${id}-subject`}
    >
      <h3 id={`${id}-subject`}>
        {subject} · {named} in {hostName(request.host)}
      </h3>
      <p className="launch-answer story-card-startup-static">
        {cause === "waiting" ? (
          <>
            Waiting for published story state:{" "}
            {problem ??
              "the published snapshot shown no longer lists this story."}
          </>
        ) : (
          <>
            Startup needs reconciliation:{" "}
            {reconciliationCause(
              { cause, ...(attempt === undefined ? {} : { attempt }) },
              named,
            )}
          </>
        )}
      </p>
      {cause === "unacknowledged" && problem !== undefined && (
        <p className="quiet">
          <LaunchExplanation text={problem} />
        </p>
      )}
      {attempt !== undefined && <KeptAttemptFacts attempt={attempt} />}
      {nativeCheckAdvice !== undefined && (
        <p className="quiet" id={`${id}-check`}>
          <LaunchExplanation text={nativeCheckAdvice} />
        </p>
      )}
      <p className="startup-recovery-actions">
        <button
          type="button"
          aria-label={`Recheck ${subject}`}
          onClick={() => {
            actions.recheckStartups(attempt);
          }}
        >
          Recheck
        </button>
        {continues && offersWorktreeUpdate && (
          <button
            type="button"
            aria-label={`Update worktree and retry ${named} of ${subject}`}
            disabled={continuing}
            onClick={() => {
              actions.updateWorktreeAndRetry(attempt);
            }}
          >
            {continuing ? "Updating…" : "Update worktree and retry"}
          </button>
        )}
        {continues && cloud && (
          <button
            type="button"
            aria-label={`No session started for ${named} of ${subject}`}
            aria-describedby={advised}
            disabled={continuing}
            onClick={() => {
              actions.confirmNoSession(attempt);
            }}
          >
            {continuing ? "Confirming…" : "No session started"}
          </button>
        )}
        {continues && !cloud && (
          <button
            type="button"
            aria-label={`Continue ${named} of ${subject}`}
            aria-describedby={advised}
            disabled={continuing}
            onClick={() => {
              actions.continueStartup(attempt);
            }}
          >
            {continuing ? "Continuing…" : `Continue ${named}`}
          </button>
        )}
      </p>
      {answer !== undefined && (
        <LaunchProblemAnswer id={`${id}-answer`} problem={answer} />
      )}
    </article>
  );
}

export function StartupRecovery({
  items,
  evidence,
  actions,
}: {
  readonly items: readonly StartupRecoveryItem[];
  readonly evidence: AttemptEvidence;
  readonly actions: RecoveryActions;
}) {
  const headingId = useId();
  if (items.length === 0 && (evidence === "read" || evidence === "unread"))
    return null;
  return (
    <section className="startup-recovery" aria-labelledby={headingId}>
      <h2 id={headingId}>Startup recovery</h2>
      {evidence === "unanswered" && (
        <>
          <p className="launch-answer launch-problem">
            The local dashboard server has not answered with this machine's
            launch evidence, so an earlier startup may still need
            reconciliation. Story starts stay unavailable until it answers.
          </p>
          <p className="startup-recovery-actions">
            <button
              type="button"
              onClick={() => {
                actions.recheckStartups();
              }}
            >
              Recheck launch evidence
            </button>
          </p>
        </>
      )}
      {evidence === "unreadable" && (
        <p className="launch-answer launch-problem">
          This machine's launch evidence (
          <code>~/.open-dough/dashboard/launch-attempts.json</code>) could not
          be read, so an earlier startup may still need reconciliation. Starts
          are refused until that file is repaired or moved aside.
        </p>
      )}
      {items.map((item) => (
        <RecoveryEntry key={item.key} item={item} actions={actions} />
      ))}
    </section>
  );
}
