// What accepted admission withdraws from the originating checkout: a drafted
// file or story section exactly as it was published goes back to what the
// checkout's revision holds, and a draft edited, re-moded or staged after
// drafting stays as it is; each published path is named withdrawn or kept.
// Also which supplied checkouts a start refreshes.
// The real startup command's withdrawal and refresh are proved in
// workspace-publication-admission*.test.mjs.
import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  queuedReadyRepository,
  reviewedStorySeed,
  storyA,
  storyB,
  storySeed,
} from "../../support/queued-repository.mjs";
import {
  materializeLocalCheckout,
  materializeRepository,
} from "../../support/repository-fixture.mjs";
import { git } from "./publication-test-fixtures.mjs";
import {
  storySection,
  withFacts,
  writeDraft,
} from "./workspace-publication-admission-fixtures.mjs";
import { withdrawPublishedDrafts } from "../../../src/skills/dough-execute-plan/scripts/execution-admission-withdrawal.mjs";
import { maintenance } from "../../../src/skills/dough-execute-plan/scripts/execution-start-maintenance.mjs";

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

const withdraw = ({ integration, revisions }, { link, identity }) =>
  withdrawPublishedDrafts(
    { integration, repository: integration, link, identity },
    revisions.published,
  );

const withdrawn = (path) => ({ withdrawn: [path], kept: [] });
const kept = (path) => ({ withdrawn: [], kept: [path] });

test("an unchanged drafted new seed is withdrawn", async (t) => {
  const trunk = await admittedDraft(t, {}, seedN, seedNText);
  assert.deepEqual(await withdraw(trunk, slow), withdrawn(seedN));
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
  assert.deepEqual(await withdraw(trunk, tidy), withdrawn(seedB));
  assert.equal(readFileSync(join(trunk.integration, seedB), "utf8"), sibling);
  // A later start finds the section already gone, though its sibling is staged.
  await git(trunk.integration, "add", seedB);
  assert.deepEqual(await withdraw(trunk, tidy), withdrawn(seedB));
});

test("a new section is withdrawn from an existing seed while a sibling draft that names its story stays", async (t) => {
  const trunk = await admittedDraft(
    t,
    { [seedA]: seedAText },
    seedA,
    withStory(seedAText, later),
  );
  const sibling = seedAText.replace(
    "Execute A.",
    `Execute A after [${later.identity}](#later).`,
  );
  assert.notEqual(sibling, seedAText);
  writeDraft(trunk, seedA, withStory(sibling, later));
  assert.deepEqual(await withdraw(trunk, later), withdrawn(seedA));
  assert.equal(readFileSync(join(trunk.integration, seedA), "utf8"), sibling);
});

test("an admission of an already published story names no draft", async (t) => {
  const trunk = await admittedDraft(
    t,
    { [seedA]: seedAText },
    seedN,
    seedNText,
  );
  assert.deepEqual(
    await withdraw(trunk, { link: storyA.href, identity: storyA.identity }),
    { withdrawn: [], kept: [] },
  );
});

// Each row drafts `publish` at `path` from `from`, then changes the draft
// with `edit` after admission published it.
for (const { change, from, path, story, publish, edit } of [
  {
    change: "content",
    from: {},
    path: seedN,
    story: slow,
    publish: seedNText,
    edit: (trunk) =>
      writeDraft(trunk, seedN, seedNText.replace("Deliver it.", "Later.")),
  },
  {
    change: "mode",
    from: {},
    path: seedN,
    story: slow,
    publish: seedNText,
    edit: (trunk) => chmodSync(join(trunk.integration, seedN), 0o755),
  },
  {
    change: "staged",
    from: {},
    path: seedN,
    story: slow,
    publish: seedNText,
    edit: (trunk) => git(trunk.integration, "add", seedN),
  },
  {
    change: "staged-only",
    from: { [seedA]: seedAText },
    path: seedA,
    story: later,
    publish: withStory(seedAText, later),
    edit: async (trunk) => {
      await git(trunk.integration, "add", seedA);
      writeDraft(trunk, seedA, seedAText);
    },
  },
  {
    change: "separator-only",
    from: { [seedA]: seedAText },
    path: seedA,
    story: later,
    publish: withStory(seedAText, later),
    edit: (trunk) =>
      writeDraft(trunk, seedA, `${withStory(seedAText, later)}\n`),
  },
  {
    change: "anchor",
    from: { [seedA]: seedAText },
    path: seedA,
    story: later,
    publish: withStory(seedAText, later),
    edit: (trunk) =>
      writeDraft(
        trunk,
        seedA,
        withStory(seedAText, later).replace('id="later"', 'id="soon"'),
      ),
  },
])
  test(`a draft's ${change} change after admission stays as it is and is reported kept`, async (t) => {
    const trunk = await admittedDraft(t, from, path, publish);
    await edit(trunk);
    const file = join(trunk.integration, path);
    const before = [readFileSync(file, "utf8"), statSync(file).mode];
    assert.deepEqual(await withdraw(trunk, story), kept(path));
    assert.deepEqual([readFileSync(file, "utf8"), statSync(file).mode], before);
  });

for (const { state, enter } of [
  {
    state: "a commit of its own",
    enter: ({ integration }) =>
      git(integration, "commit", "-q", "--allow-empty", "-m", "own work"),
  },
  {
    state: "an ongoing Git operation",
    enter: ({ integration }) =>
      writeFileSync(join(integration, ".git/index.lock"), ""),
  },
])
  test(`a draft in a checkout with ${state} stays as it is and is reported kept`, async (t) => {
    const trunk = await admittedDraft(t, {}, seedN, seedNText);
    await enter(trunk);
    assert.deepEqual(await withdraw(trunk, slow), kept(seedN));
    assert.equal(
      readFileSync(join(trunk.integration, seedN), "utf8"),
      seedNText,
    );
  });

const refresh = (integration) => maintenance({ integration, target: "main" });

test("a start refreshes a linked worktree only on the target branch", async (t) => {
  const trunk = await materializeRepository(queuedReadyRepository().please());
  t.after(trunk.cleanup);
  const linked = join(trunk.fixture, "linked");
  await git(trunk.integration, "switch", "-qc", "feature");
  await git(trunk.integration, "worktree", "add", "-q", linked, "main");
  assert.equal((await refresh(linked)).result, "already current");
  await git(linked, "switch", "-q", "--detach");
  assert.deepEqual(await refresh(linked), { result: "not applicable" });
});

test("a start reports a supplied checkout it cannot read as a failed refresh", async () => {
  assert.equal((await refresh("/no/such/checkout")).reason, "refresh-failed");
});
