// Temporary diagnosis of the ordinary caller-owned runner lifetimes in the
// two implicated CI fixture families. Keep the PID when the address is removed
// so the final sweep can be correlated to the actual owner that retired it.
import { existsSync } from "node:fs";
import path from "node:path";
import type { TestInfo } from "@playwright/test";
import { readCursorRunnerAddress } from "../../server/hosts/cursor/runnerPaths.ts";
import { runIdVariable, runnerLocation } from "./runProcesses.ts";

type FixtureRunner = {
  readonly machine: string;
  readonly home: string;
  readonly serverPid: number;
  readonly pid: number | undefined;
};

type Owner = {
  readonly fixtures: Map<string, FixtureRunner>;
  readonly events: string[];
};

const owners = new Map<string, Owner>();

function within(candidate: string, machine: string): boolean {
  return candidate === machine || candidate.startsWith(`${machine}${path.sep}`);
}

function ownerOf(machine: string): Owner | undefined {
  for (const [parent, owner] of owners) {
    if (within(machine, parent)) return owner;
  }
  return undefined;
}

// Attach to the actual test's report rather than writing unexpected stdout,
// which the quiet reporter correctly treats as a failure.
export function observeFixtureOwner(machine: string, testInfo?: TestInfo) {
  if (
    testInfo === undefined ||
    !/^(final-report-done-native|admitted-session-completion)\.spec\.ts$/.test(
      path.basename(testInfo.file),
    )
  )
    return () => Promise.resolve();
  const owner: Owner = { fixtures: new Map(), events: [] };
  owners.set(machine, owner);
  return async () => {
    owners.delete(machine);
    if (owner.events.length > 0)
      await testInfo.attach("fixture-runner-ownership", {
        body: owner.events.join("\n"),
        contentType: "text/plain",
      });
  };
}

function record(owner: Owner, fixture: FixtureRunner, phase: string) {
  const runId = process.env[runIdVariable];
  if (runId === undefined) return;
  const addressPid = readCursorRunnerAddress(fixture.home)?.pid;
  const runnerPid = addressPid ?? fixture.pid;
  owner.fixtures.set(fixture.machine, { ...fixture, pid: runnerPid });
  const location =
    runnerPid === undefined ? "no-address" : runnerLocation(runnerPid, runId);
  owner.events.push(
    JSON.stringify({
      at: new Date().toISOString(),
      phase,
      machine: fixture.machine,
      expectedHome: fixture.home,
      expectedHomeExists: existsSync(fixture.home),
      serverPid: fixture.serverPid,
      addressPid: addressPid ?? null,
      runnerPid: runnerPid ?? null,
      location,
    }),
  );
}

export function observeFixtureRunnerStart(
  machine: string | undefined,
  home: string,
  serverPid: number,
): void {
  if (machine === undefined) return;
  const owner = ownerOf(machine);
  if (owner !== undefined)
    record(
      owner,
      { machine, home, serverPid, pid: undefined },
      "server-started",
    );
}

export function observeFixtureRunnerClose(machine: string | undefined): void {
  if (machine === undefined) return;
  const owner = ownerOf(machine);
  const fixture = owner?.fixtures.get(machine);
  if (owner !== undefined && fixture !== undefined)
    record(owner, fixture, "server-closed");
}

export function observeFixtureOwnerRemoval(
  machine: string,
  phase: "before-owner-removal" | "after-owner-removal",
): void {
  const owner = ownerOf(machine);
  if (owner === undefined) return;
  // The outer start origin also owns the admitted session's nested reader.
  for (const fixture of owner.fixtures.values()) {
    if (within(fixture.machine, machine)) record(owner, fixture, phase);
  }
}
