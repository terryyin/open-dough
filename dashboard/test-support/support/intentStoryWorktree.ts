// The published Intent locations and Story A's changes across them.

import { agentIdentity } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  queuedReadyRepository,
  storyA,
  storyB,
  takeRevision,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import { writeRevisionFiles } from "../../../Distribution/tests/support/repository-revision-files.mjs";
import type { RevisionFacts } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { dashboardDeveloper } from "./startOriginInstallation.ts";
import { git, lines } from "./storyReviewWorktree.ts";
import { intentSettingsText } from "./intentSettingsFile.ts";

// The story's changes as Review changes names each file's control.
export const changed = {
  modified: "Modified dashboard/tests/a.spec.ts",
  added: "Added dashboard/tests/boundary/b.spec.ts",
  deleted: "Deleted dashboard/tests/gone.spec.ts",
  between: "Renamed dashboard/tests/between/moved.spec.ts → tests/moved.sh",
  into: "Renamed scripts/arriving.spec.ts → dashboard/tests/arriving/arriving.spec.ts",
  outOf:
    "Renamed dashboard/tests/out/leaving.spec.ts → scripts/leaving.spec.ts",
} as const;

// Intent settings naming the locations, as trunk publishes them.
export const intentSettings = makeMe.intentSettings
  .withLocations(
    makeMe.anIntentLocation
      .at("dashboard/tests")
      .ofKind("typescript", ["**/*.spec.ts"])
      .please(),
    makeMe.anIntentLocation.at("tests").ofKind("shell", ["*.sh"]).please(),
  )
  .please();

// Trunk's revision: Intent settings and the sources.
export const intentTrunkRevision = {
  message: "intent locations and tests",
  files: {
    ".planning/open-dough.json": intentSettingsText(intentSettings),
    "dashboard/tests/a.spec.ts": lines("a"),
    "dashboard/tests/gone.spec.ts": lines("gone"),
    "dashboard/tests/boundary/kept.spec.ts": lines("kept"),
    "dashboard/tests/other/c.spec.ts": lines("c"),
    "dashboard/tests/between/moved.spec.ts": lines("between"),
    "dashboard/tests/out/leaving.spec.ts": lines("leaving"),
    "scripts/arriving.spec.ts": lines("arriving"),
    "tests/check.sh": lines("check"),
    "dashboard/src/App.tsx": lines("app"),
    "docs/notes.md": lines("notes"),
  },
} satisfies RevisionFacts;

// Publishes that revision onto trunk from the execution checkout.
export function publishIntentTrunk(project: string) {
  writeRevisionFiles(project, intentTrunkRevision);
  makeMe.theWorkspace(project).commitAll(intentTrunkRevision.message).please();
  git(project, "push", "--quiet", "origin", "main");
}

export const takenIntentBranch = "claude/another-agent";

export function takenIntentChangesRepository() {
  const claimant = "Yui";
  const { agent: name, email } = agentIdentity(claimant);
  const author = { name, email };
  return queuedReadyRepository()
    .withRevision("intent trunk", intentTrunkRevision)
    .withRevision(
      "claim",
      takeRevision({
        story: storyA,
        queued: [storyB],
        agent: claimant,
        branch: takenIntentBranch,
        committer: dashboardDeveloper,
        host: "claude",
        publisher: "another-publisher",
      }),
    )
    .withRevision("change tests", {
      message: "change the tests",
      author,
      remove: [
        "dashboard/tests/gone.spec.ts",
        "dashboard/tests/between/moved.spec.ts",
        "scripts/arriving.spec.ts",
        "dashboard/tests/out/leaving.spec.ts",
        "docs/notes.md",
      ],
      files: {
        "dashboard/tests/a.spec.ts": `${lines("a")}more\n`,
        "tests/moved.sh": `${lines("between")}renamed\n`,
        "dashboard/tests/arriving/arriving.spec.ts": `${lines("arriving")}renamed\n`,
        "scripts/leaving.spec.ts": `${lines("leaving")}renamed\n`,
        "docs/renamed-notes.md": lines("notes"),
        "dashboard/src/App.tsx": `${lines("app")}more\n`,
      },
    })
    .withRevision("add remaining test", {
      message: "add the remaining story files",
      author,
      files: { "dashboard/tests/boundary/b.spec.ts": "added\n" },
    })
    .withBranch("main", "claim")
    .withBranch(takenIntentBranch, "add remaining test")
    .please();
}
