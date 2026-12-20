import { expect, test, vi } from "vitest";
import type { publishBacklogOrder } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-publish.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  admitBacklogOrder,
  saveBacklogOrder,
} from "../../server/backlogOrderBoundary.ts";
import {
  backlogOrderResultSchema,
  type BacklogOrderRequest,
} from "../../src/backlogOrder.ts";

const project = makeMe.aConfiguredProject
  .with({
    ...makeMe.aPublishedSource.openDough.please(),
    ref: "release/current",
    backlogPath: "plans/Queue.md",
    localPath: "/checkout",
  })
  .please();
const origin = "git@github.com:terryyin/open-dough.git";
const signal = new AbortController().signal;
const request: BacklogOrderRequest = {
  source: project.id,
  baseRevision: "a".repeat(40),
  identities: ["B", "C", "A"],
};
const lookup = (id: string) => (id === project.id ? project : undefined);
const inspect = () => Promise.resolve([origin]);

test("sends the pinned order to the configured target and returns the accepted revision", async () => {
  const revision = "b".repeat(40);
  const publish = vi
    .fn<typeof publishBacklogOrder>()
    .mockResolvedValue({ status: "accepted", revision });

  const result = await saveBacklogOrder(admitBacklogOrder(request), signal, {
    lookup,
    inspect: (path, branch) =>
      Promise.resolve(
        path === project.localPath && branch === project.ref
          ? [origin]
          : undefined,
      ),
    publish,
  });

  expect(publish).toHaveBeenCalledExactlyOnceWith({
    origin: "https://github.com/terryyin/open-dough.git",
    credentialHelper: "!gh auth git-credential",
    branch: project.ref,
    backlogPath: project.backlogPath,
    baseRevision: request.baseRevision,
    identities: ["B", "C", "A"],
  });
  expect(result).toEqual({ status: "accepted", revision });
});

test.each([
  { baseRevision: "main" },
  { identities: ["A", 5] },
  { identities: ["B", "B", "A"] },
  { backlogPath: "other.md" },
  { credentialHelper: "different" },
])(
  "rejects malformed or caller-selected inputs %j before publication",
  (overrides) => {
    expect(() => admitBacklogOrder({ ...request, ...overrides })).toThrow(
      "The backlog order request is malformed.",
    );
  },
);

test("an unknown project cannot publish", async () => {
  const publish = vi.fn<typeof publishBacklogOrder>();
  const unknown = { ...request, source: "unknown" };
  await expect(
    saveBacklogOrder(unknown, signal, { lookup, inspect, publish }),
  ).rejects.toMatchObject({ status: 404 });
  expect(publish).not.toHaveBeenCalled();
});

test.each([
  { problem: "a nested directory", origins: undefined },
  {
    problem: "a mismatched fetch",
    origins: ["git@github.com:other/project.git"],
  },
  {
    problem: "a different push URL",
    origins: [origin, "https://github.com/other/project"],
  },
])("refuses $problem before publication", async ({ origins }) => {
  const publish = vi.fn<typeof publishBacklogOrder>();
  const result = await saveBacklogOrder(request, signal, {
    lookup,
    inspect: () => Promise.resolve(origins),
    publish,
  });

  expect(result.status).toBe("failed");
  if (result.status === "failed") expect(result.message).toContain("checkout");
  expect(publish).not.toHaveBeenCalled();
});

test("a project removed while verifying the checkout cannot publish", async () => {
  const publish = vi.fn<typeof publishBacklogOrder>();
  const result = await saveBacklogOrder(request, signal, {
    lookup: vi.fn<typeof lookup>().mockReturnValueOnce(project),
    inspect,
    publish,
  });

  expect(result.status).toBe("failed");
  expect(publish).not.toHaveBeenCalled();
});

test("a conflicting order reaches the Board with its message and the trunk revision", async () => {
  const conflict = {
    status: "conflict",
    message: "Your order and the one on origin disagree about “B”.",
    incoming: "d".repeat(40),
  } as const;
  const result = await saveBacklogOrder(request, signal, {
    lookup,
    inspect,
    publish: () => Promise.resolve(conflict),
  });
  expect(backlogOrderResultSchema.parse(result)).toEqual(conflict);
});

test("a definite failure returns the workflow's retry guidance", async () => {
  const message = "Check branch permissions before retrying.";
  const result = await saveBacklogOrder(request, signal, {
    lookup,
    inspect,
    publish: () => Promise.resolve({ status: "failed", message }),
  });
  expect(result).toEqual({ status: "failed", message });
});

test("an unconfirmed push keeps recovery coordinates on the server", async () => {
  using warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  const candidate = "c".repeat(40);
  const workspace = "/private/workspace";
  const message = "Check the published backlog before retrying.";
  const result = await saveBacklogOrder(request, signal, {
    lookup,
    inspect,
    publish: () =>
      Promise.resolve({ status: "uncertain", message, workspace, candidate }),
  });

  expect(result).toEqual({ status: "uncertain", message });
  expect(warning).toHaveBeenCalledWith(
    expect.any(String),
    workspace,
    candidate,
  );
});
