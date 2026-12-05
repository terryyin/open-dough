// @ts-check
// MakeMe access to the observed evidence each git-publication journey verdict
// judges (Distribution/evaluation/cases/git-publication/*-verdict.mjs). Each
// access supplies a fresh builder of that verdict's evidence.
import { freshBuilderProperties } from "./makeMeAccess.mjs";
import { CandidateEvidenceBuilder } from "./candidateEvidenceTestData.mjs";
import { StartupEvidenceBuilder } from "./startupEvidenceTestData.mjs";
import { OwnedStartupEvidenceBuilder } from "./ownedStartupEvidenceTestData.mjs";
import {
  LandDefaultEvidenceBuilder,
  PreparationLandEvidenceBuilder,
} from "./landingEvidenceTestData.mjs";
import {
  OneShotDefaultMainEvidenceBuilder,
  OneShotEstablishedEvidenceBuilder,
  OneShotRefinementEvidenceBuilder,
  OneShotReviewEvidenceBuilder,
} from "./oneShotReviewEvidenceTestData.mjs";
import {
  OneShotBlockedEvidenceBuilder,
  OneShotRefinementAutoLandEvidenceBuilder,
  OneShotResultObservationsBuilder,
} from "./oneShotLandingEvidenceTestData.mjs";
import { OneShotEscalationEvidenceBuilder } from "./oneShotEscalationEvidenceTestData.mjs";
import {
  AdmissionEvidenceBuilder,
  ClosureEvidenceBuilder,
  CorrectionEvidenceBuilder,
} from "./admissionEvidenceTestData.mjs";

const builders = {
  aCandidateEvidence: CandidateEvidenceBuilder,
  aStartupEvidence: StartupEvidenceBuilder,
  anOwnedStartupEvidence: OwnedStartupEvidenceBuilder,
  aLandDefaultEvidence: LandDefaultEvidenceBuilder,
  aPreparationLandEvidence: PreparationLandEvidenceBuilder,
  aOneShotReviewEvidence: OneShotReviewEvidenceBuilder,
  aOneShotRefinementEvidence: OneShotRefinementEvidenceBuilder,
  anEstablishedOneShotEvidence: OneShotEstablishedEvidenceBuilder,
  aOneShotEscalationEvidence: OneShotEscalationEvidenceBuilder,
  aBlockedOneShotLandingEvidence: OneShotBlockedEvidenceBuilder,
  aOneShotRefinementAutoLandEvidence: OneShotRefinementAutoLandEvidenceBuilder,
  aDefaultMainOneShotEvidence: OneShotDefaultMainEvidenceBuilder,
  aOneShotResultObservation: OneShotResultObservationsBuilder,
  anAdmissionEvidence: AdmissionEvidenceBuilder,
  aCorrectionEvidence: CorrectionEvidenceBuilder,
  aClosureEvidence: ClosureEvidenceBuilder,
};

/** @typedef {{ readonly [Name in keyof typeof builders]: InstanceType<(typeof builders)[Name]> }} PublicationEvidenceMakeMe */

export const publicationEvidenceMakeMeProperties = () =>
  freshBuilderProperties(builders);
