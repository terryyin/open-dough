// Each Taken card shows who holds the work, from the agent profiles
// published beside the backlog at the snapshot's revision. The fake GitHub
// only publishes the files (takenAgentProfileRecords.ts) and lists the
// profile directory as GitHub's contents listing would; the local read
// boundary, the shared profile reader, and the page decide everything shown.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { fixtureCommitter } from "../../dashboard/test-support/support/publishedOrigin.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  expectMembership,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  collectAuthenticatedReads,
  profileListingsAt,
} from "../../dashboard/test-support/support/historicalCreditReads.ts";
import {
  inspectedDetail,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  enlargedView,
  expectOwnerMarks,
  expectPortrait,
} from "../../dashboard/test-support/agentPortrait.ts";
import {
  branchStory,
  files,
  lastInRotation,
  modelless,
  older,
  queued,
  repository,
  trunkStory,
} from "../../dashboard/test-support/takenAgentProfileRecords.ts";

test("each Taken card shows its published agent profile, or says plainly that none is recorded or readable", async ({
  afterGitHubStops,
  page,
}) => {
  const {
    requests,
    revisions: { published: revision },
  } = await publishCommittedFileHistory(
    page,
    makeMe.aRepository
      .withCheckoutIdentity(fixtureCommitter)
      .withRevision("published", { backlog: null, files })
      .please(),
    { repository, trunk: "published", afterGitHubStops },
  );

  const reads = collectAuthenticatedReads(page);
  await page.goto("/");

  const { taken, backlog: queue } = parts(page);
  await expectMembership(page, {
    taken: [trunkStory, branchStory, modelless, older, lastInRotation],
    backlog: [queued],
  });
  const card = (title: string) => storyCard(taken, title);
  // Detail holds mode, branch, and tool facts beyond the scan line. `detail`
  // reads an already-open region; `inspected` opens it when needed.
  const detail = (title: string) =>
    card(title).getByRole("region", { name: `Detail for ${title}` });
  const inspected = async (title: string) => {
    await showColumn(page, "Taken");
    return inspectedDetail(card(title));
  };
  await expect(page.getByText("Reading agent profile…")).toHaveCount(0);

  const scanLine = (title: string) => credit(card(title)).line;

  await test.step("a Trunk Mode profile shows its agent, credited human, tool, and model on the card, and its mode and trunk only in detail", async () => {
    await expect(scanLine(trunkStory)).toHaveText(
      "Akiho-chan · Fixture Committer · Claude Code · claude-opus-5-5",
    );
    await expect(card(trunkStory)).not.toContainText(
      /Trunk Mode|Trunk:|Human developer/,
    );
    const trunkDetail = await inspected(trunkStory);
    await expect(trunkDetail).toContainText(
      "Akiho-chan · Trunk Mode · Claude Code · claude-opus-5-5",
    );
    await expect(trunkDetail).toContainText("Trunk: origin/main");
  });

  await test.step("each recorded agent has its own approved portrait beside its name, and the owner text is unchanged", async () => {
    await expectPortrait(card(trunkStory), "Akiho-chan", {
      atlas: 1,
      position: "50% 12.5%",
    });
    await expectPortrait(card(branchStory), "Yuma-chan", {
      atlas: 1,
      position: "100% 12.5%",
    });
    await expectPortrait(card(modelless), "Sola-chan", {
      atlas: 1,
      position: "0% 87.5%",
    });
    await expectPortrait(card(lastInRotation), "Rina-chan", {
      atlas: 5,
      position: "50% 87.5%",
    });
    await expect(await inspected(lastInRotation)).toContainText(
      "Rina-chan · Story Branch Mode · Claude Code · claude-opus-5-5",
    );
    // The portrait is decorative: the card's accessible text is the owner
    // text alone, with no presence status.
    for (const title of [trunkStory, branchStory, modelless, lastInRotation]) {
      await expect(card(title)).not.toContainText(
        /online|active|offline|away/i,
      );
    }
  });

  await test.step("hovering a portrait shows it larger from where it stands", async () => {
    const portrait = credit(card(trunkStory)).portrait;
    const resting = await portrait.boundingBox();
    expect(resting).not.toBeNull();
    if (resting === null) return;
    const enlarged = async () => {
      const { shown, width, left } = await enlargedView(portrait);
      return { shown, width, left };
    };
    await portrait.hover();
    await expect.poll(enlarged).toEqual({
      shown: true,
      width: resting.width * 3,
      left: 0,
    });
    await page.mouse.move(0, 0);
    await expect.poll(async () => (await enlarged()).shown).toBe(false);
  });

  await test.step("every recorded developer's scan line names its human, tool, and model, with gaps as text, and leaves mode and branch to the detail", async () => {
    await expect(scanLine(branchStory)).toHaveText(
      "Yuma-chan · Fixture Committer · Codex · gpt-5-codex",
    );
    await expect(scanLine(modelless)).toHaveText(
      `Sola-chan · Fixture Committer · ${hostName("cursor")} · model not recorded`,
    );
    await expect(scanLine(lastInRotation)).toHaveText(
      "Rina-chan · Fixture Committer · Claude Code · claude-opus-5-5",
    );
  });

  // Distinct mode/host assets once at desktop; lastInRotation reuses Story
  // Branch and Claude. Narrow rechecks clearance on one already-proved card.
  await test.step("each recorded mode and host has its own mark beside its label, clear of the portrait; narrow width keeps that clearance for one already-proved card", async () => {
    const uniqueMarks = [
      [trunkStory, ["Trunk Mode", "trunk.svg", "Claude Code", "claude.png"]],
      [
        branchStory,
        ["Story Branch Mode", "story-branch.svg", "Codex", "codex.png"],
      ],
      [
        modelless,
        ["Trunk Mode", "trunk.svg", hostName("cursor"), "cursor.png"],
      ],
    ] as const;
    for (const [title, marks] of uniqueMarks) {
      await inspected(title);
      await expectOwnerMarks(card(title), marks);
      await expect(card(title).locator(".owner-model img")).toHaveCount(0);
    }
    await page.setViewportSize({ width: 360, height: 900 });
    await expectOwnerMarks(card(branchStory), uniqueMarks[1][1]);
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  await test.step("a Story Branch Mode profile shows its branch as context, never as work on trunk", async () => {
    const branchDetail = detail(branchStory);
    await expect(branchDetail).toContainText(
      "Yuma-chan · Story Branch Mode · Codex · gpt-5-codex",
    );
    await expect(branchDetail).toContainText(
      "Branch context: codex/same-machine-merge-queue (story branch work; not on trunk)",
    );
    await expect(branchDetail).not.toContainText("Trunk Mode");
    await expect(branchDetail).not.toContainText("Trunk:");
  });

  await test.step("a profile that does not record the model says so", async () => {
    await expect(detail(modelless)).toContainText(
      `Sola-chan · Trunk Mode · ${hostName("cursor")} · model not recorded`,
    );
  });

  await test.step("a Taken entry without a profile shows that its owner is not recorded", async () => {
    await expect(card(older)).toContainText("Owner not recorded");
    await expect(card(older)).not.toContainText("-chan");
    await expect(credit(card(older)).portrait).toHaveCount(0);
    await expect(card(older).locator("img")).toHaveCount(0);
  });

  await test.step("a malformed profile is shown as unreadable and matched to no entry, while a preparation assignment is neither", async () => {
    await expect(
      taken.getByRole("list", { name: "Unreadable agent profiles" }),
    ).toHaveText([
      "Agent profile mana-chan.json is unreadable: profile is not JSON. It is not matched to any entry.",
    ]);
    for (const agent of ["Mana-chan", "Kirara-chan"])
      await expect(
        taken.getByRole("article").filter({ hasText: agent }),
      ).toHaveCount(0);
    await expect(credit(taken).portrait).toHaveCount(4);
    // Scan-line host marks plus mode/host marks in already-open details;
    // lastInRotation reuses assets proved above; no-profile entry has none.
    await expect(credit(credit(taken).owner).marks).toHaveCount(4);
    for (const title of [trunkStory, branchStory, modelless, lastInRotation]) {
      await expect(credit(card(title)).marks).toHaveCount(3);
    }
    await inspected(older);
    await expect(credit(card(older)).marks).toHaveCount(0);
  });

  // Its scan line and marks belong to backlog-preparing.spec.ts.
  await test.step("a queued entry shows its preparation assignment as Preparing, never as an owner", async () => {
    await showColumn(page, "Backlog");
    const preparing = storyCard(queue, queued);
    await expect(credit(preparing).activity).toHaveText("Preparing");
    await expectPortrait(preparing, "Kirara-chan", {
      atlas: 2,
      position: "0% 12.5%",
    });
    await expect(credit(preparing).mode).toHaveCount(0);
    await expect(preparing).not.toContainText("Owner");
    await expect(preparing).not.toContainText(/Mode|Branch context|Trunk:/);
  });

  await test.step("the profile directory is listed at the revision, and only profile files are read", () => {
    expect(profileListingsAt(reads, revision)).toHaveLength(1);
    expect(
      requests.filter(
        ({ request }) =>
          request.kind === "content" || request.kind === "listing",
      ),
    ).toEqual([]);
  });
});
