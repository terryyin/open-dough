// The project setting file (.planning/open-dough.json) as the local
// authenticated read boundary (../../server/authenticatedRead.ts) answers it
// beside the agent profiles: read at the pinned revision only as part of the
// profile read, its text returned as published, and null when the revision has
// none. No client-supplied path reaches it. Tested in-process against real HTTP
// with a verified Git publication and fake GitHub provider answers. What the
// roster shows from it is ../../frontend-tests/stories/agent-roster-collection.spec.ts.

import {
  afterAll,
  beforeAll,
  describe,
  expect,
  onTestFinished,
  test,
} from "vitest";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { publishCommittedOrigin } from "../../test-support/committedOrigin.ts";
import { noConnection } from "../../test-support/originAnswers.ts";
import { verifyPublishedBacklog } from "../../test-support/support/sharedReads.ts";

const source = makeMe.aPublishedSource.openDough.please();
const settingsPath = ".planning/open-dough.json";

describe("authenticated agent settings read (development environment)", () => {
  let server: Awaited<ReturnType<typeof startInProcessAuthenticatedRead>>;

  beforeAll(async () => {
    server = await startInProcessAuthenticatedRead();
  });

  afterAll(async () => {
    await server.close();
  });

  async function publish(settings?: string) {
    const repository = await materializeRepository(
      makeMe.aRepository
        .withRevision("settings", {
          files: settings === undefined ? {} : { [settingsPath]: settings },
        })
        .please(),
    );
    onTestFinished(repository.cleanup);
    const published = await publishCommittedOrigin(server.github, {
      repository: source.repository,
      repoDir: repository.origin,
      revision: repository.revisions.settings,
    });
    await verifyPublishedBacklog(
      { baseURL: server.origin, ...server },
      published.revision,
    );
    return published;
  }

  const profilesAt = async (revision: string) =>
    rawRequest({
      url: `${server.origin}/__authenticated-read?source=${source.id}&revision=${revision}&agents=profiles`,
      headers: { Origin: server.origin },
    });

  test("the profile read returns the setting file's text published at the pinned revision", async () => {
    const { revision } = await publish('{"nerds":true}');
    const answered = await profilesAt(revision);
    expect(answered.status).toBe(200);
    expect(JSON.parse(answered.body)).toEqual({
      revision,
      profiles: [],
      settings: '{"nerds":true}',
    });
  });

  test("a revision without the setting file, or one that cannot be read, answers null", async () => {
    const { revision } = await publish();
    const absent = await profilesAt(revision);
    expect(absent.status).toBe(200);
    expect(JSON.parse(absent.body)).toEqual({
      revision,
      profiles: [],
      settings: null,
    });

    const unreadable = await publish('{"nerds":false}');
    unreadable.answerWith(settingsPath, noConnection);
    const failed = await profilesAt(unreadable.revision);
    expect(failed.status).toBe(200);
    expect(JSON.parse(failed.body)).toEqual({
      revision: unreadable.revision,
      profiles: [],
      settings: null,
    });
  });

  test("a client-supplied path to the setting file is refused as unreachable", async () => {
    const { revision } = await publish('{"nerds":true}');
    const refused = await rawRequest({
      url: `${server.origin}/__authenticated-read?source=${source.id}&revision=${revision}&path=${encodeURIComponent(settingsPath)}`,
      headers: { Origin: server.origin },
    });
    expect(refused.status).toBe(404);
  });
});
