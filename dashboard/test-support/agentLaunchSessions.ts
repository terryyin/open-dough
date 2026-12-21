// Machine-session reads through the agent launch boundary: kept and running
// starts, project records, establishing projects, and launch attempts.

import { realpathSync } from "node:fs";
import path from "node:path";
import {
  agentLaunchEndpoint,
  type AttemptObservation,
  type MachineAnswer,
} from "../src/agentLaunch.ts";
import {
  sessionsAudienceParameter,
  sessionsAttemptAudience,
  sessionsAttemptParameter,
  type RetainedAttemptRead,
} from "../src/machineSessionsRevision.ts";
import { sessionHistoryQuery } from "../src/sessionHistory.ts";
import { keptAttempts } from "./acceptedAttempts.ts";
import type { DashboardServer } from "./support/dashboardServer.ts";
import { everyDoneSession } from "./support/everyDoneSession.ts";
import { rawRequest } from "./support/rawHttp.ts";

type BoundaryAddress = Pick<DashboardServer, "baseURL" | "origin">;

// The machine's sessions as the boundary answers them, or one scoped detail.
async function sessionsAnswer<T>(
  server: BoundaryAddress,
  query = "",
): Promise<T> {
  const response = await rawRequest({
    url: `${server.baseURL}${agentLaunchEndpoint}${query}`,
    headers: { Origin: server.origin },
  });
  if (response.status !== 200)
    throw new Error(
      `The machine's sessions answered ${String(response.status)}: ${response.body}`,
    );
  return JSON.parse(response.body) as T;
}

// Whether the server can raise its alerts, as the boundary answers the
// machine's sessions.
export async function alertsAnswered(
  server: DashboardServer,
): Promise<unknown> {
  return (await sessionsAnswer<{ alerts: unknown }>(server)).alerts;
}

// Where feedback maintenance stands, as the boundary answers the machine's
// sessions.
export async function feedbackMaintenanceAnswered(
  server: BoundaryAddress,
): Promise<MachineAnswer["feedbackMaintenance"]> {
  return (await sessionsAnswer<MachineAnswer>(server)).feedbackMaintenance;
}

// The machine's sessions as the boundary answers a read naming every Done one:
// every project's kept records, each naming its project.
export async function machineSessions(
  server: BoundaryAddress,
): Promise<unknown[]> {
  const query = sessionHistoryQuery(everyDoneSession);
  return (
    await sessionsAnswer<{ records: unknown[] }>(server, `?${query.toString()}`)
  ).records;
}

// The projects whose installed skill establishes a start, as the boundary
// answers the machine's sessions.
export async function establishingProjects(
  server: DashboardServer,
): Promise<string[]> {
  return (await sessionsAnswer<{ establishing: string[] }>(server))
    .establishing;
}

// One project's records among the machine's sessions.
function projectRecords(
  sessions: readonly unknown[],
  source: string,
): unknown[] {
  return sessions.filter(
    (record) =>
      (record as { request: { source: string } }).request.source === source,
  );
}

// One project's records as the boundary answers the machine's sessions now.
export async function recordsOf(
  server: BoundaryAddress,
  source: string,
): Promise<unknown[]> {
  return projectRecords(await machineSessions(server), source);
}

export function openDoughFolder(server: Pick<DashboardServer, "home">): string {
  return realpathSync(path.join(server.home, "git", "open-dough"));
}

// The machine's home folder, where the read of the machine's sessions lists
// Claude Code's sessions.
export function machineFolder(server: DashboardServer): string {
  return realpathSync(server.home);
}

// The starts the boundary keeps without a session, as it answers the machine's
// sessions.
export async function keptStarts(server: DashboardServer): Promise<unknown[]> {
  return (await sessionsAnswer<{ keptStarts: unknown[] }>(server)).keptStarts;
}

// The starts the boundary runs now with their phases, as it answers the
// machine's sessions.
export async function runningStarts(
  server: DashboardServer,
): Promise<unknown[]> {
  return (await sessionsAnswer<{ starts: unknown[] }>(server)).starts;
}

type AnsweredAttempts = { attempts: AttemptObservation[] };

// The launch attempts still needing attention, which the boundary answers
// with the machine's sessions.
export async function attemptsAttending(
  server: DashboardServer,
): Promise<AttemptObservation[]> {
  return (await sessionsAnswer<AnsweredAttempts>(server)).attempts;
}

// Use kept IDs solely to address attempts outside the overview. Each
// observation comes from HTTP, including starts known only to the server.
export async function attempts(
  server: DashboardServer,
): Promise<AttemptObservation[]> {
  const known = keptAttempts(server);
  const observed = await attemptsAttending(server);
  for (const { id } of known) {
    if (observed.some((attempt) => attempt.id === id)) continue;
    const query = new URLSearchParams({
      [sessionsAudienceParameter]: sessionsAttemptAudience,
      [sessionsAttemptParameter]: id,
    });
    const answer = await sessionsAnswer<RetainedAttemptRead>(
      server,
      `?${query.toString()}`,
    );
    if (answer.kind !== "found" || answer.attempt.id !== id)
      throw new Error(
        `Expected retained attempt ${id}, got ${JSON.stringify(answer)}`,
      );
    observed.push(answer.attempt);
  }
  return observed;
}
