// The start of Open Dough work on a cloud host, bound to the published
// revision its launcher verified. Owns the one hosted start input a launcher
// supplies and the installed start commands consume, recognizing a hosted
// process, and matching the input to the command's request and checkout.
// Claiming the work at that revision stays with each start command.
import { git } from "./publication-git.mjs";

const hostedStartFlag = "--hosted-start";
const hostedStartVersion = 1;

// Stop statuses a start command reports for a hosted start: its input is
// missing, invalid or contradicted; or the target is no longer at the
// requested revision.
export const hostedStartRefused = "hosted-start-refused";
export const hostedRevisionMoved = "hosted-revision-moved";

const line = /^[^\p{Cc}]*\S[^\p{Cc}]*$/u;
const fields = {
  version: {
    valid: (value) => value === hostedStartVersion,
    expected: `the number ${hostedStartVersion}`,
  },
  repository: {
    valid: matching(/^[\w.-]+\/[\w.-]+$/),
    expected: 'the GitHub repository as "owner/name"',
  },
  target: { valid: matching(line), expected: "the target branch name" },
  revision: {
    valid: matching(/^[0-9a-f]{40}$/),
    expected: "the full 40-character lowercase commit SHA",
  },
  identity: { valid: matching(line), expected: "the story identity" },
  workflow: {
    valid: (value) => value === "refinement" || value === "execution",
    expected: '"refinement" or "execution"',
  },
  launch: {
    valid: matching(/^[\w][\w.:-]*$/),
    expected: "the launch identity, without spaces",
  },
};

function matching(pattern) {
  return (value) => typeof value === "string" && pattern.test(value);
}

// Each missing, invalid or unknown field of a candidate input, as
// `{ field, error }`.
function inputProblems(candidate) {
  if (
    candidate === null ||
    typeof candidate !== "object" ||
    Array.isArray(candidate)
  )
    return [{ field: hostedStartFlag, error: "must be a JSON object" }];
  const problems = [];
  for (const [field, { valid, expected }] of Object.entries(fields)) {
    if (!Object.hasOwn(candidate, field))
      problems.push({ field, error: `missing; expected ${expected}` });
    else if (!valid(candidate[field]))
      problems.push({ field, error: `invalid; expected ${expected}` });
  }
  for (const field of Object.keys(candidate))
    if (!Object.hasOwn(fields, field))
      problems.push({ field, error: "unknown field" });
  return problems;
}

const describe = (problems) =>
  problems.map(({ field, error }) => `${field}: ${error}`).join("; ");

// The cloud host running this process, or undefined in a local one. Codex's
// CODEX_CI, CODEX_SESSION_ID and CODEX_THREAD_ID also exist locally.
function cloudHostOf(environment) {
  if (environment.CLAUDE_CODE_REMOTE === "true") return "claude";
  if (environment.CODEX_CAAS_SESSION_ID || environment.CODEX_ENVIRONMENT_ID)
    return "codex";
  return undefined;
}

// Reads a start command's hosted start: undefined for a local start,
// otherwise `{ input }`, `{ problems }` for an unusable or contradicting
// input, or `{ problems, missing: true }` for a hosted process given none.
// `request` carries the command's own `identity`, `target` and `workflow`.
export function readHostedStart(value, request, environment) {
  if (value === undefined) {
    const host = cloudHostOf(environment);
    if (!host) return undefined;
    const error = `missing; this ${host} cloud session can start work only from its launch's hosted start input`;
    return { missing: true, problems: [{ field: hostedStartFlag, error }] };
  }
  let input;
  try {
    input = JSON.parse(value);
  } catch {
    return { problems: [{ field: hostedStartFlag, error: "is not JSON" }] };
  }
  const problems = inputProblems(input);
  if (problems.length > 0) return { problems };
  for (const field of ["identity", "target", "workflow"])
    if (input[field] !== request[field])
      problems.push({
        field,
        error: `is ${input[field]}, but this command starts ${request[field]}`,
      });
  return problems.length > 0 ? { input, problems } : { input };
}

const gitHubUrls = [
  /^https:\/\/(?:[^/]*@)?github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/i,
  /^ssh:\/\/(?:[^/]*@)?github\.com(?::\d+)?\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/i,
  /^(?:[^/:]*@)?github\.com:\/?([^/]+)\/([^/]+?)(?:\.git)?\/?$/i,
];

// The "owner/name" a GitHub remote URL addresses, or undefined.
function gitHubRepositoryOf(url) {
  for (const pattern of gitHubUrls) {
    const [, owner, name] = pattern.exec(url) ?? [];
    if (owner) return `${owner}/${name}`;
  }
  return undefined;
}

async function configured(checkout, key) {
  try {
    const { stdout } = await git(checkout, "config", "--get-all", key);
    return stdout.split("\n").filter(Boolean);
  } catch (error) {
    if (error.code === 1) return [];
    throw error;
  }
}

// Why `checkout`'s `remote` is not the input's repository, as problems. Reads
// the configured URLs, before any `insteadOf` rewriting, including a separate
// push URL. A URL can carry credentials, so no error repeats one.
export async function hostedRepositoryProblems(checkout, remote, input) {
  const urls = [
    ...(await configured(checkout, `remote.${remote}.url`)),
    ...(await configured(checkout, `remote.${remote}.pushurl`)),
  ];
  const refused = (error) => [{ field: "repository", error }];
  if (urls.length === 0) return refused(`remote ${remote} has no URL`);
  for (const url of urls) {
    const actual = gitHubRepositoryOf(url);
    if (!actual) return refused(`remote ${remote} is not a GitHub repository`);
    if (actual.toLowerCase() !== input.repository.toLowerCase())
      return refused(
        `is ${input.repository}, but remote ${remote} is ${actual}`,
      );
  }
  return [];
}

// The receipt fields of a start refused for `problems`.
export function hostedProblemFields(problems, input) {
  return {
    ...(input ? { requestedRevision: input.revision } : {}),
    problems,
    error: `${describe(problems)}; nothing was started`,
  };
}

// The receipt fields naming the revision a launch requested and the one the
// start observed on the target.
export const hostedRevisions = (requested, observed) => ({
  requestedRevision: requested,
  observedRevision: observed,
});

// The commit message trailer tracing a claim to its launch.
const launchTrailer = "Hosted-Launch";
export const hostedLaunchLine = ({ launch }) => `${launchTrailer}: ${launch}\n`;

// The launch and requested revision the claim commit `sha` was made for, or
// undefined for a claim no hosted start made. Its parent is that revision.
export async function hostedClaim(checkout, sha) {
  const format = `--format=%P%n%(trailers:key=${launchTrailer},valueonly)`;
  const { stdout } = await git(checkout, "log", "-1", format, sha);
  const [revision, launch] = stdout.split("\n");
  return launch ? { revision, launch } : undefined;
}
