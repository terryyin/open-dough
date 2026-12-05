// @ts-check
// Release sources that several shell checks build through release-source.mjs.

/** @typedef {import("./release-source.mjs").ReleaseSourceFacts} ReleaseSourceFacts */

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { openDoughSource } from "./releaseTestData.mjs";

// A small release ships the updater and one other skill, so a check that
// tags several releases copies a few files instead of the whole payload.
const smallReleaseRemoves = readdirSync(
  join(openDoughSource, "Distribution/src/skills"),
).filter((skill) => !["dough-update", "dough-adr-awareness"].includes(skill));

/** @param {string} version @param {string} taggedAt */
const smallRelease = (version, taggedAt) => ({
  name: `small release ${version}`,
  release: {
    version,
    taggedAt,
    marker: `payload-${version}`,
    removed: smallReleaseRemoves,
  },
});

/** @type {Readonly<Record<string, ReleaseSourceFacts>>} */
export const releaseSources = {
  // Small releases 0.1.1, 0.1.2 and the numerically latest 0.1.10, tagged
  // before the others.
  small: {
    revisions: [
      smallRelease("0.1.1", "2026-06-01T00:00:00"),
      smallRelease("0.1.2", "2026-09-01T00:00:00"),
      smallRelease("0.1.10", "2020-01-01T00:00:00"),
    ],
  },
  // A small 0.1.2 tag whose VERSION says 0.1.8, under a small 0.1.10.
  "small mismatch": {
    revisions: [
      {
        ...smallRelease("0.1.2", "2026-06-01T00:00:00"),
        files: { VERSION: "0.1.8\n" },
      },
      smallRelease("0.1.10", "2020-01-01T00:00:00"),
    ],
  },
  // A project's own origin remote: a small 9.9.9 that must never be read in
  // place of the recorded source.
  "client origin": {
    revisions: [smallRelease("9.9.9", "2026-09-08T00:00:00")],
  },
  // The numerically latest release, 0.1.10, is tagged before 0.1.1 and 0.1.2,
  // under an untagged head whose VERSION is higher still.
  latest: {
    revisions: [
      {
        name: "release 0.1.1",
        release: {
          version: "0.1.1",
          taggedAt: "2026-06-01T00:00:00",
          marker: "payload-0.1.1",
        },
      },
      {
        name: "release 0.1.2",
        release: {
          version: "0.1.2",
          taggedAt: "2026-09-01T00:00:00",
          marker: "payload-0.1.2",
        },
      },
      {
        name: "release 0.1.10",
        release: {
          version: "0.1.10",
          taggedAt: "2020-01-01T00:00:00",
          marker: "payload-0.1.10",
        },
      },
      {
        name: "divergent branch head",
        files: { VERSION: "0.9.9\n", BRANCH_HEAD: "divergent-branch\n" },
      },
    ],
  },
};
