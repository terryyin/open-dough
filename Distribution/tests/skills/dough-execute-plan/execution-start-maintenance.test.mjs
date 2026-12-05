// What accepted admission withdraws from the originating checkout: a drafted
// file or story section exactly as it was published goes back to what the
// checkout's revision holds, and a draft edited, re-moded or staged after
// drafting stays as it is. The real startup command's withdrawal and refresh
// are proved in workspace-publication-admission*.test.mjs.
import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  queuedReadyRepository,
  reviewedStorySeed,
  storyA,
  storyB,
  storySeed,
} from "../../support/queued-repository.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { git } from "./publication-test-fixtures.mjs";
import {
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import { withdrawPublishedDrafts } from "../../../src/skills/dough-execute-plan/scripts/execution-start-maintenance.mjs";

const seedN = ".planning/seeds/N.md";
const seedA = ".planning/seeds/A.md";
const seedB = ".planning/seeds/B.md";
const recorded = (source, { link, identity }) =>
  withFacts(source, link, identity, "unselected");
// `source` with a new recorded section for `story`.
const withStory = (source, story) =>
  recorded(
    `${source}\n${storySection(story.link.split("#")[1], story.identity, "Drafted", "Deliver it.")}`,
    story,
  );
const slow = { link: "seeds/N.md#slow", identity: "SEED-N#slow" };
const later = { link: "seeds/A.md#later", identity: "SEED-A#later" };
const seedNText = withStory("", slow);
const seedAText = reviewedStorySeed(storyA);

// The checkout at `from` (files over the queued ready stories) with `path`
// drafted as admission then published it as `publish`.
async function admittedDraft(t, from, path, publish) {
  const trunk = await materializeLocalCheckout(
    t,
    queuedReadyRepository()
      .withRevision("drafted-from", { files: from })
      .withRevision("published", { files: { [path]: publish } })
      .please(),
  );
  const drafted = trunk.revisions["drafted-from"];
  await git(trunk.integration, "reset", "-q", "--hard", drafted);
  writeDraft(trunk, path, publish);
  return trunk;
}

const withdraw = ({ integration, revisions }, link) =>
  withdrawPublishedDrafts(
    { integration, repository: integration, target: "main", link },
    revisions.published,
  );

test("an unchanged drafted new seed is withdrawn", async (t) => {
  const trunk = await admittedDraft(t, {}, seedN, seedNText);
  await withdraw(trunk, slow.link);
  assert.equal(existsSync(join(trunk.integration, seedN)), false);
});

test("an admitted section of an existing seed goes back to the checkout's version while sibling drafts stay", async (t) => {
  const tidy = { link: "seeds/B.md#tidy", identity: "SEED-B#tidy" };
  const unrecorded = `${storySeed(storyB, "Execute B.")}\n${storySection("tidy", tidy.identity, "Tidy B", "Tidy the B wording.")}`;
  const trunk = await admittedDraft(
    t,
    { [seedB]: unrecorded },
    seedB,
    recorded(unrecorded, tidy),
  );
  const sibling = unrecorded.replace("Execute B.", "Local sibling draft.");
  writeDraft(trunk, seedB, recorded(sibling, tidy));
  await withdraw(trunk, tidy.link);
  assert.equal(readFileSync(join(trunk.integration, seedB), "utf8"), sibling);
});

// Each row drafts `publish` at `path` from `from`, then changes the draft
// with `edit` after admission published it.
for (const { change, from, path, link, publish, edit } of [
  {
    change: "content",
    from: {},
    path: seedN,
    link: slow.link,
    publish: seedNText,
    edit: (trunk) =>
      writeDraft(trunk, seedN, seedNText.replace("Deliver it.", "Later.")),
  },
  {
    change: "mode",
    from: {},
    path: seedN,
    link: slow.link,
    publish: seedNText,
    edit: (trunk) => chmodSync(join(trunk.integration, seedN), 0o755),
  },
  {
    change: "staged",
    from: {},
    path: seedN,
    link: slow.link,
    publish: seedNText,
    edit: (trunk) => git(trunk.integration, "add", seedN),
  },
  {
    change: "separator-only",
    from: { [seedA]: seedAText },
    path: seedA,
    link: later.link,
    publish: withStory(seedAText, later),
    edit: (trunk) =>
      writeDraft(trunk, seedA, `${withStory(seedAText, later)}\n`),
  },
])
  test(`a draft's ${change} change after admission stays as it is`, async (t) => {
    const trunk = await admittedDraft(t, from, path, publish);
    await edit(trunk);
    const file = join(trunk.integration, path);
    const before = [readFileSync(file, "utf8"), statSync(file).mode];
    await withdraw(trunk, link);
    assert.deepEqual([readFileSync(file, "utf8"), statSync(file).mode], before);
  });
