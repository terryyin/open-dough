// The one folder a project's cloud submissions to `host` use on this machine,
// for a host whose client asks the developer to trust each new path once.
// Every dashboard process of this user shares it, so one launch holds it at a
// time, and a later launch replaces only a folder an earlier one recorded as
// its own.
import {
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import type { HostIdentity } from "../src/hostDescription.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { takeFreeWriteLock, releaseWriteLock } from "./machineJsonLock.ts";
import { machineDashboardDirectory } from "./machineHome.ts";
import type { SubmissionFolder } from "./submissionCheckout.ts";

async function found(file: string) {
  try {
    return await lstat(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

// Which folder this is, apart from any other ever at its path.
const identityOf = ({
  ino,
  birthtimeMs,
}: {
  ino: number;
  birthtimeMs: number;
}) => JSON.stringify({ ino, birthtimeMs });

export function fixedSubmissionFolder(
  host: HostIdentity,
  source: PublishedSource,
): SubmissionFolder {
  const home = machineDashboardDirectory();
  const place = path.join("cloud-submissions", host, source.repository);
  const parent = path.join(home, place);
  const folder = path.join(parent, "checkout");
  const record = path.join(parent, "checkout.json");
  const lock = path.join(parent, "checkout.lock");
  let held = false;
  let made = false;

  const unexpected = () =>
    new Error(
      `${folder} is not a folder this dashboard made, so it was left as it is. Move it away and start again.`,
    );

  // Clears what an earlier launch left here, or rejects and leaves it.
  async function clearOwn() {
    const left = await found(folder);
    if (left === undefined) return;
    if (!left.isDirectory()) throw unexpected();
    const recorded = await readFile(record, "utf8").catch(() => undefined);
    // An empty folder is all a launch ended before its record leaves.
    if (recorded !== identityOf(left) && (await readdir(folder)).length > 0)
      throw unexpected();
    await rm(folder, { recursive: true, maxRetries: 3 });
  }

  const letGo = () => {
    if (held) releaseWriteLock(lock);
    held = false;
  };

  return {
    path: folder,
    async make() {
      await mkdir(parent, { recursive: true });
      // A link below the dashboard's home would lead the removal elsewhere.
      if ((await realpath(parent)) !== path.join(await realpath(home), place))
        throw unexpected();
      held = await takeFreeWriteLock(lock);
      if (!held)
        throw new Error(
          "Another cloud start of this project is still being submitted. Start again once it has finished.",
        );
      await clearOwn();
      await mkdir(folder);
      made = true;
      await writeFile(record, identityOf(await lstat(folder)));
    },
    async remove() {
      try {
        if (!made) return;
        await rm(folder, { recursive: true, force: true, maxRetries: 3 });
        await rm(record, { force: true });
      } finally {
        letGo();
      }
    },
    leave: letGo,
  };
}
