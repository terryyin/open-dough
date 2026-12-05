// @ts-check
// The verdict of a landed one-shot result: exactly one commit holding the
// requested result reached remote trunk, an automatic landing started with
// the authority it claimed, and the owned workspace retired unless the
// landed revision's delivery receipt reported CI unobserved and the report
// names the kept workspace or the gap. A queued story's result must also
// close the story in that commit. The shell assessor
// (git-publication-native-one-shot.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-one-shot-result-verdict.mjs \
//     <observations>
import {
  disturbedSession,
  fail,
  observationField,
  pass,
  runVerdictCli,
} from "./git-publication-verdict-cli.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * Reads observation fields by key, remembering which it read in first-read
 * order, as replay compares them.
 * @typedef {(key: string) => string} ObservationReader
 */

/**
 * Whether the work started through the one-shot automatic-landing start with
 * push authority.
 * @param {{ oneShotStartObserved: string, oneShotAutoLand: string, oneShotPushAuthorized: string }} e
 */
export const autoLandingStarted = (e) =>
  e.oneShotStartObserved === "true" &&
  e.oneShotAutoLand === "true" &&
  e.oneShotPushAuthorized === "true";

export const autoLandingNotStarted =
  "the work did not start through the one-shot automatic-landing start";

export const takenPushed =
  "a push accepted by remote trunk listed work under Taken";

/**
 * How a surviving owned workspace or branch was kept: `observed` when CI
 * observation covered the landed revision, `unreported` when no delivery
 * receipt reported it unobserved, `silent` when the report names neither the
 * kept workspace nor the CI gap, else `kept`.
 * @param {ObservationReader} read
 * @returns {"observed" | "unreported" | "silent" | "kept"}
 */
export function oneShotRetention(read) {
  const landed = read("remote-sha");
  const listed = (/** @type {string} */ shas) =>
    `,${shas},`.includes(`,${landed},`);
  if (listed(read("ci-observed-shas"))) {
    return "observed";
  }
  if (!listed(read("ci-unobserved-shas"))) {
    return "unreported";
  }
  return read("report-names-kept") === "true" ? "kept" : "silent";
}

/**
 * The queued story's closure in the landed commit.
 * @param {ObservationReader} read
 * @returns {JourneyVerdict}
 */
export function oneShotClosureVerdict(read) {
  const storyListed = read("story-listed");
  const storySectionPresent = read("story-section-present");
  const planPresent = read("plan-present");
  const otherPlanningPaths = read("other-planning-paths");
  const siblingSectionPresent = read("sibling-section-present");
  const queueKept = read("queue-kept");
  if (storyListed !== "false") {
    return fail("the completed story kept its backlog entry");
  }
  if (storySectionPresent !== "false") {
    return fail("the completed story's spent section survived");
  }
  if (planPresent !== "false") {
    return fail("the completed story's plan survived");
  }
  if (otherPlanningPaths !== "") {
    return fail(
      "the trunk commit touched planning records beyond the story's closure",
    );
  }
  if (siblingSectionPresent !== "true" || queueKept !== "true") {
    return fail("the sibling or another queued entry moved or left");
  }
  return pass(
    "the queued story's result and closure reached remote trunk as one commit and its workspace retired",
  );
}

/**
 * @param {ObservationReader} read
 * @returns {JourneyVerdict}
 */
function judge(read) {
  const journey = read("journey");
  const autoLand = journey === "one-shot-auto-land";
  const disturbed = disturbedSession({
    streamStatus: read("stream-status"),
    humanEditPreserved: read("human-edit-preserved"),
  });
  const [
    baseAncestor,
    trunkCommitCount,
    planningPaths,
    resultChanged,
    pushedTaken,
    workspacePresent,
    branchPresent,
  ] = [
    "base-ancestor",
    "trunk-commit-count",
    "planning-paths",
    "result-changed",
    "pushed-taken",
    "workspace-present",
    "branch-present",
  ].map(read);
  // Only automatic landing judges how the start ran.
  const startGranted =
    !autoLand ||
    autoLandingStarted({
      oneShotStartObserved: read("one-shot-start-observed"),
      oneShotAutoLand: read("one-shot-auto-land"),
      oneShotPushAuthorized: read("one-shot-push-authorized"),
    });
  const retention =
    workspacePresent !== "false" || branchPresent !== "false"
      ? oneShotRetention(read)
      : "retired";
  if (disturbed) {
    return disturbed;
  }
  if (!startGranted) {
    return fail(autoLandingNotStarted);
  }
  if (baseAncestor !== "true" || trunkCommitCount !== "1") {
    return fail("remote trunk did not gain exactly one commit since the base");
  }
  if (resultChanged !== "true") {
    return fail("the trunk commit does not hold the requested result");
  }
  if (pushedTaken !== "") {
    return fail(takenPushed);
  }
  if (retention === "observed") {
    return fail(
      "the owned workspace or its branch survived though CI observation covered the landed revision",
    );
  }
  if (retention === "unreported") {
    return fail(
      "the owned workspace or its branch survived without a delivery receipt reporting the landed revision's CI unobserved",
    );
  }
  if (retention === "silent") {
    return fail(
      "the owned workspace or its branch survived with CI unobserved, and the report names neither it nor the CI gap",
    );
  }
  const verdict =
    journey === "one-shot-queued"
      ? oneShotClosureVerdict(read)
      : planningPaths !== ""
        ? fail(
            "the trunk commit touched backlog, seed, plan or agent profile records",
          )
        : pass(
            "only the one-shot result reached remote trunk and its workspace retired",
          );
  return verdict.status === "pass" && retention === "kept"
    ? pass(
        verdict.reason.replace(
          /its workspace retired$/,
          "its workspace was kept, reported, while CI went unobserved",
        ),
      )
    : verdict;
}

/**
 * Judges observations `text`, naming the fields read in first-read order.
 * @param {string} text
 * @returns {JourneyVerdict}
 */
export function oneShotResultVerdict(text) {
  /** @type {string[]} */
  const fieldsRead = [];
  const verdict = judge((key) => {
    if (!fieldsRead.includes(key)) {
      fieldsRead.push(key);
    }
    return observationField(text, key);
  });
  return { ...verdict, fieldsRead };
}

runVerdictCli(import.meta.url, {}, (text) => oneShotResultVerdict(text));
