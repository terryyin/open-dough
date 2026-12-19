// Separate consumer processes asking one instrumented `gh` under different
// logins -- a token variable's, or the one `gh` stores, which a test switches
// as `gh auth switch` does: separate login sources share
// no rate-limit wait and no call,
// and a call asked under a login that has since changed answers nobody.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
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
    await endpointOf({ ...alice, GH_HOST: "GitHub.com" }),
    await endpointOf(alice),
  );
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
