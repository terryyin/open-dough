// Withdrawing admitted drafts from the checkout they were drafted in, once
// their claim is published: a seed section or plan still exactly as published
// goes back to what that checkout's revision holds, and everything else there
// stays as it is.
import { lstatSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { identityRecordIn } from "../../dough-product-backlog/scripts/product-backlog-identity.mjs";
import {
  joinSource,
  splitSource,
} from "../../dough-product-backlog/scripts/product-backlog-source.mjs";
import { sectionOf, selectedPreparation, show } from "./execution-source.mjs";
import { isAncestor } from "./publication-comparison.mjs";
import { git } from "./publication-git.mjs";
import { ongoingOperation } from "./maintain-default-checkout.mjs";

function fileText(path) {
  try {
    return lstatSync(path).isFile() ? readFileSync(path, "utf8") : undefined;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function draftCheckoutHead(checkout) {
  if (await ongoingOperation(checkout)) return undefined;
  return (await git(checkout, "rev-parse", "HEAD")).stdout.trim();
}

async function hasStagedChanges(checkout, path) {
  return Boolean(
    (await git(checkout, "diff", "--cached", "--name-only", "--", path)).stdout,
  );
}

function fileMode(path) {
  return lstatSync(path, { throwIfNoEntry: false })?.mode & 0o777;
}

// Removing a newly added section also removes separator bytes. Compare those
// bytes exactly so whitespace-only edits made after drafting remain local.
function sectionBoundary(section) {
  const { document, region } = section;
  let start = region.start;
  while (start > 0 && document.lines[start - 1] === "") start -= 1;
  return JSON.stringify([
    document.newline,
    document.lines.slice(start, region.end),
    region.end === document.lines.length ? document.hasFinalNewline : true,
  ]);
}

// Existing seeds are owned by section. Restore only the matching admitted
// section; preserve every other byte, including sibling drafts and separators.
function withdrawnStory(current, published, original, href) {
  const selected = sectionOf(current, href);
  const accepted = sectionOf(published, href);
  if (!selected || selected.text !== accepted?.text) return undefined;
  const previous = sectionOf(original, href);
  if (!previous && sectionBoundary(selected) !== sectionBoundary(accepted))
    return undefined;
  const { document, region } = selected;
  const lines = [...document.lines];
  if (previous) {
    const count = selected.text.split("\n").length;
    lines.splice(region.start, count, ...previous.text.split("\n"));
  } else {
    let start = region.start;
    if (region.end === lines.length) {
      while (start > 0 && lines[start - 1] === "") start -= 1;
      const originalDocument = splitSource(original);
      const originalLines = originalDocument.lines;
      // Retain the original final separator when removing an appended section.
      lines.splice(
        start,
        region.end - start,
        ...originalLines.slice(
          originalLines.findLastIndex((line) => line !== "") + 1,
        ),
      );
      document.hasFinalNewline = originalDocument.hasFinalNewline;
    } else lines.splice(start, region.end - start);
  }
  return joinSource({ ...document, lines });
}

// The drafted files admission published at `sha`: the story's seed and the
// plan that seed declares.
async function publishedDrafts({ repository, link }, sha) {
  const selection = selectedPreparation(repository, link);
  const { homePath } = selection;
  const home = await show(repository, sha, homePath);
  if (home === null) return [];
  const { planPath } = selection.declaredPlan(selection.read(home).approach);
  const drafts = [];
  for (const path of new Set([homePath, planPath].filter(Boolean))) {
    const published = await show(repository, sha, path);
    const parent = await show(repository, `${sha}^`, path);
    if (published === null || published === parent) continue;
    const entry = (await git(repository, "ls-tree", sha, "--", path)).stdout;
    const mode = Number.parseInt(entry.split(" ")[0].slice(-3), 8);
    drafts.push({ path, published, mode, isHome: path === homePath });
  }
  return drafts;
}

// The revision published drafts go back to. A checkout that moved
// independently, or is in a Git operation, is not this admission's draft basis.
async function withdrawalBasis(checkout, sha) {
  const head = await draftCheckoutHead(checkout);
  return head && (await isAncestor(checkout, head, sha)) ? head : undefined;
}

// Restores what the draft replaced at `head`, unless the draft was edited,
// re-moded or staged since it was published.
async function withdrawDraft({ integration: checkout, link }, head, draft) {
  const { path, published, mode, isHome } = draft;
  // Never unstage or rewrite a file with staged changes.
  if (await hasStagedChanges(checkout, path)) return;
  const original = await show(checkout, head, path);
  const absolute = join(checkout, path);
  if (fileMode(absolute) !== mode) return;
  const current = fileText(absolute);
  if (current === null || current === undefined || current === original) return;
  const replacement =
    isHome && original !== null
      ? withdrawnStory(current, published, original, link)
      : current === published
        ? original
        : undefined;
  if (replacement === undefined || replacement === current) return;
  // Recheck after the asynchronous reads; a changed draft stays untouched.
  if ((await draftCheckoutHead(checkout)) !== head) return;
  if (await hasStagedChanges(checkout, path)) return;
  if (fileText(absolute) !== current || fileMode(absolute) !== mode) return;
  if (replacement === null) rmSync(absolute);
  else writeFileSync(absolute, replacement);
}

// Whether the checkout's files or index still hold the draft pending over its
// revision. In a seed that revision already has, only the story counts, so a
// sibling draft does not; a story without a readable section there, such as
// one whose anchor changed, is recognized by its own Identity record.
async function holdsDraft({ integration, link, identity }, { path, isHome }) {
  const original = await show(integration, "HEAD", path);
  const copies = [
    fileText(join(integration, path)),
    await show(integration, "", path),
  ];
  return copies.some((text) => {
    if (text === original) return false;
    if (!isHome || typeof text !== "string" || original === null) return true;
    const story = sectionOf(text, link)?.text;
    if (story !== sectionOf(original, link)?.text) return true;
    return (
      story === undefined &&
      splitSource(text).lines.some(
        (line) => identityRecordIn(line) === identity,
      )
    );
  });
}

// Withdraws from the originating checkout the drafts admission published at
// `sha`, and names every published path as `withdrawn` or still `kept` there,
// whether withdrawal ran now, ran in an earlier start, or was not safe to run.
export async function withdrawPublishedDrafts(request, sha) {
  const drafts = await publishedDrafts(request, sha);
  const head = await withdrawalBasis(request.integration, sha);
  if (head)
    for (const draft of drafts) await withdrawDraft(request, head, draft);
  const outcome = { withdrawn: [], kept: [] };
  for (const draft of drafts) {
    const held = await holdsDraft(request, draft);
    outcome[held ? "kept" : "withdrawn"].push(draft.path);
  }
  return outcome;
}
