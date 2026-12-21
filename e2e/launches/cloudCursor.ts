// The create the Grok Build cloud launch calls, answered on this machine.
// The dashboard posts once; a dropped response is recovered by GET of that id.
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";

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
  close(): Promise<void>;
};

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
          send(res, 200, {
            id,
            url: `https://cursor.com/agents/${id}`,
            status: "ACTIVE",
          });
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
        send(res, 201, {
          agent: {
            id: posted.agentId,
            url: `https://cursor.com/agents/${posted.agentId ?? ""}`,
          },
          run: {
            id: "run-created",
            agentId: posted.agentId,
            status: "RUNNING",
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
