// The set of Dashboard boundaries mounted in the Review fixture.
import { expect, test, vi } from "vitest";
import { localBoundaries } from "../../server/localBoundaries.ts";
import { mountedBoundaries } from "../../test-support/support/mountedDashboardServer.ts";

// This case exercises boundary selection without recording incidents.
vi.mock(import("../../server/incidentRecord.ts"), () => ({}));

test("the mounted Review fixture omits only the incident record lifecycle", () => {
  const boundaries = localBoundaries();
  expect(mountedBoundaries(boundaries).map(({ name }) => name)).toEqual(
    boundaries
      .map(({ name }) => name)
      .filter((name) => name !== "dough-incident-record"),
  );
});
