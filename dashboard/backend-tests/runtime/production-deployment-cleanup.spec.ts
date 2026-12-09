import { spawn, type SpawnOptions } from "node:child_process";
import { once } from "node:events";
import {
  chmod,
  constants,
  copyFile,
  mkdtemp,
  readdir,
  rm,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { removeUnusedDeployments } from "../../server/productionDeploymentCleanup.mjs";

const served = "111111111111-serving";
const leftover = "222222222222-leftover";
const unremovable = "000000000000-unremovable";
const cwdDeployment = "444444444444-working";
const argumentDeployment = "555555555555-argument";

async function deployments() {
  const root = await mkdtemp(path.join(tmpdir(), "dough deployment cleanup-"));
  onTestFinished(() => rm(root, { recursive: true, force: true }));
  return root;
}

function childProcess(
  args: string[],
  options: SpawnOptions = {},
  executable = process.execPath,
) {
  const child = spawn(executable, args, options);
  const closed = new Promise<void>((resolve) => {
    child.once("close", () => {
      resolve();
    });
  });
  async function stop() {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
    }
    await closed;
  }
  onTestFinished(stop);
  return { child, stop };
}

test("removes unused deployment directories and leaves the watcher's checkout and unrelated entries", async () => {
  const root = await deployments();
  makeMe
    .theWorkspace(root)
    .withDirectory(served)
    .writeAt(`${leftover}/built/asset`, "old")
    .withDirectory("notes")
    .writeAt("666666666666-file", "retain")
    .please();
  const link = "777777777777-link";
  await symlink(path.join(root, "notes"), path.join(root, link));

  expect(
    await removeUnusedDeployments(root, [path.join(root, served)]),
  ).toEqual([]);

  expect((await readdir(root)).sort()).toEqual([
    served,
    "666666666666-file",
    link,
    "notes",
  ]);
});

test.for([
  { kind: "working directory", entry: cwdDeployment, cwd: true },
  { kind: "arguments", entry: argumentDeployment, cwd: false },
  {
    kind: "relative arguments",
    entry: argumentDeployment,
    cwd: false,
    relative: true,
  },
])(
  "keeps a deployment used in a child's $kind until that child exits",
  async (variant) => {
    const root = await deployments();
    makeMe
      .theWorkspace(root)
      .writeAt(`${variant.entry}/inside-marker`, "live")
      .please();
    const directory = path.join(root, variant.entry);
    const { child, stop } = childProcess(
      [
        "-e",
        "setInterval(() => {}, 1000)",
        ...(variant.cwd
          ? []
          : [
              "--",
              path.join(
                variant.relative ? variant.entry : directory,
                "inside-marker",
              ),
            ]),
      ],
      variant.cwd ? { cwd: directory } : variant.relative ? { cwd: root } : {},
    );
    await once(child, "spawn");

    expect(await removeUnusedDeployments(root, [])).toEqual([]);
    expect(await readdir(root)).toEqual([variant.entry]);

    await stop();
    expect(await removeUnusedDeployments(root, [])).toEqual([]);
    expect(await readdir(root)).toEqual([]);
  },
);

test("keeps the deployment containing a live executable with an overridden argv0", async () => {
  const root = await deployments();
  makeMe.theWorkspace(root).withDirectory(served).please();
  // A copy of this runtime: macOS may refuse to run a copied system binary.
  const executable = path.join(root, served, "runtime");
  await copyFile(process.execPath, executable, constants.COPYFILE_FICLONE);
  const { child } = childProcess(
    ["-e", "setInterval(() => {}, 1_000_000)"],
    { argv0: "deployment-user" },
    executable,
  );
  await once(child, "spawn");

  expect(await removeUnusedDeployments(root, [])).toEqual([]);
  expect(await readdir(root)).toEqual([served]);
});

test("returns one removal failure, leaves the other removal in effect and retries next pass", async () => {
  const root = await deployments();
  makeMe
    .theWorkspace(root)
    .writeAt(`${unremovable}/readonly/asset`, "protected")
    .withDirectory(leftover)
    .please();
  const readonly = path.join(root, unremovable, "readonly");
  onTestFinished(() => chmod(readonly, 0o700).catch(() => undefined));
  await chmod(readonly, 0o500);

  const failures = await removeUnusedDeployments(root, []);
  expect(failures).toHaveLength(1);
  expect(failures[0]?.directory).toBe(path.join(root, unremovable));
  expect(failures[0]?.reason).toMatch(/EACCES|EPERM/);
  expect(await readdir(root)).toEqual([unremovable]);

  await chmod(readonly, 0o700);
  expect(await removeUnusedDeployments(root, [])).toEqual([]);
  expect(await readdir(root)).toEqual([]);
});

test("removes nothing when a process listing fails", async () => {
  const root = await deployments();
  makeMe.theWorkspace(root).withDirectory(leftover).please();
  vi.stubEnv("PATH", root);
  try {
    const failures = await removeUnusedDeployments(root, []);
    expect(failures).toHaveLength(1);
    expect(failures[0]?.directory).toBe(root);
    expect(failures[0]?.reason).toContain("ENOENT");
    expect(await readdir(root)).toEqual([leftover]);
  } finally {
    vi.unstubAllEnvs();
  }
});

test("keeps an open revision stream and new HTTP requests serving during cleanup", async () => {
  const root = await deployments();
  const directory = path.join(root, served);
  makeMe
    .theWorkspace(root)
    .withDirectory(leftover)
    .writeAt(`${served}/chunk`, "next revision")
    .writeAt(
      `${served}/dashboard.cjs`,
      `
      const { readFileSync } = require("node:fs");
      const { createServer } = require("node:http");
      const revision = () => readFileSync("chunk", "utf8");
      const server = createServer((request, response) => {
        if (request.url === "/revisions") {
          response.write("initial revision");
          process.once("message", () => response.end(revision()));
        } else {
          response.end(revision());
        }
      });
      server.listen(0, "127.0.0.1", () => process.send(server.address().port));
    `,
    )
    .please();
  const { child } = childProcess([path.join(directory, "dashboard.cjs")], {
    cwd: directory,
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  const port = Number((await once(child, "message"))[0]);
  const url = `http://127.0.0.1:${port}`;
  const response = await fetch(`${url}/revisions`);
  if (response.body === null) {
    throw new Error("Missing revision response");
  }
  const stream = response.body.getReader();
  const decoder = new TextDecoder();
  expect(decoder.decode((await stream.read()).value)).toBe("initial revision");

  expect(await removeUnusedDeployments(root, [])).toEqual([]);
  expect(await readdir(root)).toEqual([served]);
  child.send("next revision");

  expect(decoder.decode((await stream.read()).value)).toBe("next revision");
  expect((await stream.read()).done).toBe(true);
  expect(await (await fetch(url)).text()).toBe("next revision");
});
