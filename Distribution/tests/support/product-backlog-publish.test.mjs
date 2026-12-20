// Publishing a drafted priority order to a real bare origin whose backlog has
// moved on since the draft's base.
import assert from "node:assert/strict";
import { test } from "node:test";
import { publishBacklogOrder } from "../../src/skills/dough-product-backlog/scripts/product-backlog-publish.mjs";
import { git } from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "./makeMe.mjs";
import { backlogOf } from "./product-backlog-fixture.mjs";
import { list, mergeBacklog, named } from "./product-backlog-merge-fixture.mjs";
import {
  integrationDeveloper,
  materializeRepository,
} from "./repository-fixture.mjs";
import { backlogPath } from "./repositoryTestData.mjs";

const peer = "peer.md";

// The publisher commits as the machine's configured developer. The test runner
// hides that configuration, so this file states one for its own process.
const { name, email } = integrationDeveloper;
Object.assign(process.env, {
  GIT_AUTHOR_NAME: name,
  GIT_AUTHOR_EMAIL: email,
  GIT_COMMITTER_NAME: name,
  GIT_COMMITTER_EMAIL: email,
});

// Origin moved from the queue A, B, C to `published`, or to no backlog when
// that is null, beside a peer file.
async function originMovedTo(t, published) {
  const { origin, revisions, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withRevision("base", {
        files: {
          [backlogPath]: mergeBacklog({ queued: "ABC" }),
          [peer]: "First version.\n",
        },
      })
      .withRevision("moved", {
        files: {
          ...(published && { [backlogPath]: mergeBacklog(published) }),
          [peer]: "Second version.\n",
        },
        remove: published ? [] : [backlogPath],
      })
      .please(),
  );
  t.after(cleanup);
  const read = async (...args) => (await git(origin, ...args)).stdout;
  return {
    moved: revisions.moved,
    read,
    tip: async () => (await read("rev-parse", "refs/heads/main")).trim(),
    save: (letters) =>
      publishBacklogOrder({
        origin,
        branch: "main",
        backlogPath,
        baseRevision: revisions.base,
        identities: [...letters].map(named),
      }),
  };
}

test("a draft over a compatible change publishes one commit on the fetched tip", async (t) => {
  const { moved, read, tip, save } = await originMovedTo(t, {
    taken: "C",
    queued: "ABD",
  });

  const result = await save("BAC");

  const published = await tip();
  assert.deepEqual(result, { status: "accepted", revision: published });
  assert.equal(
    (await read("rev-list", "--parents", `${moved}..${published}`)).trim(),
    `${published} ${moved}`,
  );
  assert.equal(
    await read("show", `${published}:${backlogPath}`),
    backlogOf(list("C"), list("BAD")),
  );
  assert.equal(await read("show", `${published}:${peer}`), "Second version.\n");
});

test("a conflicting draft publishes nothing and names the dispute and trunk revision", async (t) => {
  const { moved, tip, save } = await originMovedTo(t, { queued: "AB" });

  assert.deepEqual(await save("CAB"), {
    status: "conflict",
    message: "Your order and the one on origin disagree about “Story C”.",
    incoming: moved,
  });
  assert.equal(await tip(), moved);
});

test("an order origin already holds is accepted without another commit", async (t) => {
  const { moved, tip, save } = await originMovedTo(t, { queued: "BAC" });

  assert.deepEqual(await save("BAC"), { status: "accepted", revision: moved });
  assert.equal(await tip(), moved);
});

test("a draft of a backlog origin no longer has fails and publishes nothing", async (t) => {
  const { moved, tip, save } = await originMovedTo(t, null);

  const result = await save("BAC");

  assert.equal(result.status, "failed");
  assert.match(result.message, /no backlog at the configured path/);
  assert.equal(await tip(), moved);
});
