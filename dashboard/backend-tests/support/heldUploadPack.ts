// Origin upload-pack gates for backend cases that hold, refuse or count
// origin's transfers, and the fifos that signal them. `dashboard/test-support/`
// holds MakeMe builders and page objects only, so the gates are not lifted
// there.
import { execFileSync } from "node:child_process";
import {
  constants,
  createReadStream,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { open } from "node:fs/promises";
import path from "node:path";
import { onTestFinished } from "vitest";
import { git } from "../review/verifiedOriginTrunkCase.ts";

// `ls-remote` and fetch both run it when the remote name is `origin`.
// Holds each upload-pack after the first (the probe), or from the first with
// `heldFrom: 0`, until released. With `abandonable`, only that one upload-pack
// is held, so later ones pass even when it ends unreleased; read its helper
// with `abandonableHelper`. `calls` counts the upload-packs origin has served.
export function heldUploadPack(
  fixture: string,
  reviewDirectory: string,
  origin: string,
  { heldFrom = 1, abandonable = false } = {},
) {
  const log = path.join(fixture, "upload-pack.log");
  const heldFifo = path.join(fixture, "held-upload-pack");
  const releaseFifo = path.join(fixture, "release-upload-pack");
  const released = path.join(fixture, "upload-pack-released");
  const gate = path.join(fixture, "hold-upload-pack");
  writeFileSync(log, "");
  execFileSync("mkfifo", [heldFifo, releaseFifo]);
  const hold = abandonable
    ? `  : > "${released}"
  exec 3> "${heldFifo}"
  printf '%s\\n' "$$" >&3
  read -r _ < "${releaseFifo}"
  exec 3>&-`
    : `  printf 'held\\n' > "${heldFifo}"
  read -r _ < "${releaseFifo}"
  : > "${released}"`;
  writeFileSync(
    gate,
    `#!/bin/sh
n=$(wc -l < "${log}" | tr -d ' ')
printf 'call\\n' >> "${log}"
if [ "$n" -ge ${heldFrom} ] && [ ! -f "${released}" ]; then
  printf 'held\\n' >> "${log}"
${hold}
fi
exec git upload-pack "$@"
`,
    { mode: 0o755 },
  );
  bareReview(reviewDirectory, origin, gate);
  return {
    log,
    heldFifo,
    releaseFifo,
    gate,
    calls: () =>
      readFileSync(log, "utf8")
        .split("\n")
        .filter((line) => line === "call").length,
  };
}

// The helper an `abandonable` held upload-pack holds: `pid` settles with its
// process once it waits, and `gone` once it has closed, released or ended.
// The gate keeps `heldFifo` open while it waits, so its end of stream is the
// helper's close.
export function abandonableHelper(heldFifo: string) {
  const stream = createReadStream(heldFifo, { encoding: "utf8" });
  let said = "";
  const pid = new Promise<number>((resolve) =>
    stream.on("data", (chunk) => {
      said += String(chunk);
      if (said.includes("\n")) resolve(Number(said.trim()));
    }),
  );
  const gone = new Promise<void>((resolve) => stream.on("end", resolve));
  onTestFinished(() => {
    stream.destroy();
  });
  return { pid, gone };
}

// Processes whose command line names `gate`: a held upload-pack still
// running, so its transport has not closed.
export const gateProcesses = (gate: string) =>
  execFileSync("ps", ["-axo", "args="], { encoding: "utf8" })
    .split("\n")
    .filter((line) => line.includes(gate));

// Lets a held upload-pack through once the case ends and waits for `pending`.
export function releaseWhenFinished(
  releaseFifo: string,
  pending: readonly Promise<unknown>[],
) {
  onTestFinished(async () => {
    await signalFifo(releaseFifo, false);
    await Promise.all(pending.map((demand) => demand.catch(() => undefined)));
  });
}

// An upload-pack that fails as Git's HTTPS transport fails a refused
// credential: it prints what `say` last wrote to stderr and exits 128.
export function refusingUploadPack(fixture: string) {
  const said = path.join(fixture, "remote-stderr");
  const gate = path.join(fixture, "refusing-upload-pack");
  writeFileSync(gate, `#!/bin/sh\ncat "${said}" >&2\nexit 128\n`, {
    mode: 0o755,
  });
  return {
    gate,
    say: (stderr: string) => {
      writeFileSync(said, stderr);
    },
  };
}

export function bareReview(
  directory: string,
  origin: string,
  uploadpack?: string,
) {
  mkdirSync(directory, { recursive: true });
  git(directory, "init", "--bare", "--quiet");
  if (!git(directory, "remote").split("\n").includes("origin"))
    git(directory, "remote", "add", "origin", origin);
  if (uploadpack !== undefined)
    git(directory, "config", "remote.origin.uploadpack", uploadpack);
}

export async function readUntilClosed(fifo: string) {
  const handle = await open(fifo, "r");
  try {
    const read = await handle.read(Buffer.alloc(64), 0, 64, null);
    return read.buffer.subarray(0, read.bytesRead).toString("utf8");
  } finally {
    await handle.close();
  }
}

export async function signalFifo(fifo: string, blocking: boolean) {
  const flags = blocking ? "w" : constants.O_WRONLY | constants.O_NONBLOCK;
  let handle;
  try {
    handle = await open(fifo, flags);
  } catch (error) {
    if (
      !blocking &&
      error instanceof Error &&
      "code" in error &&
      error.code === "ENXIO"
    )
      return;
    throw error;
  }
  try {
    await handle.write(Buffer.from("\n"));
  } finally {
    await handle.close();
  }
}
