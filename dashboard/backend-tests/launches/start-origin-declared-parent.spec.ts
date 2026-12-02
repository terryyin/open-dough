import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { initializeStartOrigin } from "../../test-support/support/startOriginInitialization.ts";
import { git } from "../../test-support/support/startOriginObservation.ts";
import {
  prepareStartOrigin,
  startOriginPreparationVariable,
  type StartRevisions,
} from "../../test-support/support/startOriginPreparation.ts";

test("a shared start origin keeps the first revision as the declared parent of the third", async ({
  onTestFinished,
}) => {
  const directory = mkdtempSync(path.join(tmpdir(), "start-origin-parent-"));
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  });
  const prepared = path.join(directory, "prepared");
  const origin = path.join(directory, "origin.git");
  const home = path.join(directory, "home");
  const project = path.join(directory, "project");
  mkdirSync(prepared);
  mkdirSync(home);

  const history = makeMe.aRepository.withRevision("first", {
    files: { "first.txt": "first\n" },
  });
  await prepareStartOrigin(prepared, "claude", history.please());
  const first = await git(
    path.join(prepared, "claude"),
    "rev-parse",
    "refs/heads/main",
  );
  vi.stubEnv(startOriginPreparationVariable, prepared);
  const revisions = await initializeStartOrigin(
    origin,
    home,
    project,
    "someone/declared-parent",
    "claude",
    history
      .withRevision("second", { files: { "second.txt": "second\n" } })
      .withRevision("third", {
        parents: ["first"],
        files: { "third.txt": "third\n" },
      })
      .please(),
  );

  const { second, third } = revisions;
  if (second === undefined || third === undefined)
    throw new Error("The shared origin did not create both later revisions.");

  expect(await git(project, "show", "-s", "--format=%P", second)).toBe(first);
  expect(
    await git(origin, "rev-list", "--parents", "-1", "refs/heads/main"),
  ).toBe(`${third} ${first}`);
});

const trunkStates = [
  {
    name: "fetched trunk",
    fetchFact: {},
    checkoutRevision: "published-trunk",
    checkoutText: "published",
  },
  {
    name: "unfetched trunk",
    fetchFact: { fetched: false },
    checkoutRevision: "last-fetched",
    checkoutText: "earlier",
  },
] as const;

type TrunkState = (typeof trunkStates)[number];

function forkRoot() {
  return makeMe.aRepository.withRevision("root", {
    files: { "root.txt": "fixture root\n" },
  });
}

function forkStartPaths() {
  const directory = mkdtempSync(path.join(tmpdir(), "start-origin-refs-"));
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  });
  const home = path.join(directory, "home");
  mkdirSync(home);
  return {
    home,
    origin: path.join(directory, "origin.git"),
    project: path.join(directory, "project"),
    prepared: path.join(directory, "prepared"),
  };
}

function startForks(
  { origin, home, project }: ReturnType<typeof forkStartPaths>,
  root: ReturnType<typeof forkRoot>,
  { fetchFact }: TrunkState,
) {
  const description = root
    .withRevision("last-fetched", { files: { "trunk.txt": "earlier\n" } })
    .withRevision("published-trunk", {
      files: { "trunk.txt": "published\n" },
      ...fetchFact,
    })
    .withRevision("left", {
      parents: ["last-fetched"],
      files: { "left.txt": "left fork\n" },
    })
    .withRevision("right", {
      parents: ["last-fetched"],
      files: { "right.txt": "right fork\n" },
    })
    .withRevision("merge", { parents: ["right", "left"] })
    .withBranch("main", "published-trunk")
    .withBranch("story/left", "left")
    .withBranch("story/right", "right")
    .withBranch("story/merge", "merge")
    .withWorkspace("local/only", { from: "left" })
    .withUnpublishedRevision("workspace-only", {
      files: { "private.txt": "workspace only\n" },
    })
    .please();
  return initializeStartOrigin(
    origin,
    home,
    project,
    "someone/named-branches",
    "claude",
    description,
  );
}

async function expectForks(
  { origin, project }: ReturnType<typeof forkStartPaths>,
  revisions: StartRevisions,
  { checkoutRevision, checkoutText }: TrunkState,
) {
  expect(
    await git(origin, "for-each-ref", "--format=%(refname) %(objectname)"),
  ).toBe(
    [
      `refs/heads/main ${revisions["published-trunk"]}`,
      `refs/heads/story/left ${revisions.left}`,
      `refs/heads/story/merge ${revisions.merge}`,
      `refs/heads/story/right ${revisions.right}`,
    ].join("\n"),
  );
  expect(await git(origin, "show", "story/left:left.txt")).toBe("left fork");
  expect(await git(origin, "show", "story/right:right.txt")).toBe("right fork");
  expect(await git(origin, "show", "main:trunk.txt")).toBe("published");
  expect(await git(origin, "show", "-s", "--format=%P", "story/merge")).toBe(
    `${revisions.right} ${revisions.left}`,
  );

  const fetched = revisions[checkoutRevision];
  expect(
    await git(project, "rev-parse", "HEAD", "refs/remotes/origin/main"),
  ).toBe(`${fetched}\n${fetched}`);
  expect(await git(project, "show", "HEAD:trunk.txt")).toBe(checkoutText);
  expect(await git(project, "show", "local/only:private.txt")).toBe(
    "workspace only",
  );
  await expect(
    git(origin, "cat-file", "-e", `${revisions["workspace-only"]}^{commit}`),
  ).rejects.toMatchObject({ code: 128 });
}

test.each(trunkStates)(
  "a shared start origin publishes named forks with $name and preserves its prepared prefix",
  async (state) => {
    const paths = forkStartPaths();
    const root = forkRoot();
    mkdirSync(paths.prepared);
    await prepareStartOrigin(paths.prepared, "claude", root.please());
    vi.stubEnv(startOriginPreparationVariable, paths.prepared);

    const revisions = await startForks(paths, root, state);

    await expectForks(paths, revisions, state);
    expect(await git(path.join(paths.prepared, "claude"), "show-ref")).toBe(
      `${revisions.root} refs/heads/main`,
    );
  },
);

test.each(trunkStates)(
  "a private start origin packs named forks with $name",
  async (state) => {
    const paths = forkStartPaths();
    vi.stubEnv(startOriginPreparationVariable, undefined);

    const revisions = await startForks(paths, forkRoot(), state);

    await expectForks(paths, revisions, state);
  },
);
