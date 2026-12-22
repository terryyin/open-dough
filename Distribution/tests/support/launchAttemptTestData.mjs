// @ts-check
// A launch request the dashboard accepted, as the machine's attempt store
// keeps it; a server's live answer about it is
// `./launchAttemptObservationTestData.mjs`. Until it settles it holds only its
// incoming request and acceptance facts. A launched outcome names the session
// by host and native ID; the kept launch itself is `./launchTestData.mjs`.

import { CompletionReportBuilder } from "./completionReportTestData.mjs";
import { LaunchRequestBuilder } from "./incomingLaunchRequestTestData.mjs";

/** @typedef {import("../../../dashboard/src/launchOutcome.ts").LaunchAttemptRecord} LaunchAttemptRecord */
/** @typedef {import("../../../dashboard/src/launchOutcome.ts").AttemptOutcome} AttemptOutcome */
/** @typedef {LaunchAttemptRecord["request"]} AgentLaunchRequest */
/** @typedef {Extract<AttemptOutcome, { kind: "launched" }>["session"]} LaunchedSession */
/** @typedef {Exclude<AttemptOutcome, { kind: "launched" }>} UnlaunchedOutcome */
/** @typedef {NonNullable<LaunchAttemptRecord["worker"]>} AttemptWorker */
/** @typedef {import("./incomingLaunchRequestTestData.mjs").IncomingStoryFacts} IncomingStoryFacts */
/** @typedef {import("./incomingLaunchRequestTestData.mjs").IncomingAdHocFacts} IncomingAdHocFacts */
/** @typedef {Pick<LaunchAttemptRecord, "landingRepository" | "landingPreparations" | "landing"> & {reporting?: import("./launchReportingTestData.mjs").StatedReporting | undefined}} LandingCaptureFacts */

// By default an attempt has a fixed id and time, with no publication or outcome.
export class AcceptedAttemptBuilder {
  #id = "00000000-0000-4000-8000-00000000a771";
  /** @type {AgentLaunchRequest | undefined} */
  #request;
  #acceptedAt = "2026-01-01T00:00:00.000Z";
  /** @type {string | undefined} */
  #reportingOrigin;
  /** @type {LandingCaptureFacts} */
  #landingCapture = {};
  /** @type {LaunchAttemptRecord["publication"]} */
  #publication = { kind: "none" };
  /** @type {AttemptWorker | undefined} */
  #worker;
  /** @type {string | undefined} */
  #slowSince;
  /** @type {AttemptOutcome | undefined} */
  #outcome;
  /** @type {string | undefined} */
  #settledAt;
  /** @type {string | undefined} */
  #reconciledAt;
  /** @type {LaunchAttemptRecord["completion"]} */
  #completion;
  /** @type {LaunchAttemptRecord["completionReceipts"]} */
  #completionReceipts;

  /** @param {string} [id] a UUID, allocated when launches share a store */
  withId(id = globalThis.crypto.randomUUID()) {
    this.#id = id;
    return this;
  }

  /** @param {AgentLaunchRequest} request the exact incoming request */
  requesting(request) {
    this.#request = structuredClone(request);
    return this;
  }

  /** @param {IncomingStoryFacts} facts an execution start of the story */
  executing(facts) {
    this.#request = new LaunchRequestBuilder().executing(facts).please();
    return this;
  }

  /** @param {IncomingStoryFacts} facts a refinement start of the story */
  refining(facts) {
    this.#request = new LaunchRequestBuilder().refining(facts).please();
    return this;
  }

  /**
   * An ad hoc session start, in the `open-dough` project with `claude`
   * unless stated.
   * @param {IncomingAdHocFacts} [facts]
   */
  adHoc(facts = {}) {
    this.#request = new LaunchRequestBuilder().adHoc(facts).please();
    return this;
  }

  /**
   * An ad hoc Start accepted now, with the developer's workspace and landing choices.
   * @param {import("../../../dashboard/src/launchRequest.ts").UnattachedSessionPolicy} policy
   * @param {IncomingAdHocFacts} [facts]
   */
  adHocStart(policy, facts) {
    this.#request = new LaunchRequestBuilder()
      .adHoc(facts)
      .withPolicy(policy)
      .please();
    return this.acceptedAt(new Date().toISOString());
  }

  /** @param {string} at an ISO date-time */
  acceptedAt(at) {
    this.#acceptedAt = at;
    return this;
  }

  /** @param {string} origin the dashboard the attempt's session reports to */
  reportingTo(origin) {
    this.#reportingOrigin = origin;
    return this;
  }

  // Whether the start published anything is not known.
  publicationUnknown() {
    this.#publication = { kind: "unknown" };
    return this;
  }

  /**
   * The start published its Take, with the revision and story when known.
   * @param {string} [revision] @param {string} [identity]
   */
  published(revision, identity) {
    this.#publication = {
      kind: "published",
      ...(revision !== undefined && { revision }),
      ...(identity !== undefined && { identity }),
    };
    return this;
  }

  /** @param {AttemptWorker} worker the process the machine noted at start */
  workedBy(worker) {
    this.#worker = { ...worker };
    return this;
  }

  /** @param {string} at when the running start crossed its warning threshold */
  slowSince(at) {
    this.#slowSince = at;
    return this;
  }

  /**
   * The attempt launched this host's session.
   * @param {LaunchedSession} session
   */
  launched({ host, sessionId }) {
    this.#outcome = { kind: "launched", session: { host, sessionId } };
    return this;
  }

  /**
   * The attempt ended without a confirmed launch: refused, failed, or with a
   * session that may or may not have started.
   * @param {UnlaunchedOutcome} outcome
   */
  ended(outcome) {
    this.#outcome = { ...outcome };
    return this;
  }

  /**
   * When its outcome was recorded.
   * @param {string} at an ISO date-time
   */
  settledAt(at) {
    this.#settledAt = at;
    return this;
  }

  /**
   * When a page found the settled attempt reconciled with published state.
   * @param {string} at an ISO date-time
   */
  reconciledAt(at) {
    this.#reconciledAt = at;
    return this;
  }

  /**
   * Its session's final report, received at `at`, with the kept launch's
   * fixed receipt and reference.
   * @param {"completed" | "unfinished"} outcome
   * @param {string} at an ISO date-time
   * @param {string} [message] empty for a quiet report
   */
  reported(outcome, at, message = "") {
    this.#completion = new CompletionReportBuilder()
      .withOutcome(outcome)
      .saying(message)
      .receivedAt(at)
      .please();
    return this;
  }

  /**
   * The exact final report the attempt keeps, and the receipts it kept while
   * settling that report when the case states them.
   * @param {NonNullable<LaunchAttemptRecord["completion"]>} completion
   * @param {NonNullable<LaunchAttemptRecord["completionReceipts"]>} [receipts]
   */
  withCompletion(completion, receipts) {
    this.#completion = structuredClone(completion);
    if (receipts !== undefined)
      this.#completionReceipts = structuredClone(receipts);
    return this;
  }

  /**
   * The reporting context and landing facts. An omitted reporting reference
   * names the attempt itself.
   * @param {LandingCaptureFacts} facts
   */
  capturingLanding(facts) {
    this.#landingCapture = structuredClone(facts);
    return this;
  }

  /** @returns {LaunchAttemptRecord} */
  please() {
    if (!this.#request)
      throw new Error(
        "choose .requesting(...), .executing(...), .refining(...) or .adHoc(...) first",
      );
    const { reporting, ...landingCapture } = this.#landingCapture;
    return {
      id: this.#id,
      ...landingCapture,
      ...(Object.hasOwn(this.#landingCapture, "reporting") && {
        reporting: reporting && {
          ...reporting,
          reference: reporting.reference ?? this.#id,
        },
      }),
      ...(this.#reportingOrigin !== undefined && {
        reportingOrigin: this.#reportingOrigin,
      }),
      ...(this.#completion && { completion: { ...this.#completion } }),
      ...(this.#completionReceipts && {
        completionReceipts: structuredClone(this.#completionReceipts),
      }),
      request: structuredClone(this.#request),
      acceptedAt: this.#acceptedAt,
      ...(this.#worker && { worker: { ...this.#worker } }),
      ...(this.#slowSince !== undefined && { slowSince: this.#slowSince }),
      publication: { ...this.#publication },
      ...(this.#outcome && { outcome: structuredClone(this.#outcome) }),
      ...(this.#settledAt !== undefined && { settledAt: this.#settledAt }),
      ...(this.#reconciledAt !== undefined && {
        reconciledAt: this.#reconciledAt,
      }),
    };
  }
}
