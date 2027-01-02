// Consumers can use a token variable or the login stored by `gh`. Separate
// login sources share no rate limits or calls. A change of login invalidates
// outstanding answers.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { startConsumer } from "./github-request-consumer-test-fixtures.mjs";
import { enterEnvironment } from "./fixture-teardown-test-fixtures.mjs";
import { GitHubRequests } from "../../../src/skills/dough-execute-plan/scripts/github-requests.mjs";
import { until } from "./ci-github-test-fixtures.mjs";
import {
  endpointOf,
  log,
  loginMachine,
} from "./github-request-login-test-fixtures.mjs";
import { EndpointBinding } from "../../../src/skills/dough-execute-plan/scripts/github-request-owner-endpoint.mjs";
import { processGone } from "./github-request-owner-test-fixtures.mjs";

test("finding an endpoint never asks gh for credentials", async (t) => {
  const machine = loginMachine(t);
  await endpointOf(machine.stored("alice").env);
  await endpointOf(machine.withToken("alice").env);
  assert.equal(
    existsSync(join(machine.github.env.CI_GH_FIXTURE, "credential-read")),
    false,
  );
});

test("endpoint selection never reads an environment credential, even with a stored login", async (t) => {
  const machine = loginMachine(t);
  const stored = machine.stored("alice");
  for (const name of [
    "GH_TOKEN",
    "GITHUB_TOKEN",
    "GH_ENTERPRISE_TOKEN",
    "GITHUB_ENTERPRISE_TOKEN",
  ]) {
    const env = { ...stored.env };
    Object.defineProperty(env, name, {
      enumerable: true,
      get() {
        assert.fail(`endpoint selection read ${name}`);
      },
    });
    assert.notEqual(await endpointOf(env), await endpointOf(stored.env));
  }
});

test("environment credentials keep rate limits local to each consumer", async (t) => {
  const machine = loginMachine(t);
  const alice = machine.withToken("alice");
  const first = alice.consumer();
  const second = alice.consumer();
  machine.github.limit(1, "jobs/1/", 600, "alice");

  assert.equal((await first.ask(log(1)).settled).failure.kind, "rate-limited");
  assert.equal((await first.ask(log(2)).settled).failure.kind, "held-back");
  assert.equal((await second.ask(log(3)).settled).body, "the log for alice");
  assert.deepEqual(machine.asked("alice"), ["1", "3"]);
});

test("a private owner ends after its consumer exits during a rate limit", async (t) => {
  const machine = loginMachine(t);
  const consumer = machine.withToken("alice").consumer();
  machine.github.limit(1, "jobs/1/", 600, "alice");
  assert.equal(
    (await consumer.ask(log(1)).settled).failure.kind,
    "rate-limited",
  );
  const [owner] = machine.owners();

  consumer.kill();

  await until(() => processGone(owner.pid), "the private owner ended", 5000);
});

test("returning from a stored login cannot reuse a previous token owner", async (t) => {
  const machine = loginMachine(t);
  const stored = machine.stored("carol");
  enterEnvironment(t, {
    ...stored.env,
    GH_TOKEN: machine.withToken("alice").env.GH_TOKEN,
    DOUGH_GITHUB_REQUEST_OWNER_IDLE_MS: "10000",
  });
  const client = new GitHubRequests({ boundMs: 10000, backoffBaseMs: 60000 });
  machine.github.teardown.defer(() => client.disconnect());
  const signal = new AbortController().signal;

  const first = await client.request(log(1), signal);
  delete process.env.GH_TOKEN;
  const middle = await client.request(log(2), signal);
  process.env.GH_TOKEN = machine.withToken("bob").env.GH_TOKEN;
  const last = await client.request(log(3), signal);

  assert.equal(first.body, "the log for alice");
  assert.equal(middle.body, "the log for carol");
  assert.equal(last.body, "the log for bob");
});

test("a new request source uses the current environment login after a token change", async (t) => {
  const machine = loginMachine(t);
  const alice = machine.withToken("alice");
  const bob = machine.withToken("bob");
  enterEnvironment(t, alice.env);
  const client = new GitHubRequests({ boundMs: 10000, backoffBaseMs: 60000 });
  machine.github.teardown.defer(() => client.disconnect());
  const signal = new AbortController().signal;

  const first = await client.request(log(1), signal);
  process.env.GH_TOKEN = bob.env.GH_TOKEN;
  const next = new GitHubRequests({ boundMs: 10000, backoffBaseMs: 60000 });
  machine.github.teardown.defer(() => next.disconnect());
  const second = await next.request(log(1), signal);

  assert.equal(first.body, "the log for alice");
  assert.equal(second.body, "the log for bob");
});

test("each host, configuration and environment credential has a separate endpoint", async (t) => {
  const machine = loginMachine(t);
  const alice = machine.withToken("alice").env;
  const stored = machine.stored("alice");
  const binding = new EndpointBinding(stored.env);
  const initial = await binding.directory();
  assert.equal(initial, await endpointOf(stored.env));
  assert.notEqual(initial, await endpointOf(alice));
  assert.notEqual(
    initial,
    await endpointOf({
      ...stored.env,
      GH_CONFIG_DIR: machine.github.env.CI_GH_FIXTURE,
    }),
  );
  assert.equal(
    await endpointOf({ ...stored.env, GH_HOST: "GitHub.com" }),
    initial,
  );
  assert.notEqual(await endpointOf(alice), await endpointOf(alice));
  assert.notEqual(await endpointOf({ ...stored.env, GH_TOKEN: "" }), initial);
  const others = [
    machine.withToken("bob").env,
    { ...alice, GH_HOST: "github.example" },
    machine.github.env,
  ];
  for (const other of others)
    assert.notEqual(await endpointOf(other), await endpointOf(alice));

  stored.login("bob");
  assert.notEqual(await binding.directory(), initial);
  assert.equal(await binding.directory(), await endpointOf(stored.env));
  // Its name and everything kept beside it say nothing of the token.
  assert.doesNotMatch(await binding.directory(), /secret|alice|bob/);
});

test("two configurations with the same stored username do not share permissions", async (t) => {
  const first = loginMachine(t).stored("alice");
  const second = loginMachine(t).stored("alice");
  const other = { ...first.env, GH_CONFIG_DIR: second.env.GH_CONFIG_DIR };
  assert.notEqual(await endpointOf(first.env), await endpointOf(other));
});

test("each consumer resolves a relative gh configuration before its owner changes directory", async (t) => {
  const machine = loginMachine(t);
  const first = machine.stored("alice");
  const second = loginMachine(t).stored("alice");
  const env = {
    ...first.env,
    GH_CONFIG_DIR: basename(first.env.GH_CONFIG_DIR),
  };
  const consumer = (login) =>
    startConsumer(
      env,
      machine.github.teardown,
      dirname(login.env.GH_CONFIG_DIR),
    );

  const a = await consumer(first).ask(log(1)).settled;
  const b = await consumer(second).ask(log(2)).settled;

  assert.equal(a.body, "the log for alice");
  assert.equal(b.body, "the log for alice");
  assert.equal(machine.owners().length, 2);
});

test("a login switched while calls are outstanding answers none of them: each is asked again under the new login", async (t) => {
  const machine = loginMachine(t, { holdLogs: true });
  const stored = machine.stored("alice");
  const consumer = stored.consumer();
  const jobs = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const waits = jobs.map((job) => consumer.ask(log(job)));
  await consumer.reached();
  await until(() => machine.asked("alice").length === 8, "eight were asked");
  const [earlier] = machine.owners();

  stored.login("bob");
  machine.github.releaseLogs();
  for (const { settled } of waits)
    assert.deepEqual(await settled, {
      settled: (await settled).settled,
      status: 200,
      body: "the log for bob",
    });
  // The ninth waited its turn under the earlier login and was never asked
  // under it; no failed call was told for an answer nobody was given.
  assert.equal(machine.asked("alice").length, 8);
  assert.deepEqual(machine.asked("bob").toSorted(), jobs.map(String));
  assert.deepEqual(consumer.failed, ["failed"]);
  await until(() => processGone(earlier.pid), "the earlier owner ended");
});

test("a rate limit holds its login after a switch away and back, and never the login switched to or a process started under it", async (t) => {
  const machine = loginMachine(t);
  const stored = machine.stored("alice");
  const consumer = stored.consumer();
  machine.github.limit(1, "jobs/1/", 600, "alice");
  assert.equal(
    (await consumer.ask(log(1)).settled).failure.kind,
    "rate-limited",
  );
  const [limited] = machine.owners();

  stored.login("bob");
  assert.equal((await consumer.ask(log(2)).settled).body, "the log for bob");
  const restarted = stored.consumer();
  assert.equal((await restarted.ask(log(3)).settled).body, "the log for bob");

  stored.login("alice");
  const held = await consumer.ask(log(4)).settled;
  assert.equal(held.failure.kind, "held-back");
  assert.ok(held.failure.waitSeconds > 590 && held.failure.waitSeconds <= 600);
  assert.equal(processGone(limited.pid), false);
  assert.deepEqual(
    machine
      .owners()
      .filter((owner) => dirname(owner.file) === limited.directory),
    [limited],
  );
  assert.deepEqual(machine.asked("alice"), ["1"]);
  assert.deepEqual(machine.asked("bob"), ["2", "3"]);
});
