// A cloud submission reaches only the published project, whatever the
// developer's checkout holds. Refused checkouts and each way a client closes are
// in ../../dashboard/backend-tests/launches/cloud-submission-*.spec.ts.
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { cloudSubmissions, prepareCloudProject } from "./cloudCodex.ts";
import {
  captureSubmission,
  capturedFolder,
  checkoutState,
  leaveUnpublishedWork,
  publishedContent,
  unpackedBundle,
  unpublishedWork,
} from "./cloudSubmission.ts";

test.use({ preparationHost: "codex" });

test.beforeEach(prepareCloudProject);

test("Cloud submission carries the published revision and none of my unpublished work", async ({
  dashboard,
  page,
  origin,
}) => {
  const { pin, mine } =
    await test.step("Given my checkout holds work I have not published", () => {
      leaveUnpublishedWork(origin);
      captureSubmission(dashboard.home);
      return {
        pin: origin.revision("base"),
        mine: checkoutState(origin.project),
      };
    });
  const dialog =
    await test.step("When I choose Codex Cloud for Story A's refinement", async () => {
      const card = storyCard(parts(page).backlog, "Story A");
      return (await pressStoryStart(card, "refinement")).chooseCloud();
    });
  const attempt = await test.step("And I start it", async () => {
    const accepted = nextAcceptedAttempt(page);
    await dialog.start();
    return accepted;
  });
  await test.step("Then Codex receives one submission", async () => {
    expect(await settledOutcome(dashboard, attempt.id)).toMatchObject({
      kind: "launched",
    });
    expect(cloudSubmissions(dashboard.home)).toHaveLength(1);
  });
  const bundle = await test.step("And a bundle of its refs unpacks", () =>
    unpackedBundle(dashboard.home));
  await test.step("And it holds only the published target and its history", () => {
    expect(bundle.refs).toEqual([
      `refs/heads/main ${pin}`,
      `refs/remotes/origin/main ${pin}`,
    ]);
    expect(bundle.content(pin)).toEqual(publishedContent(origin, pin));
  });
  const folder =
    await test.step("And I have the folder it submitted from", () =>
      capturedFolder(dashboard.home));
  await test.step("And that folder is a clean checkout of it from GitHub", () => {
    expect(folder.state).toMatchObject({
      head: "refs/heads/main\n",
      refs: `${bundle.refs.join("\n")}\n`,
      status: "",
    });
    expect(folder.origin).toBe(
      "remote.origin.url https://github.com/terryyin/open-dough.git",
    );
  });
  const reach =
    await test.step("And the provider can read its objects and files", () => ({
      "the bundle": bundle.objects(),
      "the folder's objects": folder.objects(),
      "the folder's files": folder.files(),
    }));
  for (const [work, marker] of Object.entries(unpublishedWork))
    await test.step(`And ${work} is nowhere within reach`, () => {
      for (const [place, content] of Object.entries(reach))
        expect(content.includes(marker), place).toBe(false);
    });
  await test.step("And no file in it names a folder on this machine", () => {
    expect(reach["the folder's files"].includes(origin.machine)).toBe(false);
  });
  await test.step("And my checkout, index and branches are as I left them", () => {
    expect(checkoutState(origin.project)).toEqual(mine);
  });
});
