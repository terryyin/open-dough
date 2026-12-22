// Common launch facts and the request label; native instruction spelling stays
// with each host. Established facts come from the shared installed start.
import {
  launchSubject,
  withoutConfirmation,
  type AgentLaunchRequest,
  type EstablishedSession,
  type RecordedLaunchRequest,
  type LaunchResult,
  type HostSession,
  type SessionPolicy,
  type SessionState,
} from "../src/agentLaunch.ts";
import { feedbackMaintenanceLabel } from "../src/feedbackMaintenanceSetting.ts";
import {
  reorderConflictGoal,
  reorderConflictLabel,
} from "../src/reorderConflictRequest.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { LocalFolder } from "./localFolder.ts";
import type { Established } from "./startLaunch.ts";
import type { UnattachedRequest } from "./unattachedStartScript.ts";
import type { DefaultLaunchStart } from "../src/defaultLaunchStart.ts";
import { launchTextLimit } from "../src/launchRequest.ts";

// The name recorded by each host and supplied at native launch when supported.
export function launchSessionName(
  source: Pick<PublishedSource, "label">,
  request: RecordedLaunchRequest,
): string {
  const { name, title } = launchSubject(request);
  return `${source.label} · ${name} · ${title}`;
}

// A host's bounded diagnostic safe to retain beside local operation intent.
export class HostOperationFailure extends Error {
  constructor(message: string) {
    super(
      message
        .replace(/\p{Cc}/gu, " ")
        .trim()
        .slice(0, 500),
    );
  }
}

// A terminal attachment that failed to open, or ended before its first screen.
export class TerminalAttachmentUnopened extends HostOperationFailure {
  constructor() {
    super("The terminal attachment could not be opened.");
  }
}

// An observation of one recorded host-qualified native target.
export type SessionObservation = {
  readonly session: HostSession;
  readonly sessionState: SessionState;
};

export type HostLaunch =
  | {
      readonly kind: "launched";
      readonly session: HostSession;
      readonly sessionState: SessionState;
    }
  | Exclude<LaunchResult, { readonly kind: "launched" }>;

const labelLimit = 40;
const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// The local time, to the minute, as `30 Sep, 14:32`.
function launchTime(at: Date): string {
  const clock = [at.getHours(), at.getMinutes()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
  return `${String(at.getDate())} ${months[at.getMonth()] ?? ""}, ${clock}`;
}

// What an ad hoc session is named from.
type AdHocSubject = Pick<
  UnattachedRequest,
  "instruction" | "maintenance" | "reorderConflict"
>;

// The text an ad hoc session is labeled with: "Feedback maintenance" for the
// one the feedback maintenance check started; the conflict's own label for one
// that resolves a backlog reorder conflict; else the developer's, with
// whitespace runs collapsed; none when it is blank or holds a control
// character, so the label is a time.
export function adHocLabelText(request: AdHocSubject): string | undefined {
  if (request.maintenance !== undefined) return feedbackMaintenanceLabel;
  if (request.reorderConflict !== undefined) return reorderConflictLabel;
  const text = (request.instruction ?? "").replace(/\s+/g, " ").trim();
  return text === "" || /\p{Cc}/u.test(text) ? undefined : text;
}

// An ad hoc session's label: its text, cut at `labelLimit` characters with
// an ellipsis; the time the launch began when it has none.
function adHocLabel(request: AdHocSubject, began: Date): string {
  const text = adHocLabelText(request);
  if (text === undefined) return launchTime(began);
  const characters = Array.from(
    new Intl.Segmenter().segment(text),
    ({ segment }) => segment,
  );
  return characters.length > labelLimit
    ? `${characters.slice(0, labelLimit).join("")}…`
    : text;
}

// The Taken story's name and the expectation recorded with it. Both use the
// developer's text with whitespace collapsed, not the session label: a
// 40-character cut would publish a name such as "produc…". Brackets cannot
// sit in a backlog link, so that text is named for the launch time instead.
// With no usable text, the name and the expectation are that same time title.
// A reorder conflict states its own expectation.
export function admittedStoryTitle(request: AdHocSubject, began: Date): string {
  const text = adHocLabelText(request);
  return text === undefined || /[[\]]/.test(text)
    ? `Ad hoc work — ${launchTime(began)}`
    : text;
}

export function admittedStoryGoal(request: AdHocSubject, began: Date): string {
  if (request.reorderConflict !== undefined)
    return reorderConflictGoal(request.reorderConflict);
  const text = adHocLabelText(request);
  return text === undefined ? admittedStoryTitle(request, began) : text;
}

// A launch record's title is one line of at most `launchTextLimit` characters.
// The admitted story's name is the collapsed instruction and can be longer.
// The record keeps that name when it fits, and otherwise the longest prefix
// the record allows. The ellipsis stays inside the limit: a longer title is
// refused and the record is moved aside.
export function launchRecordTitle(title: string): string {
  if (title.length <= launchTextLimit) return title;
  return `${title.slice(0, launchTextLimit - 1)}…`;
}

// The request a launch keeps, without the transient confirmation of existing
// changes: an ad hoc one titled with its label, the one place the label is
// derived.
export function recordedRequest(
  request: AgentLaunchRequest,
  began: Date,
): RecordedLaunchRequest {
  const recorded = withoutConfirmation(request);
  if (recorded.workflow !== "ad-hoc") return recorded;
  const title = adHocLabel(recorded, began);
  const followUp = recorded.followUp;
  const storyIdentity = followUp?.storyIdentity;
  if (storyIdentity === undefined || followUp === undefined)
    return { ...recorded, title };
  const source = { ...followUp };
  delete source.storyIdentity;
  return { ...recorded, followUp: source, storyIdentity, title };
}

// A story's recorded request with the policy its start ran with, a kept
// start's own whatever this launch asked, kept only when it is not the
// default.
export function withStartPolicy(
  request: RecordedLaunchRequest,
  policy: SessionPolicy,
): RecordedLaunchRequest {
  if (request.workflow === "ad-hoc") return request;
  const recorded = { ...request };
  delete recorded.policy;
  return policy.tracking === "standard" ? recorded : { ...recorded, policy };
}

// What an unattached launch's start established, under the key its launch
// record keeps it by.
export type UnattachedEstablished = {
  // Absent for a borrowed checkout, which hands no session block.
  readonly establishedSession?: EstablishedSession;
  readonly branchReviewRepository?: string;
  readonly defaultStart?: DefaultLaunchStart;
};

// What a launch's start established, a story's or an unattached session's,
// and how the first input carries it.
export type EstablishedHandoff<Facts = Established | UnattachedEstablished> = {
  readonly established: Facts;
  readonly formatted?: string;
};

// A launch's established start with the workspace its session opens in.
export type EstablishedLaunch<Facts = Established | UnattachedEstablished> = {
  readonly handoff: EstablishedHandoff<Facts>;
  readonly workspace: LocalFolder;
};
