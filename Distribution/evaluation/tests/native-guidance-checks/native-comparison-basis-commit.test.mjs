// The frozen case's identity includes all of the case's committed inputs,
// including transitive builder imports. No session or fixture payload starts.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { makeMe } from "../../../tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../../tests/support/repository-fixture.mjs";
import {
  git,
  revParse,
} from "../../../src/skills/dough-execute-plan/scripts/publication-git.mjs";

const source = fileURLToPath(new URL("../../../..", import.meta.url));
const src = "Distribution/evaluation/src";
const casePath = "Distribution/evaluation/cases/guidance-checks/tiny";
const assessment = `${casePath}/assess.bash`;
const task = `${casePath}/byte-sensitive-input`;
const builder = "Distribution/tests/support/tinyBuilder.mjs";
const originalAssessment =
  "case_assess() { case_assess_status=pass; case_assess_reason='original'; }\n";
const refreshedAssessment = originalAssessment.replace(
  "'original'",
  "'refreshed'",
);
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function committedCase(t) {
  const fixture = await materializeLocalCheckout(
    t,
    makeMe.aRepository
      .withRevision("case", {
        backlog: null,
        files: {
          [assessment]: originalAssessment,
          [task]: Buffer.from([0xc3, 0xa9, 0, 0xff, 10]),
          [`${casePath}/setup.mjs`]:
            'import { data } from "../../../../tests/support/tinyBuilder.mjs";\nexport const project = data;\n',
          [builder]: "export const data = 'fixture';\n",
          [`${src}/native-import-closure.mjs`]: readFileSync(
            join(source, src, "native-import-closure.mjs"),
          ),
          [`${src}/module-references.mjs`]: readFileSync(
            join(source, src, "module-references.mjs"),
          ),
        },
      })
      .please(),
    { gitTemplates: false },
  );
  const repo = fixture.integration;
  const work = join(fixture.fixture, "declaration");
  mkdirSync(work);
  for (const arm of ["baseline", "candidate"])
    makeMe.aNativeComparisonAttempt.please(work, arm);
  writeFileSync(join(work, "baseline-acquisition.txt"), "");
  const results = join(fixture.fixture, "results");
  const declare = (report = false, retain = false) =>
    spawnSync(
      "bash",
      [
        "-euo",
        "pipefail",
        "-c",
        `source "$1/${src}/native-comparison-pair.sh"
source_dir=$2
native_guidance_check_case_files "$source_dir" tiny || exit
native_comparison_pair_basis_revision=$(native_comparison_basis_commit "$source_dir" "${casePath}" "\${case_files[@]}") || exit
native_comparison_pair_inputs=()
native_result_input_hash_lines "\${case_files[@]}" > "$3/basis"
commit=$(git -C "$source_dir" rev-parse HEAD)
tree=$(git -C "$source_dir" rev-parse 'HEAD^{tree}')
for arm in baseline candidate; do printf '%s %s %s\n' "$commit" "$tree" "$commit" > "$3/payload-$arm.id"; done
native_comparison_pair_arms=concurrent
native_comparison_pair_factor=fixture
native_comparison_pair_gain=fixture
native_comparison_pair_quality=case-assessment
if [[ $5 == true ]]; then
  native_result_allocate_attempt "$6" codex native-comparison-pair/tiny
  record="$native_result_attempt_dir/record"
else
  record="$3/declaration-record"
fi
{
native_comparison_pair_declare tiny "$source_dir" "$3"
if [[ $4 == true ]]; then
  source "$source_dir/${assessment}"
  for arm in baseline candidate; do
    case_assess "$3/$arm/observations.txt"
    printf '%s\n' "$case_assess_status" "$case_assess_reason" "$3/attempts/$arm" > "$3/$arm/verdict"
  done
  observations=$3/pair-observations.txt
  {
    echo 'case: tiny'
    for arm in baseline candidate; do native_comparison_pair_observe_arm "$3" "$arm" 4 'unchanged nonqualifying'; done
    for fact in basis project-basis host settings events; do printf '%s: %s\n' "$fact" "$(native_comparison_pair_match "$3" "$fact")"; done
  } > "$observations"
  native_comparison_judge "$observations"
  native_comparison_pair_attempt=$3
  native_comparison_pair_report "$3" "$source_dir" "$3" "$observations"
fi
} > "$record"
if [[ $5 == true ]]; then
  printf 'record-path: %s\n' "$record"
fi
cat -- "$record"`,
        "basis",
        source,
        repo,
        work,
        String(report),
        String(retain),
        results,
      ],
      { encoding: "utf8" },
    );

  // The deliberately absent payload provides an independent tripwire: if
  // preflight does not refuse the dirty basis, payload resolution runs.
  const refuse = () =>
    spawnSync(
      "bash",
      [
        "-euo",
        "pipefail",
        "-c",
        `source "$1/${src}/native-comparison-pair.sh"
native_comparison_pair_repository=$2
native_comparison_pair_baseline=absent-payload
native_comparison_pair tiny "$2" "$3" "$4"`,
        "preflight",
        source,
        repo,
        work,
        results,
      ],
      { encoding: "utf8" },
    );
  return { repo, revision: fixture.revisions.case, declare, refuse, results };
}

for (const path of [assessment, builder]) {
  test(`case basis rejects uncommitted ${path === assessment ? "case input" : "imported builder"} before declaration`, async (t) => {
    const f = await committedCase(t);
    const declared = f.declare();
    assert.equal(declared.status, 0, declared.stderr);
    writeFileSync(
      join(f.repo, path),
      `${readFileSync(join(f.repo, path), "utf8")}\n# dirty\n`,
    );
    const rejected = f.refuse();
    assert.equal(rejected.status, 1, rejected.stderr);
    assert.match(rejected.stderr, /the case basis is not committed/);
    assert.ok(rejected.stderr.includes(` M ${path}`), rejected.stderr);
    assert.equal(rejected.stdout, "");
    assert.equal(existsSync(f.results), false);
  });
}

function inputs(record) {
  return record
    .split("\n")
    .filter((row) => row.startsWith("case-input-hash: "));
}

test("a committed assessment refresh declares a new exact basis, changing only its assessment hash and result", async (t) => {
  const f = await committedCase(t);
  const original = f.declare(false, true);
  assert.equal(original.status, 0, original.stderr);
  const originalPath = original.stdout
    .split("\n")[0]
    .slice("record-path: ".length);
  const originalBytes = readFileSync(originalPath);
  assert.ok(original.stdout.includes(`case-basis-revision: ${f.revision}\n`));
  assert.ok(
    original.stdout.includes(
      `case-input-hash: ${hash(readFileSync(join(f.repo, task)))} ${task}\n`,
    ),
  );
  assert.ok(
    original.stdout.includes(
      `case-input-hash: ${hash(originalAssessment)} ${assessment}\n`,
    ),
  );
  writeFileSync(join(f.repo, assessment), refreshedAssessment);
  await git(f.repo, "add", assessment);
  await git(f.repo, "commit", "--quiet", "-m", "Refresh assessment");
  const refreshed = f.declare(true, true);
  assert.equal(refreshed.status, 0, refreshed.stderr);
  assert.ok(
    refreshed.stdout.includes(
      `case-basis-revision: ${await revParse(f.repo, "HEAD")}\n`,
    ),
  );
  assert.deepEqual(
    inputs(refreshed.stdout),
    inputs(original.stdout).map((row) =>
      row.endsWith(` ${assessment}`)
        ? `case-input-hash: ${hash(refreshedAssessment)} ${assessment}`
        : row,
    ),
  );
  assert.ok(refreshed.stdout.includes("baseline-outcome: pass: refreshed\n"));
  const refreshedPath = refreshed.stdout
    .split("\n")[0]
    .slice("record-path: ".length);
  assert.notEqual(refreshedPath, originalPath);
  assert.deepEqual(readFileSync(originalPath), originalBytes);
});
