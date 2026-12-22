// The create the Grok Build cloud launch calls, answered on this machine.
// The dashboard posts once; a dropped response is recovered by GET of that id.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import path from "node:path";

export type CloudCreate = {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
};

type Mode = "create" | "refuse" | "drop";

export type CursorCloud = {
  readonly origin: string;
  requests(): readonly CloudCreate[];
  refuseNext(): void;
  dropNext(): void;
  // The confirmed agent, and a later GET of that id, name this branch.
  finishOn(branch: string): void;
  // A later GET names this branch. The create stays unfinished until then.
  finishAfter(branch: string): void;
  close(): Promise<void>;
};

export function posts(cloud: CursorCloud) {
  return cloud.requests().filter((request) => request.method === "POST");
}

export function gets(cloud: CursorCloud) {
  return cloud.requests().filter((request) => request.method === "GET");
}

export function statusReads(cloud: CursorCloud, id: string): boolean {
  const agent = `/v1/agents/${encodeURIComponent(id)}`;
  return gets(cloud).every((request) => request.path === agent);
}

function read(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

function send(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

export function startCursorCloud(): Promise<CursorCloud> {
  const seen: CloudCreate[] = [];
  let mode: Mode = "create";
  let finishedBranch: string | undefined;

  function agentDocument(id: string) {
    return {
      id,
      url: `https://cursor.com/agents/${id}`,
      status: finishedBranch === undefined ? "ACTIVE" : "FINISHED",
      ...(finishedBranch === undefined
        ? {}
        : {
            git: {
              branches: [
                {
                  repoUrl: "github.com/terryyin/open-dough",
                  branch: finishedBranch,
                },
              ],
            },
          }),
    };
  }
  const server = createServer((req, res) => {
    void read(req)
      .then((raw) => {
        const path = req.url ?? "";
        const method = req.method ?? "";
        let body: unknown;
        if (raw !== "") body = JSON.parse(raw) as unknown;
        seen.push({ method, path, body });
        if (method === "GET") {
          const id = path.slice("/v1/agents/".length);
          send(res, 200, agentDocument(id));
          return;
        }
        if (mode === "refuse") {
          send(res, 400, {
            error: {
              code: "repository_not_connected",
              message: "Repository not connected",
            },
          });
          return;
        }
        if (mode === "drop") {
          mode = "create";
          req.socket.destroy();
          return;
        }
        const posted = body as { agentId?: string };
        const id = posted.agentId ?? "";
        send(res, 201, {
          agent: agentDocument(id),
          run: {
            id: "run-created",
            agentId: posted.agentId,
            status: finishedBranch === undefined ? "RUNNING" : "FINISHED",
          },
        });
      })
      .catch(() => {
        res.destroy();
      });
  });
  return new Promise((resolve, reject) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (address === null || typeof address === "string") {
        reject(new Error("The local create did not bind."));
        return;
      }
      resolve({
        origin: `http://127.0.0.1:${String(address.port)}`,
        requests: () => seen,
        refuseNext: () => {
          mode = "refuse";
        },
        dropNext: () => {
          mode = "drop";
        },
        finishOn: (branch) => {
          finishedBranch = branch;
        },
        finishAfter: (branch) => {
          finishedBranch = branch;
        },
        close: () =>
          new Promise((done, stop) => {
            server.close((error) => {
              if (error) stop(error);
              else done();
            });
          }),
      });
    });
  });
}

const gitEnv = {
  ...process.env,
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};

export function git(project: string, ...args: string[]) {
  return execFileSync("git", args, {
    cwd: project,
    env: gitEnv,
    stdio: ["ignore", "pipe", "pipe"],
  })
    .toString()
    .trim();
}

export function leaveLocalWork(project: string) {
  git(project, "checkout", "-q", "-b", "local-unpushed");
  writeFileSync(path.join(project, "pushed-later.txt"), "committed\n");
  git(project, "add", "pushed-later.txt");
  git(project, "commit", "-q", "-m", "local only");
  writeFileSync(path.join(project, "uncommitted.txt"), "dirty\n");
}

export function checkoutState(project: string) {
  return {
    branch: git(project, "rev-parse", "--abbrev-ref", "HEAD"),
    head: git(project, "rev-parse", "HEAD"),
    status: git(project, "status", "--porcelain"),
  };
}

export function saveKey(home: string) {
  const directory = path.join(home, ".open-dough", "dashboard", "credentials");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  writeFileSync(
    path.join(directory, "grok.json"),
    `${JSON.stringify({ apiKey: "grok_test_not_a_secret" })}\n`,
    { mode: 0o600 },
  );
}
