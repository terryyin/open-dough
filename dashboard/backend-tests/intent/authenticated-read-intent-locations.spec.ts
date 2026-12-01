// Intent locations and location-selected file-at admission for the local
// authenticated read boundary. The selected Gherkin files are listed and
// file-at requests outside that selection are refused.

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import * as gitTreeFiles from "../../server/gitTreeFiles.ts";
import {
  backlog,
  featurePath,
  featureText,
  knownSourceId,
  outsidePath,
  settings,
  settingsPath,
} from "../../test-support/intentLocationsBoundaryFixtures.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { intentSettingsText } from "../../test-support/support/intentSettingsFile.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";

test.describe("authenticated Intent locations read", () => {
  let boundary: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;

  beforeEach(async () => {
    boundary = await startInProcessAuthenticatedRead();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await boundary.close();
  });

  const read = (revision: string, query: string) =>
    readAt(
      { baseURL: boundary.origin, origin: boundary.origin },
      { source: knownSourceId, query: `&revision=${revision}&${query}` },
    );

  test("lists nested .feature files under a configured gherkin location", async () => {
    const published = publishes({
      backlog,
      files: {
        [settingsPath]: intentSettingsText(
          makeMe.intentSettings
            .withLocations(
              makeMe.anIntentLocation
                .at("e2e_test/features")
                .labelled(" Feature scenarios ")
                .ofKind("gherkin")
                .please(),
            )
            .please(),
        ),
        [featurePath]: featureText,
        "e2e_test/features/recall/__image_snapshots__/x.png": "png",
      },
    });
    const { revision } = published;
    boundary.github.serve(everyRepository, published);
    const priorCalls = boundary.github.calls.length;
    const response = await read(revision, "intent=locations");
    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      revision,
      locations: [
        {
          path: "e2e_test/features",
          kind: "gherkin",
          label: "Feature scenarios",
          files: [featurePath],
        },
      ],
    });
    expect(boundary.github.calls.slice(priorCalls)).toEqual([]);
  });

  test("answers not-configured when the settings omit intent locations", async () => {
    const published = publishes({
      backlog,
      files: { [settingsPath]: "{}\n" },
    });
    const { revision } = published;
    boundary.github.serve(everyRepository, published);
    const response = await read(revision, "intent=locations");
    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      revision,
      locations: null,
    });
  });

  test("admits file-at for a path inside a configured location and refuses one outside", async () => {
    const published = publishes({
      backlog,
      files: {
        [settingsPath]: intentSettingsText(settings),
        [featurePath]: featureText,
        [outsidePath]: "# Outside\n",
      },
    });
    const { revision } = published;
    boundary.github.serve(everyRepository, published);
    const callsBefore = boundary.github.calls.length;
    const fileReads = vi.spyOn(gitTreeFiles, "textAtTree");
    const inside = await read(
      revision,
      `path=${encodeURIComponent(featurePath)}`,
    );
    expect(inside.status).toBe(200);
    expect(JSON.parse(inside.body)).toMatchObject({
      revision,
      path: featurePath,
      text: featureText,
    });

    const outside = await read(
      revision,
      `path=${encodeURIComponent(outsidePath)}`,
    );
    expect(outside.status).toBe(404);
    expect(JSON.parse(outside.body)).toMatchObject({
      error: "That path is not reachable from this source revision.",
    });
    expect(boundary.github.calls.slice(callsBefore)).toEqual([]);
    const pathsRead = fileReads.mock.calls.map(([, , path]) => path);
    expect(pathsRead).toContain(featurePath);
    expect(pathsRead).not.toContain(outsidePath);
  });

  test("marks empty, missing, and unsupported locations while listing usable ones", async () => {
    const published = publishes({
      backlog,
      files: {
        // A non-string label is ignored; a blank one trims away.
        [settingsPath]: JSON.stringify({
          intent: {
            locations: [
              makeMe.anIntentLocation
                .at("e2e_test/features")
                .ofKind("gherkin")
                .please(),
              { path: "no_such_dir", kind: "gherkin", label: 42 },
              makeMe.anIntentLocation
                .at("empty_features")
                .labelled(" ")
                .ofKind("gherkin")
                .please(),
              makeMe.anIntentLocation
                .at("frontend/src")
                .ofKind("unfamiliar-language")
                .please(),
            ],
          },
        }),
        [featurePath]: featureText,
        "empty_features/README.md": "# none\n",
        "frontend/src/app.ts": "export {}\n",
      },
    });
    const { revision } = published;
    boundary.github.serve(everyRepository, published);
    const response = await read(revision, "intent=locations");
    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      revision,
      locations: [
        {
          path: "e2e_test/features",
          kind: "gherkin",
          files: [featurePath],
        },
        {
          path: "no_such_dir",
          kind: "gherkin",
          files: [],
          problem: "no-matching-files",
        },
        {
          path: "empty_features",
          kind: "gherkin",
          files: [],
          problem: "no-matching-files",
        },
        {
          path: "frontend/src",
          kind: "unfamiliar-language",
          files: [],
          problem: "unsupported-kind",
        },
      ],
    });
  });
});
