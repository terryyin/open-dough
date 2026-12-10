// Published workflow/action inputs and their YAML block readers for CI proof
// checks; ./ci-proof-action-replay.mjs replays the actions' scripts.
import { readFileSync } from "node:fs";
import { browserTestGroups } from "../../../dashboard/test-support/support/browserTestGroups.mjs";

export const root = new URL("../../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
export const workflow = read(".github/workflows/ci.yml");
// The reusable workflow the sharded browser test groups call.
export const browserWorkflow = read(".github/workflows/browser-test-group.yml");
export const distributionWorkflow = read(
  ".github/workflows/distribution-test-group.yml",
);
export const fragmentsAction = read(
  ".github/actions/ci-proof-fragments/action.yml",
);
export const summaryAction = read(
  ".github/actions/ci-proof-summary/action.yml",
);
export const locations = JSON.parse(
  read(".planning/open-dough.json"),
).intent.locations.map(({ id, path }) => id ?? path);

// Each job's lines, by its id under `jobs:`.
export function jobs(text) {
  const result = new Map();
  let current;
  for (const line of text.slice(text.indexOf("\njobs:\n")).split("\n")) {
    const id = /^ {2}([A-Za-z][\w-]*):\s*$/.exec(line);
    if (id) result.set((current = id[1]), []);
    else if (/^ {2}\S/.test(line)) current = undefined;
    else if (current) result.get(current).push(line);
  }
  return result;
}

// A job's steps, each as its lines joined.
export const steps = (lines) =>
  lines
    .join("\n")
    .split(/\n(?= {6}- )/)
    .filter((step) => step.startsWith("      - "));

// A step's `with:` input value, or its `env:` value of that name.
export const input = (step, name) =>
  new RegExp(`\\n {10}${name}: (.+)`).exec(step)?.[1];

// A step's `with:` inputs, by name.
export const stepInputs = (step) =>
  Object.fromEntries(
    [
      ...step
        .slice(step.indexOf("\n        with:\n"))
        .matchAll(/\n {10}([a-z-]+): (.+)/g),
    ].map(([, name, value]) => [name, value]),
  );

// VALUE, a producer step's input or environment value, with the expressions
// it uses evaluated for one PART of PARTS on a runner whose temporary
// directory is TEMP, given the INPUTS its caller passes a reusable workflow.
export const evaluated = (
  value,
  { temp = "${{ runner.temp }}", part, parts, inputs = {} },
) =>
  value
    .replace(
      /\$\{\{ inputs\.([a-z-]+) && format\('\{0\}\/([^']+)', runner\.temp\) \|\| '' \}\}/g,
      (...[, name, file]) => (inputs[name] === "true" ? `${temp}/${file}` : ""),
    )
    .replaceAll("${{ runner.temp }}", temp)
    .replaceAll("${{ strategy.job-total }}", String(parts))
    .replace(/\$\{\{ matrix\.[a-z]+ \}\}/g, String(part))
    .replace(
      /\$\{\{ inputs\.([a-z-]+) \}\}/g,
      (...[, name]) => inputs[name] ?? "",
    );

const workflowJobs = jobs(workflow);

// A caller job's `with:` inputs to a reusable workflow, by name.
const callerInputs = (lines) =>
  Object.fromEntries(
    lines
      .slice(lines.indexOf("    with:") + 1)
      .map((line) => /^ {6}([a-z-]+): (.+)$/.exec(line))
      .filter(Boolean)
      .map(([, name, value]) => [name, value.replace(/^"(.*)"$/, "$1")]),
  );

// The steps of the one job a workflow declares, by its id.
const stepsOf = (text, job) => steps(jobs(text).get(job));
const actionPath = (step) =>
  /uses: \.\/\.github\/actions\/([a-z-]+)\n/.exec(step)?.[1];
const reportAction = (jobSteps) =>
  jobSteps.find((step) =>
    /^keep-(distribution|dashboard)-reports$/.test(actionPath(step)),
  );
const reportSteps = (jobSteps) => {
  const action = reportAction(jobSteps);
  if (!action) return jobSteps;
  const inputs = stepInputs(action);
  // Align the composite's own steps with the job step reader and follow
  // the caller's inputs through to the nested retention steps.
  const lines = read(`.github/actions/${actionPath(action)}/action.yml`)
    .split("\n")
    .map((line) => `  ${line}`);
  return steps(lines).map((step) =>
    step.replace(
      /\$\{\{ inputs\.([a-z-]+) \}\}/g,
      (...[, name]) => inputs[name] ?? "",
    ),
  );
};
const keptFragments = (jobSteps) =>
  reportSteps(jobSteps).filter(
    (step) => actionPath(step) === "ci-proof-fragments",
  );
const suiteOf = (jobSteps) =>
  jobSteps.find((step) => /\n {8}id: suite\n/.test(step));

// Each sharded browser test group's job in ci.yml and the inputs it gives
// browser-test-group.yml.
export const browserGroups = [...workflowJobs]
  .filter(([, lines]) =>
    lines.includes("    uses: ./.github/workflows/browser-test-group.yml"),
  )
  .map(([job, lines]) => ({ job, inputs: callerInputs(lines) }));

// The jobs that keep CI proof fragments: their part counts, suite steps and
// fragment steps, plus the matrix axis and reusable workflow inputs when used.
const browserSteps = stepsOf(browserWorkflow, "shard");
const distributionSteps = stepsOf(distributionWorkflow, "tests");
export const distributionGroups = [...workflowJobs]
  .filter(([, lines]) =>
    lines.includes("    uses: ./.github/workflows/distribution-test-group.yml"),
  )
  .map(([job, lines]) => ({
    job,
    parts: 1,
    suite: suiteOf(distributionSteps),
    proof: keptFragments(distributionSteps),
    retention: reportAction(distributionSteps),
    timing: reportSteps(distributionSteps).find((step) =>
      step.includes("name: Keep per-job test times"),
    ),
    inputs: callerInputs(lines),
  }));

export const producers = [
  ...distributionGroups,
  ...browserGroups.map(({ job, inputs }) => ({
    job,
    axis: "shard",
    parts: JSON.parse(inputs.shards).length,
    suite: suiteOf(browserSteps),
    proof: keptFragments(browserSteps),
    inputs,
  })),
  ...browserTestGroups
    .filter(({ sharded }) => sharded === false)
    .map(({ job, prefix }) => {
      const jobSteps = steps(workflowJobs.get(job));
      const proof = keptFragments(jobSteps);
      return {
        job,
        parts: 1,
        suite: suiteOf(jobSteps),
        proof,
        retention: reportAction(jobSteps),
        inputs: { root: input(proof[0], "entries") },
        recordVariable: `${prefix}_PROOF_RECORD`,
      };
    }),
];

// The ci-proof job's step that collects the summary.
export const summaryStep = steps(workflowJobs.get("ci-proof")).find((step) =>
  step.includes("uses: ./.github/actions/ci-proof-summary\n"),
);

// JOB's PART on the runner TEMP as ci.yml declares it: its fragments step's
// inputs, and where its suite step has the runner write a report named by
// the step's environment VARIABLE. PARTS replaces the job's part count when a
// case needs more parts than CI runs.
export function declaredPart(job, part, temp, parts) {
  const declared = producers.find((producer) => producer.job === job);
  const context = {
    temp,
    part,
    parts: parts ?? declared.parts,
    inputs: declared.inputs,
  };
  const [step] = declared.proof;
  const setting = input(declared.suite, "OPEN_DOUGH_TEST_GROUP");
  return {
    setting: setting && evaluated(setting, context),
    inputs: Object.fromEntries(
      Object.entries(stepInputs(step)).map(([name, value]) => [
        name,
        evaluated(value, context),
      ]),
    ),
    report: (variable = declared.recordVariable ?? "PROOF_RECORD") =>
      evaluated(input(declared.suite, variable), context),
  };
}
