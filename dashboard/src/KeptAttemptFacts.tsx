// What this machine keeps of an accepted attempt that Startup recovery
// (`./StartupRecovery.tsx`) shows: when it was accepted, what it published and
// how it ended.
import { settled, type AttemptObservation } from "./agentLaunch.ts";
import { LaunchExplanation } from "./LaunchProblemAnswer.tsx";
import { Moment } from "./Moment.tsx";
import { shortRevision } from "./publishedWork.ts";

function publicationWords({ publication }: AttemptObservation): string {
  switch (publication.kind) {
    case "none":
      return "It publishes no assignment.";
    case "unknown":
      return "Whether it published its assignment is not known.";
    case "published":
      return publication.revision === undefined
        ? "Its assignment was published."
        : `Its assignment was published at revision ${shortRevision(publication.revision)}.`;
  }
}

export function KeptAttemptFacts({
  attempt,
}: {
  readonly attempt: AttemptObservation;
}) {
  const { outcome } = attempt;
  return (
    <p className="quiet">
      Accepted on this machine <Moment at={new Date(attempt.acceptedAt)} />.{" "}
      {publicationWords(attempt)}{" "}
      {outcome === undefined ? (
        settled(attempt) ? (
          "Its session reported completion."
        ) : (
          "It never settled."
        )
      ) : outcome.kind === "launched" ? (
        "Its session started."
      ) : outcome.kind === "existing-changes" ? (
        "It stopped at the execution checkout's unconfirmed changes."
      ) : outcome.kind === "base-ci" ? (
        "It stopped at the origin target's unconfirmed base CI."
      ) : (
        <>
          Its last answer: <LaunchExplanation text={outcome.explanation} />
        </>
      )}
    </p>
  );
}
