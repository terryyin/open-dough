// The page's read of the deployment served now: only a readable identity
// document answers it.
import { expect, onTestFinished, test, vi } from "vitest";
import { readServedDeployment } from "../../src/deploymentSource.ts";

const identity = "b2".repeat(20);

function serve(response: Response) {
  const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(response);
  onTestFinished(() => {
    fetch.mockRestore();
  });
  return fetch;
}

test("the served identity is read beside the page, past the browser's cache", async () => {
  const fetch = serve(Response.json({ identity }));
  const { signal } = new AbortController();

  await expect(readServedDeployment(signal)).resolves.toBe(identity);
  expect(fetch).toHaveBeenCalledExactlyOnceWith("deployment.json", {
    signal,
    cache: "no-store",
  });
});

test.each([
  {
    served: "a non-success status",
    response: Response.json({ identity }, { status: 502 }),
  },
  {
    served: "an older deployment's page",
    response: new Response("<!doctype html><title>Dashboard</title>"),
  },
  {
    served: "a document without an identity",
    response: Response.json({ revision: identity }),
  },
  {
    served: "an identity that is not text",
    response: Response.json({ identity: 7 }),
  },
  { served: "an empty identity", response: Response.json({ identity: "" }) },
  { served: "no document", response: Response.json(null) },
])("$served is a failed read", async ({ response }) => {
  serve(response);
  await expect(
    readServedDeployment(new AbortController().signal),
  ).rejects.toThrow();
});
