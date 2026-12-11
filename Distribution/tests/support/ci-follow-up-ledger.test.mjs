import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  followUpKey,
  readFollowUps,
} from "../../../dashboard/server/ciFollowUpStore.ts";
import { updateRepeat } from "../../../dashboard/server/ciFollowUpRetention.ts";
import {
  registerFollowUpReceipt,
  spendRepeat,
} from "../../../dashboard/server/ciFollowUpAdmission.ts";
import { repeatLedgerFacts } from "./ciFollowUpLedgerFacts.mjs";
import { makeMe } from "./makeMe.mjs";
import {
  holdLedgerBytes,
  repeatMachine,
  ledgerProcess,
  runLedgerProcess,
} from "./ciFollowUpMachineTest.mjs";

const inputs = repeatLedgerFacts;
test("a saved untagged GitHub request remains spent and readable after upgrade", async (t) => {
  const machine = repeatMachine(t),
    facts = inputs();
  await registerFollowUpReceipt(facts.project, facts.landing);
  await spendRepeat(facts.project, facts.landing, facts.request);
  const legacy = JSON.parse(readFileSync(machine.file, "utf8"));
  const key = followUpKey(facts.project, facts.landing);
  delete legacy.landings[key].request.provider;
  holdLedgerBytes(machine, JSON.stringify(legacy));
  const read = await readFollowUps();
  assert.deepEqual(read.document.landings[key].request, {
    ...facts.request,
    provider: "github",
  });
  assert.equal(
    await spendRepeat(facts.project, facts.landing, facts.request),
    false,
  );
});

test("after an upgrade each earlier receipt keeps its recorded admission and a newly recorded receipt is spent once", async (t) => {
  const machine = repeatMachine(t),
    unadmitted = inputs({ revision: "a".repeat(40) }),
    admitted = inputs({ revision: "d".repeat(40) }),
    fresh = inputs({ revision: "c".repeat(40) }),
    unrecorded = inputs({ revision: "e".repeat(40) });
  const earlier = (facts, eligible) => [
    followUpKey(facts.project, facts.landing),
    makeMe.aCiFollowUpEntry
      .with({
        project: facts.project,
        revision: facts.landing.revision,
        target: facts.landing.target,
        receipts: [facts.landing.receipt],
        eligible,
      })
      .please(),
  ];
  holdLedgerBytes(
    machine,
    JSON.stringify({
      landings: Object.fromEntries([
        earlier(unadmitted, false),
        earlier(admitted, true),
      ]),
    }),
  );
  await registerFollowUpReceipt(fresh.project, fresh.landing);
  assert.equal(
    await spendRepeat(
      unadmitted.project,
      unadmitted.landing,
      unadmitted.request,
    ),
    false,
  );
  assert.equal(
    await spendRepeat(admitted.project, admitted.landing, admitted.request),
    true,
  );
  assert.equal(
    await spendRepeat(fresh.project, fresh.landing, fresh.request),
    true,
  );
  assert.equal(
    await spendRepeat(fresh.project, fresh.landing, fresh.request),
    false,
  );
  assert.equal(
    await spendRepeat(
      unrecorded.project,
      unrecorded.landing,
      unrecorded.request,
    ),
    false,
  );
});

test("two independent processes serialize spend; restart, duplicate aliases and workflow changes share one cap", async (t) => {
  const machine = repeatMachine(t),
    facts = inputs();
  await registerFollowUpReceipt(facts.project, facts.landing);
  const answers = await Promise.all(
    [1, 2].map(() =>
      runLedgerProcess(machine.home, { ...facts, action: "spend" }),
    ),
  );
  assert.deepEqual(answers.map((answer) => answer.answer).sort(), [
    false,
    true,
  ]);
  const alias = {
    ...facts,
    landing: {
      ...facts.landing,
      receipt: "00000000-0000-4000-8000-000000000002",
    },
    request: makeMe.aCiRepeatRequest
      .with({ ...facts.request, workflow: "changed.yml" })
      .please(),
  };
  await registerFollowUpReceipt(alias.project, alias.landing);
  assert.equal(
    (await runLedgerProcess(machine.home, { ...alias, action: "spend" }))
      .answer,
    false,
  );
  const read = await readFollowUps();
  assert.equal(
    Object.values(read.document.landings)[0].request.workflow,
    "ci.yml",
  );
});

test("interruption after durable spend and before submission never resends", async (t) => {
  const machine = repeatMachine(t),
    facts = inputs();
  await registerFollowUpReceipt(facts.project, facts.landing);
  const interrupted = ledgerProcess(machine.home, {
    ...facts,
    action: "crash-before-send",
  });
  t.after(async () => {
    if (interrupted.child.connected) interrupted.child.disconnect();
    await interrupted.terminal;
  });
  assert.equal((await interrupted.message).answer, true);
  assert.equal(
    Object.values(JSON.parse(readFileSync(machine.file, "utf8")).landings)[0]
      .request.submission.kind,
    "intent",
  );
  interrupted.child.kill("SIGKILL");
  assert.equal((await interrupted.terminal).signal, "SIGKILL");
  assert.equal(
    (await runLedgerProcess(machine.home, { ...facts, action: "spend" }))
      .answer,
    false,
  );
});

test("unreadable allowance bytes survive observer updates and spends plus restart without reset", async (t) => {
  const machine = repeatMachine(t),
    facts = inputs();
  await registerFollowUpReceipt(facts.project, facts.landing);
  await spendRepeat(facts.project, facts.landing, facts.request);
  const corrupt = '{"spent":';
  holdLedgerBytes(machine, corrupt);
  await assert.rejects(
    updateRepeat(followUpKey(facts.project, facts.landing), (request) => ({
      ...request,
      outcome: { ...request.outcome, explanation: "observer updated" },
    })),
  );
  assert.equal(readFileSync(machine.file, "utf8"), corrupt);
  await assert.rejects(
    spendRepeat(facts.project, facts.landing, facts.request),
  );
  assert.equal(readFileSync(machine.file, "utf8"), corrupt);
  assert.equal(
    (await runLedgerProcess(machine.home, { action: "read" })).answer.kind,
    "unreadable",
  );
});
