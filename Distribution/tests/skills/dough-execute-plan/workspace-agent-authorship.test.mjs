// The developer an agent-enabled commit credits must be a usable committer
// distinct from the agent: a malformed or the agent's own configured
// committer is refused before any commit. A Take refused for a missing
// developer, and credited once one is configured, is proved through the real
// startup command in workspace-publication-startup-agent-credit.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { makeMe } from "../../support/makeMe.mjs";
import { materializeLocalCheckout } from "../../support/repository-fixture.mjs";
import { git } from "./publication-test-fixtures.mjs";
import {
  creditDeveloper,
  DeveloperIdentityRefused,
} from "../../../src/skills/dough-execute-plan/scripts/workspace-agent-authorship.mjs";

const yui = { agent: "Yui-chan", email: "yui-chan@example.org" };

for (const { committer, name, email, refusal } of [
  {
    committer: "a malformed email",
    name: "Dana Developer",
    email: "dana-at-example",
    refusal: /malformed.*dana-at-example/,
  },
  {
    committer: "the agent's own name",
    name: "Yui-chan",
    email: "dana@example.org",
    refusal: /agent's own/,
  },
  {
    committer: "the agent's own email",
    name: "Dana Developer",
    email: "YUI-CHAN@example.org",
    refusal: /agent's own/,
  },
])
  test(`a committer with ${committer} cannot be credited beside the agent`, async (t) => {
    const { integration } = await materializeLocalCheckout(
      t,
      makeMe.aRepository.please(),
    );
    await git(integration, "config", "user.name", name);
    await git(integration, "config", "user.email", email);
    await assert.rejects(
      creditDeveloper(integration, "Take\n", yui),
      (error) => {
        assert.ok(error instanceof DeveloperIdentityRefused);
        assert.match(error.message, refusal);
        return true;
      },
    );
  });
