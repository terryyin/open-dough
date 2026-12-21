// A page reads its overview as it opens, and again once its published work
// says which stories' Done sessions its cards need.
import type { Mock } from "vitest";
import type { MachineReadSource } from "../../src/machineReadSource.ts";

// Waits, without moving a case's clock, until both opening reads are taken,
// so that `read` counts only the reads asked since.
export async function pageOpened(
  read: Mock<MachineReadSource["readSessionsSince"]>,
) {
  while (read.mock.calls[1]?.[1]?.aborted !== true)
    await new Promise((painted) => requestAnimationFrame(painted));
  read.mockClear();
}
