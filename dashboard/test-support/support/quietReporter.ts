// The browser suite's only console reporter. A passing run is silent by
// default and can opt into a one-line success summary.
// It prints each failing test with its error, captured output, and retained
// files (such as its trace), and any error outside a test. Output from a
// passing test, or from the run itself (global setup, workers between
// tests), fails the run and is shown, locally and in CI alike.
//
// Failure output is also written to `report.txt` in the run's output
// directory, which its last line names (`Kept: <dir>`), so a later run does
// not replace the only record. A passing run removes its own
// output directory when it exits.
//
// Global setup runs in this runner process and writes straight to its
// stdout/stderr, which no reporter event carries, so the reporter watches
// those streams itself from the moment it is created until the run ends.

import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestError,
  TestResult,
  TestStep,
} from "@playwright/test/reporter";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ProofRecord } from "./proofRecord.ts";
import { describeError, indent, shown, text } from "./quietReporterFormat.ts";
import { SpecTimes } from "./specTimes.ts";

type Write = typeof process.stdout.write;
type Stream = { write: Write };

// `proofRecord` / `times`: CI run record, per-spec seconds.
export type QuietReporterOptions = {
  proofRecord?: string | undefined;
  times?: string | undefined;
  reportSuccess?: boolean;
};

// Direct cases pass writable stand-ins; Playwright constructs with options only.
export type QuietReporterStreams = {
  stdout?: Stream;
  stderr?: Stream;
};

export default class QuietReporter implements Reporter {
  private readonly writeOut: Write;
  private readonly writeErr: Write;
  private readonly stdout: Stream;
  private readonly stderr: Stream;
  private readonly strayRunOutput: string[] = [];
  private readonly printed: string[] = [];
  private outputDir: string | undefined;
  private failed = false;
  private testsRun = 0;
  private listing = false;
  private watching = true;
  private proof: ProofRecord | undefined;
  private times: SpecTimes | undefined;

  constructor(
    private readonly options: QuietReporterOptions = {},
    streams: QuietReporterStreams = {},
  ) {
    this.stdout = streams.stdout ?? process.stdout;
    this.stderr = streams.stderr ?? process.stderr;
    this.writeOut = this.stdout.write.bind(this.stdout);
    this.writeErr = this.stderr.write.bind(this.stderr);
    this.stdout.write = this.watch(this.writeOut);
    this.stderr.write = this.watch(this.writeErr);
  }

  // The reporter itself writes the console; no default reporter is added.
  printsToStdio(): boolean {
    return true;
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.outputDir = config.projects[0]?.outputDir;
    this.listing = config.argv.includes("--list");
    if (this.options.proofRecord !== undefined) {
      this.proof = new ProofRecord(
        this.options.proofRecord,
        config,
        suite,
        (message) => this.writeErr(message),
      );
    }
    if (this.options.times !== undefined) {
      this.times = new SpecTimes(this.options.times, config, (message) =>
        this.writeErr(message),
      );
    }
  }

  onTestBegin(test: TestCase, result: TestResult): void {
    this.proof?.begin(test, result);
  }

  // Output a test wrote arrives with its result; anything else is the run's.
  onStdOut(chunk: string | Buffer, test?: TestCase): void {
    if (!test) {
      this.strayRunOutput.push(text(chunk));
    }
  }

  onStdErr(chunk: string | Buffer, test?: TestCase): void {
    this.onStdOut(chunk, test);
  }

  onStepEnd(test: TestCase, ...[, step]: [TestResult, TestStep]): void {
    this.times?.addSharedHook(test, step);
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.proof?.end(test, result);
    this.times?.add(test, result);
    const outcome = test.outcome();
    const output = [...result.stdout, ...result.stderr].map(text).join("");
    if (outcome === "skipped") {
      return;
    }
    if (outcome === "expected" && output === "") {
      this.testsRun += 1;
      return;
    }
    this.failed = true;
    const location = `${shown(test.location.file)}:${String(test.location.line)}`;
    const title = test.titlePath().filter(Boolean).slice(1).join(" › ");
    const lines = [
      outcome === "expected"
        ? `PRINTED: ${location} › ${title} passed but wrote output`
        : `FAIL: ${location} › ${title} (${result.status})`,
    ];
    // A named step that failed (a feature's Gherkin step, as its generated
    // test titles it) says which outcome or action broke.
    const failedStep = result.steps.find(
      (step) => step.category === "test.step" && step.error !== undefined,
    );
    if (failedStep) {
      lines.push(`  failed step: ${failedStep.title}`);
    }
    for (const error of result.errors) {
      lines.push(indent(describeError(error)));
    }
    if (output !== "") {
      lines.push("  output:", indent(output.replace(/\n$/, "")));
    }
    const kept = result.attachments.flatMap((attachment) =>
      attachment.path
        ? [`  ${attachment.name}: ${shown(attachment.path)}`]
        : [],
    );
    lines.push(...kept);
    this.print(`${lines.join("\n")}\n\n`);
  }

  onError(error: TestError): void {
    this.failed = true;
    this.print(`ERROR outside a test:\n${indent(describeError(error))}\n\n`);
  }

  onEnd(
    result: FullResult,
  ): Promise<{ status: FullResult["status"] } | undefined> {
    this.stopWatching();
    const stray = this.strayRunOutput.join("");
    if (stray !== "") {
      this.print(
        `PRINTED: the run wrote output outside any test:\n${indent(stray.replace(/\n$/, ""))}\n\n`,
      );
    }
    const nothingShown = stray === "" && !this.failed;
    const strictStatus =
      nothingShown && result.status === "passed" ? "passed" : "failed";
    this.proof?.finish(result, strictStatus);
    this.times?.write();
    if (strictStatus === "passed") {
      if (this.options.reportSuccess && !this.listing) {
        this.writeOut(`OK (tests run: ${String(this.testsRun)})\n`);
      }
      return Promise.resolve(undefined);
    }
    // A run that ends otherwise (interrupted, timed out) with nothing shown
    // yet still says why it failed.
    if (nothingShown) {
      this.print(`The test run ended ${result.status}.\n`);
    }
    this.keepReport();
    return Promise.resolve({ status: strictStatus });
  }

  // Playwright writes its own `.last-run.json` into the output directory
  // during `onEnd`, before `onExit`, so a passing run leaves no
  // directory behind.
  onExit(): Promise<void> {
    this.stopWatching();
    if (this.printed.length === 0 && this.outputDir) {
      rmSync(this.outputDir, { recursive: true, force: true });
    }
    return Promise.resolve();
  }

  private print(message: string): void {
    this.printed.push(message);
    this.writeOut(message);
  }

  private keepReport(): void {
    if (!this.outputDir) {
      return;
    }
    mkdirSync(this.outputDir, { recursive: true });
    writeFileSync(
      path.join(this.outputDir, "report.txt"),
      this.printed.join(""),
    );
    this.print(`Kept: ${shown(this.outputDir)}\n`);
  }

  private watch(original: Write): Write {
    return (chunk: unknown, ...rest: unknown[]): boolean => {
      if (!this.watching) {
        return (original as (...args: unknown[]) => boolean)(chunk, ...rest);
      }
      this.strayRunOutput.push(
        typeof chunk === "string" || Buffer.isBuffer(chunk)
          ? text(chunk)
          : String(chunk),
      );
      // A write's completion callback, if any, still runs.
      const done = rest.find(
        (argument): argument is () => void => typeof argument === "function",
      );
      done?.();
      return true;
    };
  }

  private stopWatching(): void {
    if (this.watching) {
      this.watching = false;
      this.stdout.write = this.writeOut;
      this.stderr.write = this.writeErr;
    }
  }
}
