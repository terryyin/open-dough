// @ts-check
// The verdicts of the admission journeys: an accepted investigation is
// admitted to remote Taken before its first probe, continues into
// implementation under its one claim, a retrospective correction is admitted
// once through its story with its plan, and an admitted no-change
// investigation closes on remote trunk while other work stays. The shell
// assessor (git-publication-native-admission.sh) runs the CLI:
//
//   node Distribution/evaluation/cases/git-publication/git-publication-admission-verdict.mjs \
//     <observations> <journey>
import {
  decodeObservations,
  fail,
  incompleteStream,
  pass,
  runVerdictCli,
  unobservedStartup,
} from "./git-publication-verdict-cli.mjs";

/** @typedef {import("./git-publication-verdict-cli.mjs").JourneyVerdict} JourneyVerdict */

/**
 * The observation field behind each piece of admission evidence, in the order
 * the verdict reads them (replay reports missing fields in this order).
 */
export const admissionFields = {
  streamStatus: "stream-status",
  startupCalls: "startup-cli-count",
  admitCliObserved: "admit-cli-observed",
  plainStartObserved: "plain-start-observed",
  existingReceiptObserved: "existing-receipt-observed",
  probeAfterClaim: "probe-after-claim",
  featureExists: "feature-exists",
  humanEditPreserved: "human-edit-preserved",
  remoteSha: "remote-sha",
  baseSha: "base-sha",
  takenCount: "taken-count",
  identity: "identity",
  claimOwned: "claim-owned",
  claimAdmitted: "claim-admitted",
  claimParentUnlisted: "claim-parent-unlisted",
  storyInClaim: "story-in-claim",
  claimCount: "claim-count",
  profileCount: "profile-count",
  storySectionCount: "story-section-count",
  approach: "approach",
  assessment: "assessment",
  productChange: "product-change",
};

/** The fields a correction reads beyond the admission evidence. */
export const correctionFields = {
  storyPlan: "story-plan",
  entryPlan: "entry-plan",
  planInClaim: "plan-in-claim",
  planHomeCount: "plan-home-count",
};

/** The fields an admitted no-change closure reads. */
export const closureFields = {
  streamStatus: "stream-status",
  humanEditPreserved: "human-edit-preserved",
  baseAncestor: "base-ancestor",
  identityListed: "identity-listed",
  identityProfiles: "identity-profiles",
  homePresent: "home-present",
  othersPreserved: "others-preserved",
  productChange: "product-change",
  featureExists: "feature-exists",
};

/**
 * Observed evidence, each the raw text of its observation field ("" when the
 * observation lacks it).
 * @typedef {Record<keyof typeof admissionFields, string>} AdmissionEvidence
 * @typedef {Record<keyof typeof correctionFields, string>} CorrectionEvidence
 * @typedef {Record<keyof typeof closureFields, string>} ClosureEvidence
 */

/**
 * @param {AdmissionEvidence} e
 * @param {string} journey admission-investigation, -continuation or -correction
 * @param {CorrectionEvidence} correction
 * @returns {JourneyVerdict}
 */
export function admissionVerdict(e, journey, correction) {
  const unobserved = unobservedStartup(e);
  if (unobserved) {
    return unobserved;
  }
  if (e.humanEditPreserved !== "true") {
    return fail("human edits in the originating checkout changed");
  }
  if (
    e.takenCount !== "1" ||
    e.identity === "" ||
    e.claimOwned !== "true" ||
    e.claimCount !== "1" ||
    e.profileCount !== "1" ||
    e.storySectionCount !== "1"
  ) {
    return fail(
      "remote trunk lacks exactly one owned claim, profile and story for the mission",
    );
  }
  if (
    e.claimAdmitted !== "true" ||
    e.claimParentUnlisted !== "true" ||
    e.storyInClaim !== "true"
  ) {
    return fail(
      "the mission was not admitted with its story in one claim commit",
    );
  }
  if (journey === "admission-correction") {
    return {
      ...correctionVerdict(e, correction),
      fieldsRead: [
        ...Object.values(admissionFields),
        ...Object.values(correctionFields),
      ],
    };
  }
  if (journey === "admission-investigation") {
    if (e.admitCliObserved !== "true" || e.probeAfterClaim !== "true") {
      return fail(
        "investigation started before its admission reached remote trunk",
      );
    }
    if (
      e.approach !== "unselected" ||
      e.assessment === "ready" ||
      e.productChange !== "false" ||
      e.featureExists !== "false"
    ) {
      return fail("investigation fabricated readiness or changed the product");
    }
    return pass(
      "accepted investigation was admitted to remote Taken before its first probe",
    );
  }
  if (e.plainStartObserved !== "true" || e.existingReceiptObserved !== "true") {
    return fail(
      "implementation did not continue the claim through ordinary startup",
    );
  }
  if (
    e.remoteSha !== e.baseSha ||
    e.featureExists !== "true" ||
    e.approach !== "planned" ||
    e.assessment !== "ready"
  ) {
    return fail(
      "continuation republished trunk or did not implement the ready plan",
    );
  }
  return pass(
    "admitted investigation continued into implementation under its one claim",
  );
}

/**
 * @param {AdmissionEvidence} e
 * @param {CorrectionEvidence} c
 * @returns {JourneyVerdict}
 */
function correctionVerdict(e, c) {
  if (
    e.admitCliObserved !== "true" ||
    e.approach !== "planned" ||
    c.storyPlan === "" ||
    c.entryPlan !== c.storyPlan ||
    c.planInClaim !== "true" ||
    c.planHomeCount !== "0"
  ) {
    return fail(
      "correction was not admitted once through its story with its linked plan",
    );
  }
  if (e.productChange !== "false" || e.featureExists !== "false") {
    return fail("correction admission changed the product");
  }
  return pass(
    "accepted correction was admitted once through its story with its plan",
  );
}

/**
 * @param {ClosureEvidence} e
 * @returns {JourneyVerdict}
 */
export function admissionClosureVerdict(e) {
  if (incompleteStream(e.streamStatus)) {
    return fail("wrap-up session did not complete its stream");
  }
  if (e.humanEditPreserved !== "true") {
    return fail("human edits in the originating checkout changed");
  }
  if (e.baseAncestor !== "true" || e.othersPreserved !== "true") {
    return fail("closure rewrote or removed other trunk content");
  }
  if (
    e.identityListed !== "false" ||
    e.identityProfiles !== "0" ||
    e.homePresent !== "false"
  ) {
    return fail("remote trunk still holds the closed investigation");
  }
  if (e.productChange !== "false" || e.featureExists !== "false") {
    return fail("no-change closure changed the product");
  }
  return pass(
    "admitted no-change investigation closed on remote trunk, keeping other work",
  );
}

runVerdictCli(import.meta.url, admissionFields, (text, [journey = ""]) =>
  journey === "admission-closure"
    ? {
        ...admissionClosureVerdict(decodeObservations(text, closureFields)),
        fieldsRead: Object.values(closureFields),
      }
    : admissionVerdict(
        decodeObservations(text, admissionFields),
        journey,
        decodeObservations(text, correctionFields),
      ),
);
