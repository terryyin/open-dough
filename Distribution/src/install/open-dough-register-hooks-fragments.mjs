// Authoritative host-hook fragment inventory and loading for Open Dough's
// settings-merge registration. Kept separate from the orchestrator
// (open-dough-register-hooks.mjs) to stay under this project's file-size
// convention once the product-backlog guard fragment joined the existing CI
// fragments.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Each host merges one *combined* fragment into its settings file, built from
// one or more authoritative source fragments. A fragment is `required` when
// its absence means the payload itself is incomplete. The Claude
// product-backlog guard remains optional for an older source checkout that
// predates it; the Codex and Cursor guards are required once those hosts are
// declared. Cursor's CI fragment and guard fragment use distinct events, so
// combining them stays a union rather than a same-event collision.
// `retiredEntries` lists former managed entries, by native event, that a
// registration removes when it finds them unchanged; an edited copy is the
// developer's and stays.
/**
 * @typedef {{name: string, assetsDir: string, required: boolean}} Fragment
 * @typedef {{id: "codex" | "cursor" | "claude", relativePath: string, fragments: Fragment[], retiredEntries?: Record<string, unknown[]>}} Host
 * @typedef {{version?: unknown, hooks: Record<string, unknown>}} FragmentDocument
 */

/** @type {Host[]} */
export const HOSTS = [
  {
    id: "codex",
    relativePath: ".codex/hooks.json",
    fragments: [
      {
        name: "codex-hooks-guard.json",
        assetsDir: "Distribution/src/skills/dough-product-backlog/assets",
        required: true,
      },
    ],
  },
  {
    id: "cursor",
    relativePath: ".cursor/hooks.json",
    fragments: [
      {
        name: "cursor-hooks.json",
        assetsDir: "Distribution/src/skills/dough-execute-plan/assets",
        required: true,
      },
      {
        name: "cursor-hooks-guard.json",
        assetsDir: "Distribution/src/skills/dough-product-backlog/assets",
        required: true,
      },
    ],
  },
  {
    id: "claude",
    relativePath: ".claude/settings.json",
    fragments: [
      {
        name: "claude-hooks.json",
        assetsDir: "Distribution/src/skills/dough-execute-plan/assets",
        required: true,
      },
      {
        name: "claude-hooks-guard.json",
        assetsDir: "Distribution/src/skills/dough-product-backlog/assets",
        required: false,
      },
    ],
    retiredEntries: {
      Stop: [
        {
          hooks: [
            {
              type: "command",
              command:
                'node "$CLAUDE_PROJECT_DIR/.claude/skills/dough-execute-plan/scripts/ci-background-hook.mjs"',
              timeout: 610,
              asyncRewake: true,
            },
          ],
        },
      ],
    },
  },
];

/** @param {string} path @returns {unknown} */
export function readJsonFile(path) {
  const text = readFileSync(path, "utf8");
  try {
    return JSON.parse(text);
  } catch {
    const error = new Error(
      `malformed-hooks-settings: ${path} is not valid JSON.`,
    );
    throw Object.assign(error, { code: "malformed-hooks-settings" });
  }
}

/** @param {string} sourceDir @param {Fragment} fragment @returns {FragmentDocument | null} */
function loadFragment(sourceDir, fragment) {
  const path = join(sourceDir, fragment.assetsDir, fragment.name);
  if (!existsSync(path)) {
    if (fragment.required) {
      throw new Error(`Client payload is incomplete: missing ${fragment.name}`);
    }
    return null;
  }
  return /** @type {FragmentDocument} */ (readJsonFile(path));
}

// Unions each source fragment's own hooks map into one combined fragment
// document. Today's authoritative fragments never declare the same event
// twice across sources for one host; a future collision fails loudly here
// rather than silently keeping only one side. Cursor documents require
// `version`; keep it from the first fragment that declares it so combining
// the CI fragment with the guard fragment does not drop the schema version.
/** @param {(FragmentDocument | null)[]} fragments @param {Host} host @returns {FragmentDocument} */
function combineFragments(fragments, host) {
  /** @type {Record<string, unknown>} */
  const hooks = {};
  let version;
  for (const fragment of fragments) {
    if (fragment === null) {
      continue;
    }
    if (version === undefined && fragment.version !== undefined) {
      version = fragment.version;
    }
    for (const [event, entries] of Object.entries(fragment.hooks ?? {})) {
      if (Object.hasOwn(hooks, event)) {
        throw new Error(
          `Multiple Open Dough fragments declare ${host.id}'s ${event} event; combine them in one source fragment.`,
        );
      }
      hooks[event] = entries;
    }
  }
  return version === undefined ? { hooks } : { version, hooks };
}

/** @param {string} sourceDir @param {Host} host */
export function loadHostFragment(sourceDir, host) {
  const loaded = host.fragments.map((fragment) =>
    loadFragment(sourceDir, fragment),
  );
  return combineFragments(loaded, host);
}
