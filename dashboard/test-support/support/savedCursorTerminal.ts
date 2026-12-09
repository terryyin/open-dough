// Real Dashboard websocket admission and Cursor runner around a saved
// conversation. These cases exercise terminal ownership after Start.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  startDashboardServer,
  type DashboardServer,
} from "./dashboardServer.ts";
import {
  installFakeCursor,
  type CursorScreen,
  type FakeCursor,
} from "./fakeCursor.ts";
import { keepMoreLaunchRecordsBesideServer } from "./launchStore.ts";

export async function withSavedCursorTerminal(
  screen: CursorScreen,
  observe: (server: DashboardServer, cursor: FakeCursor) => Promise<void>,
): Promise<void> {
  const cursor = installFakeCursor({ screen });
  let server: DashboardServer | undefined;
  try {
    server = await startDashboardServer({
      mode: "boundary",
      cursorRunner: "real",
      pathPrefix: [cursor.binDir],
      extraEnv: { ...cursor.env },
    });
    const workspace = path.join(server.home, "git", "open-dough");
    mkdirSync(workspace, { recursive: true });
    const record = makeMe.aLaunchRecord
      .adHoc({ title: "Saved Cursor conversation" })
      .inCursorSession({
        sessionId: cursor.sessionId,
        continuation: { workspace },
      })
      .withFirstInput({ state: "confirmed" })
      .please();
    await keepMoreLaunchRecordsBesideServer(server, [record]);
    await observe(server, cursor);
  } finally {
    try {
      await server?.close();
    } finally {
      cursor.cleanup();
    }
  }
}
