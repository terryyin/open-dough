// Exact GET paths admitted on the launch boundary.
import { agentChangedEndpoint } from "../src/agentLaunch.ts";
import { automaticStartMessagesEndpoint } from "../src/automaticStartMessage.ts";
import { finalReportEndpoint } from "../src/finalReportContract.ts";
import {
  changedRequest,
  type AdmittedChanged,
} from "./launchAttemptChanges.ts";
import {
  finalReportRequest,
  type AdmittedFinalReport,
} from "./finalReportAdmission.ts";
import {
  storyReviewExactReads,
  type StoryReviewExactRead,
} from "./storyReviewExactReads.ts";

export type LaunchExactAdmitted =
  | AdmittedChanged
  | AdmittedFinalReport
  | StoryReviewExactRead
  | { readonly kind: "automatic-start-messages" };

export const launchExactReads = new Map<
  string,
  (url: URL) => LaunchExactAdmitted | Promise<LaunchExactAdmitted>
>([
  [agentChangedEndpoint, changedRequest],
  [finalReportEndpoint, finalReportRequest],
  [
    automaticStartMessagesEndpoint,
    () => ({ kind: "automatic-start-messages" }),
  ],
  ...storyReviewExactReads,
]);
