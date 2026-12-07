// A unit test of a typed execution start on a real bare origin
// (./startOrigin.ts): the developer's home on the origin's machine with a
// Claude executable, the project folder, and the execution start store.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test as base } from "vitest";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import type { StoryStartInputs } from "../../server/startWorkflows.ts";
import { localFolder, type LocalFolder } from "../../server/localFolder.ts";
import { startStore, type StartStore } from "../../server/startStore.ts";
import {
  startOrigin,
  type StartOrigin,
  type StartOriginFixtures,
} from "./startOrigin.ts";

export type ExecutionStartFixture = {
  origin: StartOrigin;
  folder: LocalFolder;
  store: StartStore;
  inputs: StoryStartInputs;
};

export const test = base.extend<
  ExecutionStartFixture & StartOriginFixtures & { home: string }
>({
  // Stories A and B queued, refined, planned and Ready.
  originRepository: queuedReadyRepository().please(),
  origin: async ({ originRepository }, use) => {
    const origin = await startOrigin(originRepository);
    try {
      await use(origin);
    } finally {
      origin.cleanup();
    }
  },
  home: async ({ origin }, use) => use(path.join(origin.machine, "home")),
  folder: async ({ home }, use) => use(localFolder("~/git/open-dough", home)),
  store: async ({ home }, use) => use(startStore("execution", home)),
  inputs: async ({ home, store }, use) => {
    const bin = path.join(home, "bin");
    mkdirSync(bin);
    // The preflight checks for an executable; the start does not run the host.
    writeFileSync(path.join(bin, "claude"), "", { mode: 0o755 });
    await use({
      store: () => store,
      env: {
        ...process.env,
        HOME: home,
        PATH: `${bin}${path.delimiter}${process.env["PATH"] ?? ""}`,
      },
    });
  },
});
