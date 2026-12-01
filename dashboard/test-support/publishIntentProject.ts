import type { Page } from "@playwright/test";
import type { IntentSettings } from "../../Distribution/tests/support/intentLocationTestData.mjs";
import type { CatalogPublication } from "./catalogProjectRecords.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { publishCommittedFileHistory } from "./committedFiles.ts";
import { fixtureCommitter } from "./support/publishedOrigin.ts";
import { intentSettingsText } from "./support/intentSettingsFile.ts";

// `published`'s files with `settings`, built through MakeMe or given as the
// exact settings text a case proves, and `sources` committed as its
// configured ref's one commit; returns that real revision and the requests.
export async function publishIntentProject(
  page: Page,
  published: Pick<CatalogPublication, "repository" | "ref" | "files">,
  settings: IntentSettings | string,
  sources: Readonly<Record<string, string>>,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
) {
  const history = await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withTrunkBranch(published.ref)
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", {
        backlog: null,
        files: {
          ...published.files,
          ".planning/open-dough.json":
            typeof settings === "string"
              ? settings
              : intentSettingsText(settings),
          ...sources,
        },
      })
      .please(),
    { repository: published.repository, trunk: "published", afterGitHubStops },
  );
  return { ...history, revision: history.revisions.published };
}
