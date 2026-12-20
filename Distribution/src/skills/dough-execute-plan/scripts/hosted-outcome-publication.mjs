import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isDirectCliEntry } from "./ci-direct-entry.mjs";
import { gitExecutable } from "./git-executable.mjs";
import {
  exec,
  execWithInput,
  git,
  lsRemoteSha,
  pushExactRef,
} from "./publication-git.mjs";
import { isAncestor } from "./workspace-publication-ownership.mjs";
import {
  hostedOutcomeMarker,
  hostedOutcomeMarkerPath,
  hostedOutcomeReceiptPath,
  hostedOutcomeRef,
  parseHostedOutcomeReceipt,
} from "./hosted-outcome-receipt.mjs";

/** @typedef {import("./hosted-outcome-receipt.mjs").HostedOutcomeReceipt} HostedOutcomeReceipt */

const remote = "origin";

async function publishedTip(workspace) {
  const tip = await lsRemoteSha(remote, hostedOutcomeRef, workspace);
  if (!tip) return undefined;
  // Name the checked object explicitly and leave all workspace refs alone.
  await git(
    workspace,
    "fetch",
    "--no-tags",
    "--no-write-fetch-head",
    "--no-auto-maintenance",
    "--no-recurse-submodules",
    "--refmap=",
    remote,
    tip,
  );
  return tip;
}

async function readRegularFile(workspace, tip, path) {
  const { stdout } = await git(workspace, "ls-tree", tip, "--", path);
  if (!stdout) return undefined;
  const entry = /^100644 blob ([a-f0-9]+)\t/.exec(stdout);
  if (!entry) throw new Error("Hosted outcome ref holds an unexpected entry.");
  return (await git(workspace, "cat-file", "blob", entry[1])).stdout;
}

async function readAcceptedReceipt(workspace, tip, receipt) {
  if (tip === undefined) return undefined;
  if (
    (await readRegularFile(workspace, tip, hostedOutcomeMarkerPath)) !==
    hostedOutcomeMarker(receipt.project)
  )
    throw new Error(
      "Hosted outcome ref already exists with another format or project.",
    );

  const path = hostedOutcomeReceiptPath(receipt.launch);
  const text = await readRegularFile(workspace, tip, path);
  if (text === undefined) return undefined;
  const accepted = parseHostedOutcomeReceipt(JSON.parse(text));
  if (
    !accepted ||
    accepted.project !== receipt.project ||
    accepted.story !== receipt.story ||
    accepted.workflow !== receipt.workflow ||
    accepted.launch !== receipt.launch ||
    accepted.outcome !== receipt.outcome
  )
    throw new Error(
      "The hosted launch already has conflicting outcome evidence.",
    );
  return accepted;
}

async function appendReceipt(workspace, tip, receipt) {
  const directory = await mkdtemp(join(tmpdir(), "dough-hosted-outcome-"));
  const options = {
    cwd: workspace,
    env: { ...process.env, GIT_INDEX_FILE: join(directory, "index") },
  };
  try {
    const executable = await gitExecutable(options);
    const run = (...args) => exec(executable, args, options);
    const add = async (path, text) => {
      const { stdout } = await execWithInput(
        executable,
        ["hash-object", "-w", "--stdin"],
        options,
        text,
      );
      await run(
        "update-index",
        "--add",
        "--cacheinfo",
        "100644",
        stdout.trim(),
        path,
      );
    };
    if (tip === undefined) {
      await add(hostedOutcomeMarkerPath, hostedOutcomeMarker(receipt.project));
    } else {
      await run("read-tree", tip);
    }
    await add(
      hostedOutcomeReceiptPath(receipt.launch),
      `${JSON.stringify(receipt)}\n`,
    );
    const { stdout: tree } = await run("write-tree");
    const args = ["commit-tree", tree.trim()];
    if (tip !== undefined) args.push("-p", tip);
    return (
      await run(...args, "-m", "Record a hosted workflow outcome")
    ).stdout.trim();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * Append to a trusted checkout's origin. The CLI verifies the origin identity
 * before invoking this boundary.
 * @param {{ workspace: string, receipt: HostedOutcomeReceipt }} request
 */
export async function publishHostedOutcome({ workspace, receipt }) {
  if (!parseHostedOutcomeReceipt(receipt))
    throw new Error("Invalid hosted workflow outcome receipt.");
  let tip = await publishedTip(workspace);
  let accepted = await readAcceptedReceipt(workspace, tip, receipt);
  if (accepted)
    return { status: "already-published", revision: tip, receipt: accepted };

  // Another publisher may win the first attempt. Read the remote result even
  // after transport failure, and try again only on a verified advance.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = await appendReceipt(workspace, tip, receipt);
    let pushError;
    try {
      await pushExactRef(workspace, candidate, remote, hostedOutcomeRef);
    } catch (error) {
      pushError = error;
    }
    const observed = await publishedTip(workspace);
    accepted = await readAcceptedReceipt(workspace, observed, receipt);
    if (accepted)
      return { status: "published", revision: observed, receipt: accepted };
    if (
      !pushError ||
      observed === undefined ||
      observed === tip ||
      (tip !== undefined && !(await isAncestor(workspace, tip, observed)))
    )
      throw new Error("Origin did not confirm the hosted workflow outcome.");
    tip = observed;
  }
  throw new Error(
    "The hosted outcome ref kept moving before publication could finish.",
  );
}

function projectOf(url) {
  return /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/i
    .exec(url.trim())?.[1]
    ?.toLowerCase();
}

async function command() {
  const overrides = [
    "GIT_DIR",
    "GIT_WORK_TREE",
    "GIT_INDEX_FILE",
    "GIT_COMMON_DIR",
    "GIT_OBJECT_DIRECTORY",
  ];
  if (overrides.some((key) => process.env[key] !== undefined))
    throw new Error(
      "Publish the hosted outcome without workspace Git overrides.",
    );
  const {
    values: { workspace, ...fields },
  } = parseArgs({
    options: {
      workspace: { type: "string" },
      project: { type: "string" },
      story: { type: "string" },
      workflow: { type: "string" },
      launch: { type: "string" },
      outcome: { type: "string" },
    },
  });
  const receipt = parseHostedOutcomeReceipt({
    version: 1,
    ...fields,
    observedAt: new Date().toISOString(),
  });
  if (!workspace || !receipt)
    throw new Error(
      "Supply --workspace, --project, --story, --workflow, --launch, and --outcome.",
    );
  for (const purpose of [[], ["--push"]]) {
    const { stdout } = await git(
      workspace,
      "remote",
      "get-url",
      ...purpose,
      "--all",
      remote,
    );
    if (projectOf(stdout) !== receipt.project)
      throw new Error(
        "The checkout's origin does not match the authorized outcome project.",
      );
  }
  return publishHostedOutcome({ workspace, receipt });
}

if (isDirectCliEntry(import.meta.url, process.argv[1])) {
  try {
    console.log(JSON.stringify(await command()));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
