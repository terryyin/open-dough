// Closing a project refresh during its owned Git check
// (../../server/projectRefresh.ts): the waiting Board read gets its ordinary
// cancellation and the held transport closes, even when the operating system
// answers the group SIGKILL with EPERM before Node sees the child close.
import { afterEach, expect, test, vi } from "vitest";
import { performVerifiedTrunkRead } from "../../server/performedRefRead.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { opened, published } from "../review/verifiedOriginTrunkCase.ts";
import {
  abandonableHelper,
  heldUploadPack,
  releaseWhenFinished,
} from "../support/heldUploadPack.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

// After the real group SIGKILL, the next group signal reports EPERM once.
function refuseAfterGroupKill() {
  const kill = process.kill.bind(process);
  let refused = false;
  vi.spyOn(process, "kill").mockImplementation((pid, signal) => {
    const sent = kill(pid, signal);
    if (!refused && pid < 0 && signal === "SIGKILL") {
      refused = true;
      throw Object.assign(new Error("kill EPERM"), { code: "EPERM" });
    }
    return sent;
  });
  return { refused: () => refused };
}

test("closing the refresh during a held Board check cancels the read and closes the transport", async () => {
  const { repository, source } = await opened(published("Published.\n"));
  const pack = heldUploadPack(
    repository.fixture,
    reviewRepositoryPath(source),
    repository.origin,
    { abandonable: true },
  );
  const helper = abandonableHelper(pack.heldFifo);
  const refresh = new ProjectRefresh({ reuseMs: () => 0 });
  const read = performVerifiedTrunkRead(
    refresh.trunks,
    refresh.pinned,
    source,
    new AbortController().signal,
    {},
  );
  releaseWhenFinished(pack.releaseFifo, [read]);
  await helper.pid;
  const signalFault = refuseAfterGroupKill();
  let helperClosed = false;
  void helper.gone.then(() => {
    helperClosed = true;
  });

  await refresh.close();

  expect(signalFault.refused()).toBe(true);
  expect(helperClosed).toBe(true);
  await expect(read).rejects.toMatchObject({ reason: { kind: "timed-out" } });
});
