import { execFile } from "node:child_process";
import { readdir, realpath, rm } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const listProcesses = promisify(execFile);
const deploymentName = /^[0-9a-f]{12}-.+/i;
const listingOptions = { timeout: 15_000, maxBuffer: 8 * 1024 * 1024 };

/** @param {string} listing @param {string} directory */
function commandUses(listing, directory) {
  // ps joins arguments with spaces. Match the pathname before checking its
  // trailing boundary so spaces in HOME do not break it.
  return listing
    .split(directory)
    .slice(1)
    .some((rest) => /^(?:$|[/\s'"])/.test(rest));
}

/** @param {unknown} error */
const reasonFor = (error) =>
  (error instanceof Error ? error.message : String(error))
    .replace(/\s*\n\s*/g, " ")
    .trim();

async function readProcessUsage() {
  const [ps, lsof] = await Promise.all([
    listProcesses("ps", ["-axww", "-o", "pid=,command="], listingOptions),
    listProcesses(
      "lsof",
      ["-a", "-u", String(process.getuid?.()), "-d", "cwd,txt", "-Ffn"],
      listingOptions,
    ),
  ]);
  const commands = ps.stdout
    .split("\n")
    .map((line) => /^\s*(\d+)\s+(.*)/.exec(line))
    .filter((match) => match !== null);
  const workingDirectories = new Map();
  const processPaths = [];
  // Executable text is still visible here when a process changes argv[0].
  let pid = "";
  let descriptor = "";
  for (const line of lsof.stdout.split("\n")) {
    if (line.startsWith("p")) {
      pid = line.slice(1);
      descriptor = "";
    } else if (line.startsWith("f")) {
      descriptor = line.slice(1);
    } else if (line.startsWith("n")) {
      const used = line.slice(1);
      processPaths.push(used);
      if (descriptor === "cwd") {
        workingDirectories.set(pid, used);
      }
    }
  }
  return { commands, workingDirectories, processPaths };
}

/**
 * @param {Awaited<ReturnType<typeof readProcessUsage>>} usage
 * @param {string} directory
 * @param {string} resolved
 */
function processesUseDeployment(usage, directory, resolved) {
  const locations = [directory, resolved];
  return (
    usage.commands.some(([, pid, command]) => {
      if (locations.some((location) => commandUses(command, location))) {
        return true;
      }
      const cwd = usage.workingDirectories.get(pid);
      if (cwd === undefined) {
        return false;
      }
      const relative = path.relative(cwd, resolved);
      return (
        relative !== "" &&
        [" ", "\t", "=", "'", '"'].some(
          (prefix) =>
            commandUses(command, prefix + relative) ||
            commandUses(command, `${prefix}./${relative}`),
        )
      );
    }) ||
    usage.processPaths.some((used) =>
      locations.some(
        (location) => used === location || used.startsWith(`${location}/`),
      ),
    )
  );
}

/**
 * Retires only deployment directories no live process or watcher holds.
 * An incomplete listing cannot establish that any directory is unused.
 * @param {string} root
 * @param {string[]} heldDirectories
 * @returns {Promise<{directory: string, reason: string}[]>}
 */
export async function removeUnusedDeployments(root, heldDirectories) {
  let directories;
  let usage;
  let resolvedRoot;
  try {
    const entries = await readdir(root, { withFileTypes: true });
    const held = new Set(
      heldDirectories.map((directory) => path.resolve(directory)),
    );
    directories = entries
      .filter((entry) => entry.isDirectory() && deploymentName.test(entry.name))
      .map((entry) => path.resolve(root, entry.name))
      .filter((directory) => !held.has(directory));
    if (directories.length === 0) return [];
    resolvedRoot = await realpath(root);
    usage = await readProcessUsage();
  } catch (error) {
    // A watcher that stops before staging may never have created the root.
    if (
      /** @type {NodeJS.ErrnoException} */ (error).path === root &&
      /** @type {NodeJS.ErrnoException} */ (error).code === "ENOENT"
    )
      return [];
    return [{ directory: root, reason: reasonFor(error) }];
  }

  const failures = [];
  for (const directory of directories) {
    const resolved = path.join(resolvedRoot, path.basename(directory));
    if (processesUseDeployment(usage, directory, resolved)) continue;
    try {
      await rm(directory, { recursive: true, force: true });
    } catch (error) {
      failures.push({ directory, reason: reasonFor(error) });
    }
  }
  return failures;
}
