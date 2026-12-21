import { expect, onTestFinished, test } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import {
  publishBranch,
  publishMain,
} from "../../test-support/committedOriginRepo.ts";
import { boundaryFor, contentToken } from "../support/heldBoardReads.ts";
import { verifiedBranchHistory } from "./verifiedBranchHistory.ts";

const { branch, description, planPath, seedPath, firstPlan, nextPlan } =
  verifiedBranchHistory;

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
  const base = contentToken(first);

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
  const base = contentToken(first);
  const pinned = await read(`&revision=${revisions.trunk}`, base);
  expect(JSON.parse(pinned.body)).toEqual({ revision: revisions.trunk, base });
  const checked = await read("&fresh=1", contentToken(pinned));
  const initial = JSON.parse(first.body) as { askedAt: string };
  const current = JSON.parse(checked.body) as { askedAt: string };
  expect(Date.parse(current.askedAt)).toBeGreaterThan(
    Date.parse(initial.askedAt),
  );
  expect(current).not.toHaveProperty("backlog");
});
