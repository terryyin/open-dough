import { readFileSync } from "node:fs";
import path from "node:path";
import type { FollowUpLedger } from "../../server/ciFollowUpStore.ts";
import { followUpKey } from "../../server/ciFollowUpStore.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import { keepMachineDocument } from "./machineDocument.ts";

const followUpFile = (server: Pick<DashboardServer, "home">) =>
  path.join(server.home, ".open-dough/dashboard/ci-follow-up.json");
export const readFollowUpLedger = (server: Pick<DashboardServer, "home">) =>
  JSON.parse(readFileSync(followUpFile(server), "utf8")) as FollowUpLedger;

// The machine's follow-up ledger holding exactly `entries`, kept through the
// atomic machine-document boundary its running dashboard's writers use.
export async function keepFollowUpEntries(
  server: Pick<DashboardServer, "home">,
  entries: readonly FollowUpLedger["landings"][string][],
) {
  await keepMachineDocument(followUpFile(server), {
    landings: Object.fromEntries(
      entries.map((entry) => [followUpKey(entry.project, entry), entry]),
    ),
  });
}
