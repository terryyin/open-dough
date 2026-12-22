// This dashboard's local boundaries, in the order a server mounts them: the
// project configuration, OpenAI configuration, Grok Build configuration, terminal theme, feedback
// maintenance, automatic start, backlog order, host status and usage JSON endpoints, instruction transcription,
// launch-image claims, the authenticated read boundary, the launch boundary
// with its terminal upgrades, the project refresh those two share, closed
// after them so a check still running ends with its Git transport, and this
// process's incident record lifecycle,
// last so a clean close ends the record after the others closed. Vite
// mounts this list as plugins in dev and preview (`../vite.config.mts`, each through
// `./localBoundaryPlugin.ts`), and the boundary server mounts the same list
// on a plain HTTP server for boundary tests (`./boundaryServer.ts`), so both
// serve the same boundaries by construction. Each mount asks for its own list,
// so one server owns one project refresh (`./projectRefresh.ts`) for its
// lifetime, shared by its authenticated read and launch boundaries, and one
// record of review state changes (`./reviewStateChanges.ts`), saved by its
// project configuration and streamed by its authenticated read boundary.

import { installAuthenticatedReadMiddleware } from "./authenticatedRead.ts";
import { CiFollowUpChanges } from "./ciFollowUpChanges.ts";
import { installAutomaticStartSettingMiddleware } from "./automaticStartSettingBoundary.ts";
import { installBacklogOrderMiddleware } from "./backlogOrderBoundary.ts";
import { dashboardBackupBoundary } from "./dashboardBackupSchedule.ts";
import { installInstructionTranscriptionMiddleware } from "./instructionTranscriptionBoundary.ts";
import { installFeedbackMaintenanceMiddleware } from "./feedbackMaintenanceBoundary.ts";
import { installHostStatusMiddleware } from "./hostStatusBoundary.ts";
import { startIncidentLifecycle } from "./incidentLifecycle.ts";
import { installLaunchAttachmentMiddleware } from "./launchAttachmentBoundary.ts";
import { installAgentLaunchMiddleware } from "./launchBoundary.ts";
import type { LocalBoundary } from "./localBoundary.ts";
import type { MachineSessionObservation } from "./machineSessionObservation.ts";
import { ProjectRefresh } from "./projectRefresh.ts";
import { ReviewStateChanges } from "./reviewStateChanges.ts";
import { installGrokBuildConfigurationMiddleware } from "./grokBuildConfigurationBoundary.ts";
import { installOpenAIConfigurationMiddleware } from "./openAIConfigurationBoundary.ts";
import { installProjectConfigurationMiddleware } from "./projectConfigurationBoundary.ts";
import { installTerminalThemeMiddleware } from "./terminalThemeBoundary.ts";
import { installUsageMiddleware } from "./usageBoundary.ts";

export function localBoundaries(): readonly LocalBoundary[] {
  const refresh = new ProjectRefresh();
  const reviewChanges = new ReviewStateChanges();
  const ciFollowUpChanges = new CiFollowUpChanges(refresh);
  let sessions: MachineSessionObservation | undefined;
  return [
    {
      name: "dough-project-configuration",
      install: (middlewares, httpServer) =>
        installProjectConfigurationMiddleware(refresh)(
          middlewares,
          httpServer,
          reviewChanges,
        ),
    },
    {
      name: "dough-openai-configuration",
      install: installOpenAIConfigurationMiddleware,
    },
    {
      name: "dough-grok-build-configuration",
      install: installGrokBuildConfigurationMiddleware,
    },
    { name: "dough-terminal-theme", install: installTerminalThemeMiddleware },
    {
      name: "dough-dashboard-backup",
      install: dashboardBackupBoundary(),
    },
    {
      name: "dough-feedback-maintenance",
      install: installFeedbackMaintenanceMiddleware,
    },
    {
      name: "dough-automatic-start",
      install: installAutomaticStartSettingMiddleware,
    },
    { name: "dough-backlog-order", install: installBacklogOrderMiddleware },
    { name: "dough-host-status", install: installHostStatusMiddleware },
    { name: "dough-usage", install: installUsageMiddleware },
    {
      name: "dough-instruction-transcription",
      install: installInstructionTranscriptionMiddleware,
    },
    {
      name: "dough-launch-attachments",
      install: installLaunchAttachmentMiddleware,
    },
    {
      name: "dough-authenticated-read",
      install: (middlewares) =>
        installAuthenticatedReadMiddleware(
          middlewares,
          refresh,
          reviewChanges,
          (signal, send) => {
            sessions?.subscribeRevision(signal, send);
          },
          ciFollowUpChanges,
        ),
    },
    {
      name: "dough-agent-launch",
      install: (middlewares, httpServer) => {
        const launch = installAgentLaunchMiddleware(
          middlewares,
          httpServer,
          refresh,
          ciFollowUpChanges,
        );
        sessions = launch.sessions;
        return launch;
      },
    },
    { name: "dough-project-refresh", install: () => () => refresh.close() },
    { name: "dough-incident-record", install: startIncidentLifecycle },
  ];
}
