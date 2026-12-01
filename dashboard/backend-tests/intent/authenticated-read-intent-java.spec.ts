// Java membership and pinned file admission share the same configured selector
// as Intent's real published listing; JUnit names and annotations add no filter.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import * as gitTreeFiles from "../../server/gitTreeFiles.ts";
import type { IntentLocationsAnswer } from "../../server/intentLocationsRead.ts";
import { describedFiles } from "../../test-support/describedRevisions.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { intentSettingsText } from "../../test-support/support/intentSettingsFile.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";

const root = "backend/src/test/java";
const testPath = "backend/src/test/java/com/example/CalculatorTest.java";
const helperPath = "backend/src/test/java/com/example/Fixture.java";
const examplesPath =
  "backend/src/test/java/com/example/CalculatorExamples.java";
const text = `package com.example;
import org.junit.jupiter.api.Test;
class CalculatorExamples { @Test void adds() { String value = "two"; } }
`;

test.describe("authenticated Java source selection", () => {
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
      { source: "open-dough", query: `&revision=${revision}&${query}` },
    );

  const cases = {
    withInclude: {
      location: makeMe.anIntentLocation
        .at(root)
        .ofKind("java", ["**/*Test.java"])
        .please(),
      selected: [testPath],
      refused: [
        helperPath,
        examplesPath,
        "backend/src/test/java/com/example/Notes.txt",
      ],
      declaration: { path: root, kind: "java", include: ["**/*Test.java"] },
    },
    withoutInclude: {
      location: makeMe.anIntentLocation.at(root).ofKind("java").please(),
      selected: [testPath, helperPath, examplesPath],
      refused: ["backend/src/test/java/com/example/Notes.txt"],
      declaration: { path: root, kind: "java" },
    },
    explicitSources: {
      location: makeMe.anIntentLocation
        .at(root)
        .withSources({ include: ["**/*Examples.java"], syntax: "java" })
        .please(),
      selected: [examplesPath],
      refused: [
        testPath,
        helperPath,
        "backend/src/test/java/com/example/Notes.txt",
      ],
      declaration: {
        path: root,
        sources: [{ include: ["**/*Examples.java"], syntax: "java" }],
      },
    },
  };

  async function expectSelection(scenario: (typeof cases)[keyof typeof cases]) {
    const published = publishes({
      files: describedFiles({
        files: {
          ".planning/open-dough.json": intentSettingsText(
            makeMe.intentSettings.withLocations(scenario.location).please(),
          ),
          [testPath]: text,
          [helperPath]: "class Fixture {}\n",
          [examplesPath]: text,
          "backend/src/test/java/com/example/Notes.txt": "not Java\n",
        },
      }),
    });
    const { revision } = published;
    boundary.github.serve(everyRepository, published);
    const fileReads = vi.spyOn(gitTreeFiles, "textAtTree");
    const listing = await read(revision, "intent=locations");
    expect(listing.status).toBe(200);
    const answer = JSON.parse(listing.body) as IntentLocationsAnswer;
    expect({
      ...answer,
      locations: answer.locations?.map((location) => ({
        ...location,
        files: location.files.toSorted(),
      })),
    }).toEqual({
      revision,
      locations: [
        { ...scenario.declaration, files: scenario.selected.toSorted() },
      ],
    });
    for (const path of scenario.selected) {
      const file = await read(revision, `path=${encodeURIComponent(path)}`);
      expect(file.status).toBe(200);
      expect(JSON.parse(file.body)).toMatchObject({
        revision,
        path,
        text: path === helperPath ? "class Fixture {}\n" : text,
      });
    }
    const refusedPaths = [...scenario.refused, "other/Test.java"];
    for (const path of refusedPaths) {
      const before = boundary.github.calls.length;
      const file = await read(revision, `path=${encodeURIComponent(path)}`);
      expect(file.status).toBe(404);
      expect(
        boundary.github.calls
          .slice(before)
          .some(
            ({ request }) =>
              request.kind === "content" && request.path === path,
          ),
      ).toBe(false);
    }
    const unsafePath = "backend/src/test/java/../secret.java";
    const unsafe = await read(
      revision,
      `path=${encodeURIComponent(unsafePath)}`,
    );
    expect(unsafe.status).toBe(400);

    const pathsRead = fileReads.mock.calls.map(([, , path]) => path);
    expect(pathsRead).toEqual(expect.arrayContaining(scenario.selected));
    for (const path of [...refusedPaths, unsafePath]) {
      expect(pathsRead).not.toContain(path);
    }
  }

  test("Java kind with include lists only matched .java files", () =>
    expectSelection(cases.withInclude));

  test("Java kind without include lists helpers and unfamiliar test names", () =>
    expectSelection(cases.withoutInclude));

  test("explicit Java sources select an unfamiliar filename without JUnit discovery", () =>
    expectSelection(cases.explicitSources));
});
