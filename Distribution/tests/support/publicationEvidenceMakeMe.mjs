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
  OneShotRefinementEvidenceBuilder,
  OneShotReviewEvidenceBuilder,
} from "./oneShotReviewEvidenceTestData.mjs";

const builders = {
  aCandidateEvidence: CandidateEvidenceBuilder,
  aStartupEvidence: StartupEvidenceBuilder,
  anOwnedStartupEvidence: OwnedStartupEvidenceBuilder,
  aLandDefaultEvidence: LandDefaultEvidenceBuilder,
  aPreparationLandEvidence: PreparationLandEvidenceBuilder,
  aOneShotReviewEvidence: OneShotReviewEvidenceBuilder,
  aOneShotRefinementEvidence: OneShotRefinementEvidenceBuilder,
};

/** @typedef {{ readonly [Name in keyof typeof builders]: InstanceType<(typeof builders)[Name]> }} PublicationEvidenceMakeMe */

export const publicationEvidenceMakeMeProperties = () =>
  freshBuilderProperties(builders);
