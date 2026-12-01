// An early Claude Code binding deleted before its attempt settles stays
// deleted: a late native bind is refused, the attempt keeps that its
// reporting was deleted, and a later report is refused. The held launch's
// settlement is held after the native binding.
import { expect, test } from "vitest";
import { bindRecord } from "../../server/launchRecordBinding.ts";
import { deleteRecord, keptRecords } from "../../server/launchRecordStore.ts";
import { heldClaudeCompletion } from "../support/heldClaudeCompletion.ts";

const { claude, heldLaunch, report, reportEarly } = heldClaudeCompletion();

test("a deleted early Claude Code binding cannot be resurrected before its attempt settles", async () => {
  const launch = await heldLaunch({ holdSettlement: true });
  const receipt = await reportEarly(launch);

  claude().releaseHeldClaude();
  await expect
    .poll(() => keptRecords("open-dough"))
    .toMatchObject([{ completion: { receipt } }]);
  expect((await launch.kept())?.outcome).toBeUndefined();
  const [record] = await keptRecords("open-dough");
  if (record === undefined) throw new Error("No early binding");

  expect(await deleteRecord("open-dough", record.session)).toBe(true);
  await expect(
    bindRecord("open-dough", {
      ...record,
      completion: undefined,
      doneAt: undefined,
    }),
  ).rejects.toThrow("The reporting session was deleted");
  expect(await keptRecords("open-dough")).toEqual([]);
  expect((await launch.kept())?.reportingDeletedAt).toBeDefined();
  expect((await launch.kept())?.outcome).toBeUndefined();

  launch.releaseSettlement();
  await launch.settled;
  await expect(report(launch)).rejects.toThrow();
  expect(await keptRecords("open-dough")).toEqual([]);
});
