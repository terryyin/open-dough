// How each host waits out a long proof run: Cursor uses its own AwaitShell
// handback, and the exit-file loop stays only for a host without one.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) =>
  readFileSync(new URL(`../../../../${path}`, import.meta.url), "utf8");

const guidance = read(
  "Distribution/src/skills/dough-execute-plan/references/wait-for-proof.md",
);
const byHost = guidance.slice(
  guidance.indexOf("## By host"),
  guidance.indexOf("### Codex foreground waits"),
);
const hostItem = (host) => {
  const start = byHost.indexOf(`- **${host}:**`);
  assert.notEqual(start, -1, `${host} item`);
  const next = byHost.slice(start + 1).search(/\n(- \*\*|[A-Z])/);
  return byHost.slice(start, next === -1 ? undefined : start + 1 + next);
};
const exitFileLoop = 'until [ -f "$EXIT_FILE" ]';

test("a Cursor proof waits in the foreground when it fits, otherwise with AwaitShell", () => {
  const cursor = hostItem("Cursor");
  assert.match(cursor, /foreground/);
  assert.match(cursor, /AwaitShell/);
  assert.ok(!cursor.includes(exitFileLoop));
});

test("the exit-file loop remains the wait for a host whose own facility is unavailable", () => {
  const fallback = byHost.indexOf(
    "Use the blocking wait on any host whose own facility is unavailable.",
  );
  assert.notEqual(fallback, -1);
  assert.ok(byHost.indexOf(exitFileLoop) > fallback);
  assert.match(hostItem("Claude Code"), /run_in_background/);
  assert.match(
    hostItem("Codex"),
    /\[foreground wait\]\(#codex-foreground-waits\)/,
  );
  assert.match(
    guidance,
    /If unavailable, use the \[blocking exit-file wait\]\(#by-host\)\./,
  );
});

test("the active workaround register no longer lists the Cursor exit-file wait", () => {
  assert.ok(
    !read("docs/maintainer/tool-workarounds.md").includes(
      "## Cursor exit-file proof wait",
    ),
  );
});
