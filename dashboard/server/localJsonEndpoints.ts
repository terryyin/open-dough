// The request handling shared by this dashboard's local JSON settings
// endpoints (projects, OpenAI access, terminal theme, feedback maintenance,
// host status):
// only the listed paths are taken, every request must come from this
// dashboard's own page, the answer is JSON that is never cached, and closing
// the server aborts what is still pending. A `RefusedRequest` answers its own status and message; any
// other failure is answered as `failure` describes it. The result is a
// boundary install (`./localBoundary.ts`) for whichever server mounts it.
import { createHash } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { readTimeoutMs } from "./ghRead.ts";
import type { BoundaryInstall } from "./localBoundary.ts";
import { RefusedRequest, verifyLocalOrigin } from "./localOrigin.ts";
import { withResponseSignal } from "./responseSignal.ts";

export type EndpointFailure = {
  readonly status: number;
  readonly body: Readonly<Record<string, unknown>>;
};

// An endpoint may tag a successful answer after admission. Only a read
// can omit the body, even if a change also carries the same validator.
export class TaggedJson {
  readonly serialized: string;
  readonly etag: string;

  constructor(scope: string, body: object) {
    this.serialized = JSON.stringify(body);
    const digest = createHash("sha256")
      .update(JSON.stringify(scope))
      .update(this.serialized)
      .digest("hex");
    this.etag = `"${digest}"`;
  }
}

export function localJsonEndpoints(
  endpoints: readonly string[],
  answer: (
    req: IncomingMessage,
    pathname: string,
    signal: AbortSignal,
  ) => Promise<unknown>,
  failure: (error: unknown) => EndpointFailure,
): (...args: Parameters<BoundaryInstall>) => () => void {
  return (middlewares) => {
    const pending = new Set<AbortController>();
    middlewares.use((req, res, next) => {
      const pathname = new URL(req.url ?? "", "http://placeholder").pathname;
      if (!endpoints.includes(pathname)) {
        next();
        return;
      }
      const controller = new AbortController();
      pending.add(controller);
      const respond = (status: number, body: unknown) => {
        if (res.destroyed || res.writableEnded) return;
        res.setHeader("Cache-Control", "no-store");
        let serialized: string;
        if (body instanceof TaggedJson) {
          res.setHeader("ETag", body.etag);
          if (
            req.method === "GET" &&
            req.headers["if-none-match"] === body.etag
          ) {
            res.writeHead(304);
            res.end();
            return;
          }
          serialized = body.serialized;
        } else {
          serialized = JSON.stringify(body);
        }
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(serialized);
      };
      void withResponseSignal(
        res,
        async (signal) => {
          verifyLocalOrigin(req);
          return answer(
            req,
            pathname,
            AbortSignal.any([signal, controller.signal]),
          );
        },
        readTimeoutMs(),
      )
        .then(
          (body) => {
            respond(200, body);
          },
          (error: unknown) => {
            const { status, body } =
              error instanceof RefusedRequest
                ? { status: error.status, body: { error: error.message } }
                : failure(error);
            respond(status, body);
          },
        )
        .finally(() => {
          pending.delete(controller);
        });
    });
    return () => {
      for (const controller of pending) controller.abort();
      pending.clear();
    };
  };
}
