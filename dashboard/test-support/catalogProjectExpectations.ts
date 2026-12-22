// Expected catalog observations, authored independently of the published files;
// each project's revision is the one its publication commits.

import { expect } from "./dashboardTest.ts";

export const catalogExpectations = {
  openDough: {
    id: "open-dough",
    label: "Open Dough",
    repository: "terryyin/open-dough",
    ref: "main",
    taken: "Open Dough's own taken story",
    queued: "Open Dough's own queued story",
    direction: "Show Open Dough's own published direction through local gh.",
    purpose: "Read Open Dough's queued purpose at its own revision.",
    takenPath: ".planning/slice-plans/301-taken/PLAN.md",
    queuedPath: ".planning/seeds/SEED-301-queued.md",
  },
  doughnut: {
    id: "doughnut",
    label: "Doughnut",
    repository: "nerds-odd-e/doughnut",
    ref: "main",
    taken: "Doughnut's own taken story",
    queued: "Doughnut's own queued story",
    direction: "Show Doughnut's own published direction through local gh.",
    purpose: "Read Doughnut's queued purpose at its own revision.",
    takenPath: ".planning/slice-plans/302-taken/PLAN.md",
    queuedPath: ".planning/seeds/SEED-302-queued.md",
  },
  pygardon: {
    id: "pygardon",
    label: "Pygardon",
    repository: "terryyin/pygardon",
    ref: "main",
    taken: "Pygardon's own taken story",
    queued: "Pygardon's own queued story",
    direction: "Show Pygardon's own published direction through local gh.",
    purpose: "Read Pygardon's queued purpose at its own revision.",
    takenPath: ".planning/slice-plans/303-taken/PLAN.md",
    queuedPath: ".planning/seeds/SEED-303-queued.md",
  },
  terryTalks: {
    id: "terry-talks",
    label: "Terry Talks",
    repository: "terryyin/terry-talks",
    ref: "master",
    taken: "Terry Talks's own taken story",
    queued: "Terry Talks's own queued story",
    direction: "Show Terry Talks's own published direction through local gh.",
    purpose: "Read Terry Talks's queued purpose at its own revision.",
    takenPath: ".planning/slice-plans/304-taken/PLAN.md",
    queuedPath: ".planning/seeds/SEED-304-queued.md",
  },
};

export type CatalogExpectation =
  (typeof catalogExpectations)[keyof typeof catalogExpectations];

export function expectPinnedBoardReads(
  reads: readonly string[],
  expected: CatalogExpectation & { readonly revision: string },
): void {
  const pinned = reads
    .map((url) => new URL(url).searchParams)
    .filter(
      (query) => query.get("source") === expected.id && query.has("revision"),
    );
  expect(new Set(pinned.map((query) => query.get("revision")))).toEqual(
    new Set([expected.revision]),
  );
  const paths = pinned.flatMap((query) => {
    const path = query.get("path");
    return path !== null && !query.has("committed") ? [path] : [];
  });
  expect([...new Set(paths)].sort()).toEqual(
    [expected.takenPath, expected.queuedPath].sort(),
  );
  for (const [group, value] of [
    ["agents", "profiles"],
    ["done", "catalog"],
  ] as const)
    expect(
      pinned.some((query) => query.get(group) === value),
      group,
    ).toBe(true);
  // These projects show no Done story whose published sessions are needed.
  expect(pinned.filter((query) => query.has("sessions"))).toEqual([]);
}
