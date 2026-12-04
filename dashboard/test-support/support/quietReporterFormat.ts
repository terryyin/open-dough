// Path and text shaping for QuietReporter's console and report lines.
import path from "node:path";
import type {
  Location,
  Suite,
  TestCase,
  TestError,
  TestResult,
} from "@playwright/test/reporter";

export function text(chunk: string | Buffer): string {
  return typeof chunk === "string" ? chunk : chunk.toString("utf8");
}

// Paths under the working directory are shown relative to it.
export function shown(file: string): string {
  // eslint-disable-next-line no-restricted-syntax -- shows paths relative to where the run started, not the repository root
  const relative = path.relative(process.cwd(), file);
  return relative.startsWith("..") ? file : relative;
}

export function indent(block: string): string {
  return block.replace(/^(?=.)/gm, "    ");
}

export function describeError(error: TestError): string {
  const where = error.location
    ? `at ${shown(error.location.file)}:${String(error.location.line)}\n`
    : "";
  const detail = error.stack ?? error.message ?? error.value ?? "";
  return `${detail}\n${where}${error.snippet ? `${error.snippet}\n` : ""}`.replace(
    /\n+$/,
    "",
  );
}

// The test's title below its file, which `location` already names.
function titleInFile(test: TestCase): string {
  const titles = [test.title];
  let suite: Suite | undefined = test.parent;
  while (suite?.type === "describe") {
    titles.unshift(suite.title);
    suite = suite.parent;
  }
  return titles.join(" › ");
}

// A failed test, or a passed one that wrote `output`, named at `location`:
// its error, captured output and retained files (such as its trace).
export function describeTestEnd(
  test: TestCase,
  result: TestResult,
  location: Location,
  output: string,
): string {
  const where = `${shown(location.file)}:${String(location.line)}`;
  const lines = [
    test.outcome() === "expected"
      ? `PRINTED: ${where} › ${titleInFile(test)} passed but wrote output`
      : `FAIL: ${where} › ${titleInFile(test)} (${result.status})`,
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
  for (const attachment of result.attachments) {
    if (attachment.path) {
      lines.push(`  ${attachment.name}: ${shown(attachment.path)}`);
    }
  }
  return `${lines.join("\n")}\n\n`;
}
