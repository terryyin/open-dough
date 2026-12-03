import { once } from "node:events";
import { tmpdir } from "node:os";
import { ownedProcess } from "../../../server/productionProcess.mjs";
import { expect, test } from "../../support/pageTest.ts";

const startProcessGroup = `
  const child = require("node:child_process").spawn(
    process.execPath,
    ["-e", "setInterval(() => {}, 1000)"],
    { stdio: "ignore" },
  );
  child.once("spawn", () => console.log("started"));
  setInterval(() => {}, 1000);
`;

// Starts a process group the way the production deployment does, as its own
// detached group with a child of its own, and times out before any cleanup
// of the test's own could stop it.
test("times out while a production process runs", async () => {
  await test.step("Given a running production process group", async () => {
    const keeper = ownedProcess(process.execPath, ["-e", startProcessGroup], {
      cwd: tmpdir(),
    });
    await once(keeper.child.stdout, "data");
    expect(keeper.output()).toContain("started");
  });
  await test.step("When the test exceeds its deadline", async () => {
    // Playwright measures this timeout from the start of the case, so it
    // expires once the group is ready without spending the setup budget.
    test.info().setTimeout(1);
    await new Promise(() => {});
  });
});
