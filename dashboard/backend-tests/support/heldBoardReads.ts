// Board reads a page repeats while it holds an earlier answer, sent to the real
// read boundary over one repository.
import { onTestFinished } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { routeOriginThroughServedHomes } from "../../test-support/support/fixtureOriginRoute.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  rawRequest,
  type RawResponse,
} from "../../test-support/support/rawHttp.ts";
import {
  readUrl,
  verifyPublishedBacklog,
} from "../../test-support/support/sharedReads.ts";

const source = makeMe.aPublishedSource.openDough.please();

// The token identifying the content a Board read answered with.
export function contentToken(response: RawResponse) {
  const target = response.headers["board-content"];
  if (typeof target !== "string") throw new Error(response.body);
  return target;
}

// The read boundary over `repository`, asked with the answer a page holds.
export async function boundaryFor(repository: string) {
  const { origin, github, close } = await startInProcessAuthenticatedRead();
  onTestFinished(close);
  const route = (project: string) => {
    routeOriginThroughServedHomes(github, repository, project);
  };
  route(source.repository);
  return {
    route,
    verify: (revision: string, project = source.id) =>
      verifyPublishedBacklog(
        { baseURL: origin, origin, github },
        revision,
        project,
      ),
    read: (query: string, base?: string, project = source.id) =>
      rawRequest({
        url: readUrl(origin, { source: project, query }),
        headers: { Origin: origin, ...(base && { "board-base": base }) },
      }),
  };
}
