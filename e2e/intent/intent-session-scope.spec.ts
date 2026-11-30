// A Done story's sessions published from another machine are Intent's review
// scopes on a machine with no launch of them: a chosen session's comparison
// lists only its own files, and Whole story returns to the story. Several
// chosen sessions combine into one comparison of their own changes, leaving
// out the work published between them.
// Frontend naming and ordering: ../../dashboard/frontend-tests/intent/intent-story-compare-sessions.spec.ts.
// A session's recorded runs and shared-checkout warning: ../../dashboard/frontend-tests/intent/intent-story-compare-session-runs.spec.ts.

import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  publishedPairAdding,
  publishedPairWriting,
  trunkAdvancedWith,
} from "../../dashboard/test-support/originatingMachine.ts";
import {
  openIntentReviewChanges,
  type IntentReviewChanges,
} from "../../dashboard/test-support/reviewChangesPage.ts";
import {
  queuedIdentity,
  type StartOrigin,
} from "../../dashboard/test-support/support/startOrigin.ts";
import { intentTrunkCompletionOntoTip } from "../../dashboard/test-support/support/intentCompletedHistory.ts";
import { publishDeclaredTrunk } from "../../dashboard/test-support/support/storyCiComparisonBaseline.ts";
import { test } from "../../dashboard/test-support/support/preparationPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { sessionRecordPathBeside } from "../../Distribution/src/skills/dough-execute-plan/scripts/session-record.mjs";
import { defaultBacklogPath } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-store.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";

test.use({ preparationHost: "codex", projectFolders: ["open-dough"] });

const storyTitle = "Story A";
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

// The file each of another machine's sessions of the story adds.
const files = {
  firstRefinement: "first-refinement.txt",
  execution: "execution.txt",
  secondRefinement: "second-refinement.txt",
  followUp: "follow-up.txt",
  unrelated: "unrelated.txt",
  fix: "fix.txt",
};

// Another machine's sessions of the story, each closing one trunk pair that
// adds its own file, oldest first, with their close records on trunk; answers
// trunk's revision after the last record.
function publishedSessions(origin: StartOrigin) {
  const builder = () => makeMe.aSessionRecord;
  const sessions = [
    [files.firstRefinement, builder().forRefinementOf(queuedIdentity), 40],
    [files.execution, builder().forExecutionOf(queuedIdentity), 30],
    [files.secondRefinement, builder().forRefinementOf(queuedIdentity), 20],
    [files.followUp, builder().forStory(queuedIdentity), 10],
  ] as const;
  let revision = "";
  for (const [file, session, closed] of sessions)
    revision = publishedClose(
      origin,
      session.closing(publishedPairAdding(origin, file)),
      closed,
    );
  return revision;
}

// Trunk publishes `session`'s close record, closed `closed` minutes ago;
// answers trunk's revision with the record.
function publishedClose(
  origin: StartOrigin,
  session: ReturnType<typeof makeMe.aSessionRecord.forStory>,
  closed: number,
) {
  const record = session.closedAt(minutesAgo(closed)).please();
  return trunkAdvancedWith(
    origin,
    sessionRecordPathBeside(defaultBacklogPath, record.sessionId),
    `${JSON.stringify(record)}\n`,
  );
}

test("Intent reviews one published session of a Done story without its launch here", async ({
  page,
  origin,
}) => {
  await publishDeclaredTrunk(origin, intentTrunkCompletionOntoTip());
  await test.step("Given another machine published two refinements, an execution and an ad hoc follow-up of the story", () =>
    publishCommittedOrigin(page, {
      repoDir: origin.origin,
      revision: publishedSessions(origin),
      repository: "terryyin/open-dough",
      follows: true,
    }));
  const review =
    await test.step("When this machine, with no launch of them, opens the Done story in Intent", async () => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await page.goto("/");
      return openIntentReviewChanges(
        page,
        storyCard(parts(page).recentlyDone, storyTitle),
      );
    });
  await test.step("Then Review scope offers Whole story and each session once, oldest first", () =>
    review.comparison.expectSessions([
      "Whole story",
      "Refinement",
      "Execution",
      "Refinement",
      "Title unavailable",
    ]));
  await test.step("When it chooses the second refinement", () =>
    review.comparison.chooseSession(3));
  await test.step("Then the comparison lists only that refinement's file", async () => {
    await review.files.expectOnlyChangedFile(`Added ${files.secondRefinement}`);
    await review.files.expectTreeLacksText(
      files.firstRefinement,
      files.execution,
      files.followUp,
    );
  });
  await test.step("When it returns to Whole story", () =>
    review.comparison.chooseSession(0));
  await test.step("Then the story comparison no longer lists the session's file", () =>
    review.files.expectTreeLacksText(files.secondRefinement));
});

// The file the execution changes and the fix corrects again, as each version
// leaves it.
const corrected = "corrected.txt";
const correctedReading = (line: string) => `kept\n${line}\n`;

// Another machine's sessions of the story, oldest first: an execution changing
// the corrected line, an unrelated trunk commit, a refinement follow-up adding
// its file, and a fix that corrects the line again and then adds its own file;
// answers trunk's revision after the last record.
function publishedExecutionAndFix(origin: StartOrigin) {
  const builder = () => makeMe.aSessionRecord;
  trunkAdvancedWith(origin, corrected, correctedReading("original"));
  publishedClose(
    origin,
    builder()
      .forExecutionOf(queuedIdentity)
      .closing(
        publishedPairWriting(origin, corrected, correctedReading("executed")),
      ),
    30,
  );
  trunkAdvancedWith(origin, files.unrelated);
  publishedClose(
    origin,
    builder()
      .forRefinementOf(queuedIdentity)
      .closing(publishedPairAdding(origin, files.followUp)),
    20,
  );
  const correcting = publishedPairWriting(
    origin,
    corrected,
    correctedReading("corrected"),
  );
  return publishedClose(
    origin,
    builder()
      .forStory(queuedIdentity)
      .closing(correcting)
      .andClosing(publishedPairAdding(origin, files.fix)),
    10,
  );
}

test("Intent combines another machine's execution and fix without the work published between them", async ({
  page,
  origin,
}) => {
  await publishDeclaredTrunk(origin, intentTrunkCompletionOntoTip());
  await test.step("Given another machine published the story's execution, a refinement follow-up and a fix, with an unrelated trunk commit after the execution", () =>
    publishCommittedOrigin(page, {
      repoDir: origin.origin,
      revision: publishedExecutionAndFix(origin),
      repository: "terryyin/open-dough",
      follows: true,
    }));
  const openStory = async () => {
    await page.goto("/");
    return openIntentReviewChanges(
      page,
      storyCard(parts(page).recentlyDone, storyTitle),
    );
  };
  // Chooses the execution and the fix, then reads the corrected file.
  const chooseBoth = async (review: IntentReviewChanges) => {
    await review.comparison.chooseSession(1);
    await review.comparison.chooseSession(3);
    await review.files.choose(`Modified ${corrected}`);
  };
  const expectCombined = async (review: IntentReviewChanges) => {
    await review.comparison.expectSessionChosen(1, 3);
    await review.files.expectChangedFiles([
      `Modified ${corrected}`,
      `Added ${files.fix}`,
    ]);
    await review.files.expectTreeLacksText(files.unrelated, files.followUp);
    await review.diffs.expectChangedLines(`Modified ${corrected}`, {
      removed: ["-original"],
      added: ["+corrected"],
    });
  };
  const review =
    await test.step("When this machine, with no launch of them, opens the Done story in Intent and chooses the execution and the fix", async () => {
      await page.setViewportSize({ width: 1600, height: 900 });
      const opened = await openStory();
      await chooseBoth(opened);
      return opened;
    });
  await test.step("Then the comparison lists only their files, with the corrected line's final version", () =>
    expectCombined(review));
  const reloaded =
    await test.step("When the page reloads and it chooses both again", async () => {
      const opened = await openStory();
      await chooseBoth(opened);
      return opened;
    });
  await test.step("Then the same combined comparison shows", () =>
    expectCombined(reloaded));
});
