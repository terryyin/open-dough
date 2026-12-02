// The bounded text a lead reading prints (./ci-proof-leads.mjs), never the
// raw summary: the requested revision, the attempt read and how it relates
// to that revision, gaps, per-unit totals, the ranked leads and the folders
// beyond them (./ci-proof-ranking-table.mjs). Every list is capped and every path or
// reason shortened (./ci-proof-table-text.mjs), so the text stays within its
// byte limit whatever the summary holds.
import { rankingLines } from "./ci-proof-ranking-table.mjs";
import {
  bounded,
  capped,
  clip,
  count,
  elide,
  label,
} from "./ci-proof-table-text.mjs";

const REASON_CHARACTERS = 220;
const GAP_LINES = 12;
const CHANGED_LINES = 10;

/** @typedef {import("./ci-proof-ranking.mjs").Ranking} Ranking */

/**
 * What one lead reading found. `attempt` names the attempt read, its
 * revision and how it ended; `compatibility` relates it to the requested
 * revision; each gap is one line;
 * `ranking` is absent, with `verdict` saying why, when nothing ranked.
 * @typedef {{
 *   readonly repository: string;
 *   readonly requested: { readonly spec: string; readonly revision: string };
 *   readonly source: string;
 *   readonly attempt?: {
 *     readonly identity: string;
 *     readonly revision: string;
 *     readonly outcome: string;
 *   };
 *   readonly compatibility?: {
 *     readonly text: string;
 *     readonly changed: readonly { status: string; path: string }[];
 *   };
 *   readonly gaps: readonly string[];
 *   readonly ranking?: Ranking;
 *   readonly verdict?: string;
 * }} LeadsReport
 */

function attemptLines({ attempt, compatibility }) {
  if (!attempt) return [];
  const changed = (compatibility?.changed ?? []).map(
    ({ status, path }) => `  ${status.padEnd(2)} ${elide(path)}`,
  );
  return [
    label(
      "Attempt",
      `${attempt.identity} (${attempt.outcome}) at ${attempt.revision}`,
    ),
    ...(compatibility
      ? [
          label("Compatibility", clip(compatibility.text, REASON_CHARACTERS)),
          ...capped(changed, CHANGED_LINES, "changed paths"),
        ]
      : []),
  ];
}

/**
 * REPORT as the bounded text a lead reading prints.
 * @param {LeadsReport} report
 * @returns {string}
 */
export function leadsTable(report) {
  const { requested, ranking, gaps } = report;
  const gapLines = gaps
    .slice(0, GAP_LINES)
    .map((gap) => `  - ${clip(gap, REASON_CHARACTERS)}`);
  return bounded([
    `CI proof leads for ${clip(report.repository, 100)}`,
    label("Requested", `${clip(requested.spec, 60)} = ${requested.revision}`),
    label("Source", clip(report.source, REASON_CHARACTERS)),
    ...attemptLines(report),
    label("Gaps", gaps.length > 0 ? count(gaps.length) : "none"),
    ...gapLines,
    ...(gaps.length > GAP_LINES
      ? [`  … and ${count(gaps.length - GAP_LINES)} more gaps`]
      : []),
    ...(ranking
      ? rankingLines(ranking)
      : [
          label(
            "Leads",
            `none: ${clip(report.verdict ?? "nothing ranked", REASON_CHARACTERS)}`,
          ),
        ]),
  ]);
}
