// The local launch boundary, one of this dashboard's local boundaries
// (`./localBoundaries.ts`), mounted beside the authenticated read boundary
// by Vite in dev and preview and by the boundary server. A same-origin
// POST to `/__agent-launch/accept` asks to launch an agent on one work item
// (`./agentLaunches.ts`) and answers once the launch's owner accepted it,
// the launch going on whatever happens to the caller; a same-origin POST to
// `/__agent-launch/continue` asks to continue one kept attempt that needs
// reconciliation, answered the same way; a same-origin POST to
// `/__agent-launch/reconciled` notes that a settled attempt reconciled with
// published state, or answers why not; a same-origin POST to
// `/__agent-launch/drain` closes start admission and waits for accepted starts
// through their durable outcome before a production replacement; a POST to
// `/__agent-launch/verify` settles a story attempt whose launch is uncertain
// from its host's own session listing, or answers why it stays unresolved; a
// same-origin GET of `/__agent-launch/changed?attempt=` answers once that accepted attempt
// changed, at once if it has since the observation whose change count `seen=`
// names, or after a bounded wait. A same-origin GET of the final report
// endpoint reads one kept session's final report through its host, bounded
// and abandoned when the caller leaves. A same-origin GET of the story review
// endpoint reads one story's published comparison (`./storyReview.ts`),
// bounded and abandoned the same way, and a GET of its file endpoint
// reads one file's diff within that comparison. A
// same-origin GET answers the machine's
// sessions: every catalog project's launch records, each naming its project,
// with each session's current state, and the launch attempts accepted with
// their receipts and outcomes, and whether those kept could be read, from one
// observation every viewer and the notification observer share
// (`./machineSessionObservation.ts`), or, asked with `?audience=history`,
// its retained done sessions and resolved attempts from the same observation
// (`../src/machineSessionsRevision.ts`); either a retryable 503 past its read
// wait. A full one is sent gzip-encoded to a caller accepting gzip
// (`./agentLaunchResponse.ts`). A same-origin GET of
// `/__agent-launch/cursor-sessions` reads whether the Cursor runner is
// running and which sessions it holds, and starts nothing.
// A same-origin POST to
// `/__agent-launch/done` marks one session it recorded done
// (`./doneMarks.ts`). A same-origin POST to `/__agent-launch/delete` deletes
// the record of one session it recorded while its host's observation still
// leaves that session's state unknown. A same-origin POST to
// `/__agent-launch/recover` resumes an unfinished Cursor session the runner
// does not hold (`./hosts/cursor/recover.ts`). A same-origin WebSocket upgrade to
// `/__agent-terminal?source=&host=&session=` attaches to one session this boundary
// recorded for that project (`./agentTerminals.ts`). Which requests are
// admitted is decided in `./agentLaunchAdmission.ts`. While it runs it also
// watches the machine's sessions and raises a macOS notification when one
// starts needing the developer (`./sessionAlerts.ts`), and the sessions answer
// says whether it can. It also starts the feedback maintenance cycle when it
// is due under this machine's standing authorization
// (`./feedbackMaintenanceCheck.ts`), and the sessions answer says where
// feedback maintenance stands from its last observation. Each landing it
// records, and each recorded before it started, has its trunk CI collected in
// the background into this machine's landed CI history, checked again until
// final (`./landedCiCollection.ts`). It also names the
// starts kept without a session and the starts running with their phases. Everything else
// -- another site, an unknown project, a workflow or host this boundary does
// not launch, malformed text, another method, a session it did not record --
// is refused before any host process starts, and a session its host confirms
// unavailable is refused before native terminal attachment.

import type { HttpServer } from "vite";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import { admittedAttach, launchBoundaryPaths } from "./agentLaunchAdmission.ts";
import { AgentLaunches } from "./agentLaunches.ts";
import { AgentTerminals } from "./agentTerminals.ts";
import { configuredLimit } from "./configuredLimit.ts";
import { NativeDoneMarks } from "./doneMarks.ts";
import { launchHost } from "./launchHosts.ts";
import { configuredProject, projectLabel } from "./projectConfiguration.ts";
import { localFolder, machineFolder } from "./localFolder.ts";
import { respondToLaunch } from "./agentLaunchResponse.ts";
import {
  ensureCursorRunner,
  releaseCursorHandoffs,
} from "./hosts/cursor/runnerClient.ts";
import { answer } from "./launchBoundaryAnswer.ts";
import { installRecordRemovalDispatch } from "./launchRecordRemoval.ts";
import { installStoryNoteDelivery } from "./storyNoteDelivery.ts";
import { machineStoryNotesFile } from "./storyNotes.ts";
import type { BoundaryMiddlewares } from "./localBoundary.ts";
import { SessionAlerts } from "./sessionAlerts.ts";
import { AutomaticStartInbox } from "./automaticStartInbox.ts";
import { machineAutomaticStartMessagesFile } from "./automaticStartMessages.ts";
import {
  machineSessionInputs,
  MachineSessionObservation,
  readMachineSessions,
} from "./machineSessionObservation.ts";
import { dashboardOrigin } from "./dashboardOrigin.ts";
import { FeedbackMaintenanceCheck } from "./feedbackMaintenanceCheck.ts";
import { publishedReview } from "./feedbackMaintenanceReview.ts";
import { LandedCiCollection, machineLifecycle } from "./landedCiCollection.ts";
import { ReviewInitialSync } from "./reviewInitialSync.ts";
import { installReviewInitialSyncMiddleware } from "./reviewInitialSyncBoundary.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { submissionCheckoutsRemoved } from "./submissionCheckout.ts";
import type { CiFollowUpChanges } from "./ciFollowUpChanges.ts";

export function installAgentLaunchMiddleware(
  middlewares: BoundaryMiddlewares,
  httpServer: HttpServer | null,
  refresh: ProjectRefresh,
  ciFollowUpChanges?: CiFollowUpChanges,
) {
  // Records this boundary's writes drop past retention retire their
  // host-local state through the same dispatch as an explicit deletion.
  installRecordRemovalDispatch();
  // Confirmed first inputs mark attached story-note versions as sent.
  installStoryNoteDelivery(machineStoryNotesFile());
  // Admission reads the launches only once an upgrade arrives.
  const terminals: AgentTerminals = new AgentTerminals(httpServer, (req, url) =>
    admittedAttach(req, url, launches),
  );
  const doneMarks = new NativeDoneMarks({
    terminals,
    hostFor: launchHost,
    reportingFolder: (sourceId) => {
      const project = configuredProject(sourceId);
      return project === undefined
        ? machineFolder()
        : localFolder(project.localPath);
    },
  });
  const launches: AgentLaunches = new AgentLaunches(doneMarks, refresh);
  const maintenance = new FeedbackMaintenanceCheck(
    launches,
    () => dashboardOrigin(httpServer),
    publishedReview(refresh),
  );
  const landedCi = new LandedCiCollection(
    machineLifecycle(refresh, undefined, ciFollowUpChanges),
  );
  const reviewInitialSync = new ReviewInitialSync(refresh);
  const closeReviewInitialSyncRequests = installReviewInitialSyncMiddleware(
    middlewares,
    reviewInitialSync,
  );
  // Every viewer and the notification observer share one observation. It
  // reads the alerts' availability only while observing, after construction.
  const sessions: MachineSessionObservation = new MachineSessionObservation(
    () =>
      readMachineSessions(launches, () => alerts.availability(), maintenance),
    machineSessionInputs,
    {
      waitMs: configuredLimit("DOUGH_SESSIONS_WAIT_MS", readWaitLimitMs),
      reuseMs: configuredLimit("DOUGH_SESSIONS_REUSE_MS", 1_000),
    },
  );
  const alerts = new SessionAlerts(sessions, () => dashboardOrigin(httpServer));
  const heldStarts = new AutomaticStartInbox(
    machineAutomaticStartMessagesFile(),
    () => dashboardOrigin(httpServer),
    projectLabel,
  );
  middlewares.use((req, res, next) => {
    const url = new URL(req.url ?? "", "http://placeholder");
    if (!launchBoundaryPaths.has(url.pathname)) {
      next();
      return;
    }
    void answer(
      req,
      url,
      res,
      launches,
      doneMarks,
      sessions,
      landedCi,
      reviewInitialSync,
      refresh,
      heldStarts,
      ciFollowUpChanges,
    ).then((outcome) => respondToLaunch(req, res, outcome), next);
  });
  return {
    sessions,
    // The runner outlives this server. `ready` settles before Vite listens,
    // after this middleware and close are already in place.
    ready: ensureCursorRunner(),
    close: async () => {
      sessions.closeRevisionDelivery();
      void releaseCursorHandoffs();
      alerts.close();
      heldStarts.close();
      maintenance.close();
      landedCi.close();
      const doneSettled = doneMarks.close();
      terminals.close();
      launches.close();
      closeReviewInitialSyncRequests();
      await Promise.all([
        doneSettled,
        reviewInitialSync.close(),
        submissionCheckoutsRemoved(),
      ]);
    },
  };
}
