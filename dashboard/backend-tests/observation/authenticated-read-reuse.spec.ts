import { expect, onTestFinished, test } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { sessionRecordPathBeside } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import {
  publishBranch,
  publishMain,
} from "../../test-support/committedOriginRepo.ts";
import { routeOriginThroughServedHomes } from "../../test-support/support/fixtureOriginRoute.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  rawRequest,
  type RawResponse,
} from "../../test-support/support/rawHttp.ts";
import {
  readUrl,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";
import { verifiedBranchHistory } from "./verifiedBranchHistory.ts";

const { source, branch, description, planPath, seedPath, firstPlan, nextPlan } =
  verifiedBranchHistory;
function token(response: RawResponse) {
  const target = response.headers["board-content"];
  if (typeof target !== "string") throw new Error(response.body);
  return target;
}

async function boundaryFor(repository: string) {
  const { origin, github, close } = await startInProcessAuthenticatedRead();
  onTestFinished(close);
  const route = (project: string) => {
    routeOriginThroughServedHomes(github, repository, project);
  };
  route(source.repository);
  return {
    route,
    verify: (revision: string, project = source.id) =>
      verifyPublishedBacklog(
        { baseURL: origin, origin, github },
        revision,
        project,
      ),
    read: (query: string, base?: string, project = source.id) =>
      rawRequest({
        url: readUrl(origin, { source: project, query }),
        headers: { Origin: origin, ...(base && { "board-base": base }) },
      }),
  };
}

test("same-head plans at a later trunk pin still require a reachable path and a resolved branch head", async () => {
  const { origin, revisions, cleanup } =
    await materializeRepository(description);
  onTestFinished(cleanup);
  const { read, verify } = await boundaryFor(origin);
  const { trunk, resolved, advanced } = revisions;
  const plan = (
    revision: string,
    head: string,
    base?: string,
    path = planPath,
  ) =>
    read(
      `&revision=${revision}&branch=${branch}&head=${head}&path=${path}`,
      base,
    );
  await verify(trunk);
  await read(`&revision=${trunk}&branch=${branch}`);
  const first = await plan(trunk, resolved);
  expect(JSON.parse(first.body)).toMatchObject({ text: firstPlan });
  const base = token(first);

  publishMain(origin, resolved);
  await verify(resolved);
  const same = await plan(resolved, resolved, base);
  expect(JSON.parse(same.body)).toEqual({ revision: resolved, base });
  expect(same.headers["cache-control"]).toBe("no-store");
  expect((await plan(resolved, resolved, base, seedPath)).status).toBe(404);
  expect((await plan(resolved, advanced, base)).status).toBe(409);

  publishBranch(origin, branch, advanced);
  await verify(resolved);
  await read(`&revision=${resolved}&branch=${branch}`);
  const moved = await plan(resolved, advanced, base);
  expect(JSON.parse(moved.body)).toMatchObject({
    revision: advanced,
    text: nextPlan,
  });
});

test("a confirmed identical backlog answers with fresh verification time, including after a pinned read", async () => {
  const { origin, revisions, cleanup } =
    await materializeRepository(description);
  onTestFinished(cleanup);
  const { read } = await boundaryFor(origin);
  const first = await read("&fresh=1");
  const base = token(first);
  const pinned = await read(`&revision=${revisions.trunk}`, base);
  expect(JSON.parse(pinned.body)).toEqual({ revision: revisions.trunk, base });
  const checked = await read("&fresh=1", token(pinned));
  const initial = JSON.parse(first.body) as { askedAt: string };
  const current = JSON.parse(checked.body) as { askedAt: string };
  expect(Date.parse(current.askedAt)).toBeGreaterThan(
    Date.parse(initial.askedAt),
  );
  expect(current).not.toHaveProperty("backlog");
});

test("session edits omit removed records, replace changed data, and refuse foreign or unavailable baselines", async () => {
  const one = makeMe.aSessionRecord
    .identifiedBy("11111111-cafe-4000-8000-112233445566")
    .please();
  const two = makeMe.aSessionRecord
    .identifiedBy("22222222-cafe-4000-8000-112233445566")
    .please();
  const three = makeMe.aSessionRecord
    .identifiedBy("33333333-cafe-4000-8000-112233445566")
    .please();
  const path = (record: typeof one) =>
    sessionRecordPathBeside(source.backlogPath, record.sessionId);
  const edited = makeMe.aSessionRecord
    .identifiedBy(two.sessionId)
    .sharingCheckout()
    .please();
  const { origin, revisions, cleanup } = await materializeRepository(
    makeMe.aRepository
      .withRevision("first", {
        files: Object.fromEntries(
          [one, two, three].map((record) => [
            path(record),
            JSON.stringify(record),
          ]),
        ),
      })
      .withRevision("next", {
        remove: [path(one)],
        files: { [path(two)]: JSON.stringify(edited) },
      })
      .withBranch("main", "first")
      .please(),
  );
  onTestFinished(cleanup);
  const { read, verify, route } = await boundaryFor(origin);
  const listing = (revision: string, base?: string, project?: string) =>
    read(`&revision=${revision}&sessions=published`, base, project);
  await verify(revisions.first);
  const base = token(await listing(revisions.first));
  publishMain(origin, revisions.next);
  await verify(revisions.next);
  const changed = await listing(revisions.next, base);
  expect(token(changed)).not.toBe(base);
  expect(JSON.parse(changed.body)).toEqual({
    revision: revisions.next,
    base,
    count: 2,
    order: [edited, [2, 1]],
  });

  const other = makeMe.aPublishedSource.pygardon.please();
  route(other.repository);
  await verify(revisions.next, other.id);
  const foreign = await listing(revisions.next, base, other.id);
  const missing = await listing(revisions.next, "0".repeat(64));
  for (const full of [foreign, missing])
    expect(JSON.parse(full.body)).toEqual({
      revision: revisions.next,
      sessions: [edited, three],
    });
});
