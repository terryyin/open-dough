// The fake Codex a dashboard running in this test process connects to.
import { launchHost } from "../../server/launchHosts.ts";
import {
  installFakeCodex,
  type FakeCodex,
} from "../../test-support/support/fakeCodex.ts";

// Closing it ends the dashboard's own Codex connections first, so the fake's
// closing is not observed as a lost session after the case's machine is gone.
export async function installInProcessCodex(
  ...install: Parameters<typeof installFakeCodex>
): Promise<FakeCodex> {
  const native = await installFakeCodex(...install);
  const closeFake = native.close.bind(native);
  native.close = async () => {
    launchHost("codex")?.close?.();
    await closeFake();
  };
  return native;
}
