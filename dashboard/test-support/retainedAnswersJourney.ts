// Each test owns the machine where its pinned reads survive process restarts.

import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test as base } from "./dashboardTest.ts";
import { defaultRepository as repository } from "./publishedOriginBasics.ts";

export { expect };

// A machine directory each test owns, outliving every server it starts.
export const test = base.extend<{ machine: string }>({
  // Playwright's fixture API requires the empty destructuring pattern.
  // eslint-disable-next-line no-empty-pattern
  machine: async ({}, use) => {
    const machine = mkdtempSync(path.join(tmpdir(), "dough-retained-"));
    await use(machine);
    rmSync(machine, { recursive: true, force: true });
  },
});

export const storeOn = (machine: string) =>
  path.join(machine, "home", ".open-dough", "dashboard", "retained-answers");

// The store file for a memo key (../server/pinnedTexts.ts).
export const entryFile = (machine: string, revision: string, entry: string) =>
  path.join(
    storeOn(machine),
    `${createHash("sha256").update(`${repository}\0${revision}\0${entry}`).digest("hex")}.json`,
  );
