// A kept session's original allocation, read at its saved publication revision.
// Current story assignments and later uses of the same rotating name never
// supply its credit. Session details show it on an ongoing entry; a completed
// session card names it directly (`CompletedSessionCredit`). Known local
// launch facts survive an unreadable history.

import { useEffect, useState } from "react";
import { assignedAgent, type LaunchRecord } from "./launchRecord.ts";
import { useProjects } from "./projectList.tsx";
import {
  profilesUnread,
  readAssignments,
  type AgentAssignment,
} from "./agentAssignments.ts";
import { readAttributedAssignments } from "./assignmentAttribution.ts";
import { profileAdditionsAt } from "./authenticatedProfileRead.ts";
import { useSessionAssignmentReads } from "./pageReads.tsx";
import { ObservationOutcomes } from "./observationOutcomes.ts";
import { withinReadWait } from "./readWaitBound.ts";
import { HumanCreditBrief, HumanName } from "./HumanCredit.tsx";
import { RecordedFacts, RecordedHost } from "./AssignmentRecords.tsx";
import { AgentPortrait, RecordedAgent } from "./AgentPortrait.tsx";
import "./agent-assignment.css";
import { agentNameOf } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";

// The session's agent and, once read, its original allocation.
function useSessionAllocation(record: LaunchRecord) {
  const established = record.start ?? record.preparation;
  const agent = assignedAgent(established);
  const revision =
    established !== undefined && "publishedSha" in established
      ? established.publishedSha
      : undefined;
  const identity = established?.identity;
  const source = useProjects().find(
    (project) => project.id === record.request.source,
  );
  const { readProfiles, readProfileAddition } = useSessionAssignmentReads();
  const [assignment, setAssignment] = useState<AgentAssignment | undefined>();
  const [reading, setReading] = useState(false);

  useEffect(() => {
    setAssignment(undefined);
    if (agent === undefined || revision === undefined || source === undefined) {
      setReading(false);
      return;
    }
    const controller = new AbortController();
    setReading(true);
    void withinReadWait(controller.signal, async (untilEither, bound) => {
      // Session credit is not the page observation; a local owner only
      // satisfies the shared addition/assignment settle boundary.
      const outcomes = new ObservationOutcomes();
      const profiles = await readAssignments(
        source,
        revision,
        untilEither,
        outcomes,
        bound,
        readProfiles,
      );
      if (profilesUnread(profiles)) return undefined;
      const own = profiles.assignments.filter(
        (each) => each.agent === agent && each.identity === identity,
      );
      if (own.length !== 1) return undefined;
      const attributed = await readAttributedAssignments(
        source,
        revision,
        { ...profiles, assignments: own },
        profileAdditionsAt(
          source,
          revision,
          untilEither,
          outcomes,
          bound,
          readProfileAddition,
        ),
        untilEither,
        bound,
      );
      return profilesUnread(attributed) ? undefined : attributed.assignments[0];
    }).then(
      (found) => {
        if (!controller.signal.aborted) {
          setAssignment(found);
          setReading(false);
        }
      },
      () => {
        if (!controller.signal.aborted) setReading(false);
      },
    );
    return () => {
      controller.abort();
    };
  }, [source, revision, agent, identity, readProfiles, readProfileAddition]);
  return { agent, assignment, reading };
}

export function SessionAssignment({
  record,
  storyCardAssignments,
}: {
  readonly record: LaunchRecord;
  readonly storyCardAssignments?: readonly AgentAssignment[] | undefined;
}) {
  const { agent, assignment, reading } = useSessionAllocation(record);
  if (agent === undefined) return null;
  const human = assignment?.human;
  // Only a known original allocation can establish that the header already
  // carries this session's credit. Unknown history and reused names stay visible.
  if (
    !reading &&
    human?.status === "credited" &&
    storyCardAssignments?.some(
      (current) =>
        current.agent === agent &&
        current.host === record.session.host &&
        current.model === (record.request.model ?? assignment?.model) &&
        current.human.status === "credited" &&
        current.human.name === human.name &&
        current.human.allocation === human.allocation,
    )
  ) {
    return null;
  }
  const developer: AgentAssignment = {
    profilePath: assignment?.profilePath ?? "",
    name: assignment?.name ?? agentNameOf(agent) ?? "",
    agent,
    host: record.session.host,
    model:
      record.request.model !== undefined
        ? `${record.request.model} (requested)`
        : assignment?.model === undefined
          ? undefined
          : `${assignment.model} (recorded at assignment)`,
    human: assignment?.human ?? { status: "no-addition" },
  };
  return (
    <p className="session-assignment">
      Session assignment:{" "}
      <span className="owner-agent">
        <AgentPortrait name={developer.name} />
        {agent}
      </span>
      {" · "}
      {reading ? (
        "Reading human developer…"
      ) : (
        <HumanCreditBrief developer={developer} />
      )}
      {" · "}
      <RecordedFacts developer={developer} withMode={false} />
    </p>
  );
}

// A completed session's own credit, as its card shows it: the recorded agent,
// the credited human developer, and the AI tool, for example
// "Yui-chan · Terry Yin · Claude Code". A fact never recorded is omitted.
export function CompletedSessionCredit({
  record,
}: {
  readonly record: LaunchRecord;
}) {
  const { agent, assignment } = useSessionAllocation(record);
  const human = assignment?.human;
  const facts = [
    ...(agent === undefined
      ? []
      : [
          {
            key: "agent",
            fact: (
              <RecordedAgent agent={agent} className="owner-fact owner-agent" />
            ),
          },
        ]),
    ...(human?.status === "credited"
      ? [{ key: "developer", fact: <HumanName name={human.name} /> }]
      : []),
    { key: "host", fact: <RecordedHost host={record.session.host} /> },
  ];
  return (
    <p className="session-credit owner-line">
      {facts.map(({ key, fact }, index) => (
        <span key={key}>
          {index > 0 && " · "}
          {fact}
        </span>
      ))}
    </p>
  );
}
