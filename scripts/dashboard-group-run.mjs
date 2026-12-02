// A dashboard group run: the group's Vitest files through its Vitest config.
// The run owns the group's deadline, local suite admission, split, listing,
// times and proof record (OPEN_DOUGH_<group>_*).
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { acquireLocalSuite } from "./local-test-suite.mjs";
import {
  prepareVitest,
  printVitestListing,
} from "../dashboard/test-support/support/groupVitest.mjs";
import { finishGroupRun } from "../dashboard/test-support/support/groupOutputs.mjs";
import {
  groupArguments,
  groupFiles,
  isVitestFile,
  matchesGroupFile,
} from "../dashboard/test-support/support/groupSelection.mjs";
import {
  groupRunSettings,
  vitestRunDirectory,
} from "../dashboard/test-support/support/runnerSettings.mjs";
import { fullDashboardSuite } from "../dashboard/test-support/support/fullSuiteSelection.mjs";
import { remainingSuiteTime } from "../dashboard/test-support/support/suiteDeadline.mjs";

const repository = fileURLToPath(new URL("../", import.meta.url));

function readJson(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;
}

function workerCount(workers) {
  const cores = availableParallelism();
  if (workers === undefined) return process.env.CI ? cores : 2;
  if (/^\d+%$/.test(workers))
    return Math.max(
      1,
      Math.floor((cores * Number(workers.slice(0, -1))) / 100),
    );
  const value = Number(workers);
  if (!Number.isSafeInteger(value) || value < 1)
    throw new Error(`Invalid worker count: ${workers}`);
  return value;
}

/**
 * @param {{
 *   group: import("../dashboard/test-support/support/browserTestGroups.mjs").BrowserTestGroup,
 *   vitestConfig: string,
 *   engine: string,
 *   name: string,
 * }} options `vitestConfig` is relative to the group's directory; `engine`
 * names the Vitest cases' project in listings, times and the proof record.
 */
export async function runDashboardGroup({ group, vitestConfig, engine, name }) {
  const dashboard = fileURLToPath(group.directory);
  const vitestConfigFile = path.join(dashboard, vitestConfig);
  const settings = groupRunSettings(group, process.env);
  const {
    split: splitSetting,
    proofRecord: proofSetting,
    deadline: deadlineSetting,
  } = settings.names;
  const argv = process.argv.slice(2);
  const stop = new AbortController();

  function noTests(args) {
    if (!args.allowEmpty) console.error("Error: No tests found.");
    return args.allowEmpty ? 0 : 1;
  }

  async function groupRun(args, files) {
    const deadline = remainingSuiteTime(settings.deadline, deadlineSetting);
    const timer =
      deadline === undefined
        ? undefined
        : setTimeout(
            () => stop.abort(new Error(`${deadlineSetting} reached.`)),
            deadline,
          ).unref();
    const startedAt = new Date().toISOString();
    const results = vitestRunDirectory(group, startedAt, process.pid);
    const report = path.join(results, "vitest.json");
    let release,
      vitest,
      keep = false;
    try {
      delete process.env.FORCE_COLOR;
      delete process.env.NO_COLOR;
      process.env.NODE_DISABLE_COMPILE_CACHE = "1";
      if (fullDashboardSuite(argv, process.env, splitSetting))
        release = await acquireLocalSuite(repository, { signal: stop.signal });
      vitest = await prepareVitest({
        config: vitestConfigFile,
        files,
        args,
        workers: workerCount(args.workers),
        report,
        signal: stop.signal,
      });
      if (!vitest.files.length) return noTests(args);
      if (args.list) {
        printVitestListing(vitest.files, dashboard, engine);
      } else mkdirSync(results, { recursive: true });
      const vitestRun = args.list
        ? { status: 0, report: { testResults: vitest.files } }
        : {
            status: stop.signal.aborted ? 1 : await vitest.run(),
            report: readJson(report),
            selected: vitest.selected,
          };
      keep = !args.list && vitestRun.status !== 0;
      const status = finishGroupRun({
        vitestRun,
        engine,
        proofSetting,
        destination: settings.proofRecord,
        times: settings.times,
        run: {
          id: randomUUID(),
          startedAt,
          pid: process.pid,
          cwd: repository.replace(/\/$/, ""),
          configFile: vitestConfigFile,
          rootDir: dashboard,
          outputDirs: args.list ? [] : [results],
          argv,
          listing: args.list,
        },
      });
      if (keep) console.error(`Kept: ${path.relative(repository, results)}`);
      if (stop.signal.aborted) throw stop.signal.reason;
      return status;
    } finally {
      clearTimeout(timer);
      await vitest?.close();
      await release?.();
      if (!keep) rmSync(results, { recursive: true, force: true });
    }
  }

  const interrupt = () => stop.abort(new Error(`${name} was interrupted.`));
  process.once("SIGINT", interrupt);
  process.once("SIGTERM", interrupt);
  try {
    const args = groupArguments(argv);
    const files = groupFiles(group, settings.split).filter((file) =>
      matchesGroupFile(file, args),
    );
    const unsupported = [...args.unsupportedOptions];
    if (args.project && args.project !== "chromium")
      unsupported.push(`--project=${args.project}`);
    if (unsupported.length)
      throw new Error(
        `The ${group.command} command does not support: ${unsupported.join(", ")}.`,
      );
    const nonVitestSpecs = files
      .filter(({ file }) => !isVitestFile(file))
      .map(({ file }) => path.relative(repository, file));
    if (nonVitestSpecs.length)
      throw new Error(
        `${group.command} requires a Vitest import in: ${nonVitestSpecs.join(", ")}.`,
      );
    if (!files.length) return noTests(args);
    return await groupRun(args, files);
  } catch (error) {
    console.error(error.message);
    return 1;
  } finally {
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", interrupt);
  }
}
