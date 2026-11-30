// Messages in the banner (../../src/AutomaticStartMessages.tsx): the unread
// count of the answered held automatic starts, the list newest first, and
// each message's story opened through the page's story references, which
// leave the message unread. Marking read:
// ./automatic-start-message-reads.spec.ts.
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { AutomaticStartMessage } from "../../src/automaticStartMessage.ts";
import type { PageReads } from "../../src/pageReads.tsx";
import {
  banner,
  compactProject,
  expectBannerRow,
  messages as messagesButton,
} from "./dashboard-header-reading.ts";
import { boardReading } from "./board-reading-page.ts";
import { focus } from "./project-navigation-frame.ts";
import { referenceNotice, showsReached } from "./story-reference-frame.ts";
import {
  doughnut,
  doughnutStory,
  mountStoryUrl,
  projectChoice,
  wide,
} from "./story-url-frame.ts";

const narrow = { width: 390, height: 844 };

// A hold of a story in Doughnut, the project these frames serve.
const inDoughnut = (identity: string, title: string) =>
  makeMe.anAutomaticStartMessage.holding({
    project: doughnut.source.id,
    identity,
    title,
  });
const doughnutHold = () =>
  inDoughnut(doughnutStory.identity, doughnutStory.title);

const panel = page.getByRole("dialog", { name: "Messages", exact: true });
const entries = panel.getByRole("list", { name: "Held automatic starts" });
const entry = (title: string) =>
  entries.getByRole("article", { name: title, exact: true });
const unreadCount = banner.getByRole("img", { name: /^\d+ unread$/ });

function answering(...saved: AutomaticStartMessage[]) {
  return vi.fn<PageReads["messages"]>(() =>
    Promise.resolve({ kind: "messages", messages: saved }),
  );
}

async function openMessages() {
  focus(messagesButton);
  await userEvent.keyboard("{Enter}");
  await expect.element(panel).toHaveFocus();
}

test("the banner counts unread holds and lists each explanation newest first, closing back to Messages", async () => {
  const failedRun = "Trunk a1b2c3d failed CI: https://example.test/runs/41";
  const read = answering(
    doughnutHold()
      .heldAt("2026-11-30T10:30:00.000Z")
      .because("The trunk build failed.", failedRun)
      .please(),
    inDoughnut("SEED-12#supplier", "Wait for the supplier")
      .heldAt("2026-11-30T09:00:00.000Z")
      .because(
        "The start script refused the story.",
        "published preparation is not-ready: Scope unresolved",
      )
      .please(),
    inDoughnut("SEED-11#older", "An older hold already read")
      .heldAt("2026-11-29T08:00:00.000Z")
      .alreadyRead()
      .please(),
  );
  const frame = await mountStoryUrl(wide, {
    otherWork: [doughnut],
    messages: read,
  });
  await expect.element(unreadCount).toHaveAccessibleName("2 unread");
  await expectBannerRow(projectChoice("Open Dough"));

  await openMessages();
  await expect
    .poll(() =>
      entries
        .getByRole("article")
        .all()
        .map((article) => article.element().getAttribute("aria-label")),
    )
    .toEqual([
      doughnutStory.title,
      "Wait for the supplier",
      "An older hold already read",
    ]);
  const newest = entry(doughnutStory.title);
  await expect
    .element(newest.getByRole("link", { name: doughnutStory.title }))
    .toBeVisible();
  for (const shown of [
    `Doughnut · ${doughnutStory.identity} · Unread`,
    "The trunk build failed.",
    failedRun,
  ])
    await expect
      .element(newest.getByText(shown, { exact: true }))
      .toBeVisible();
  expect(newest.element().querySelector("time")?.dateTime).toBe(
    "2026-11-30T10:30:00.000Z",
  );
  await expect
    .element(
      entry("Wait for the supplier").getByText(
        "published preparation is not-ready: Scope unresolved",
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect
    .element(entry("An older hold already read").getByText(/Unread/))
    .not.toBeInTheDocument();

  await userEvent.keyboard("{Escape}");
  await expect.element(panel).not.toBeInTheDocument();
  await expect.element(messagesButton).toHaveFocus();
  frame.expectNoHostAction();
});

test("on a narrow viewport the banner stays one row and a message opens its story in its project, still unread", async () => {
  const read = answering(doughnutHold().please());
  const frame = await mountStoryUrl(narrow, {
    otherWork: [doughnut],
    messages: read,
  });
  await expectBannerRow(compactProject);
  await expect.element(unreadCount).toHaveAccessibleName("1 unread");

  await openMessages();
  focus(entry(doughnutStory.title).getByRole("link"));
  await userEvent.keyboard("{Enter}");
  await expect.element(compactProject).toHaveValue("doughnut");
  await showsReached(
    boardReading
      .column("Backlog")
      .getByRole("article", { name: doughnutStory.title, exact: true }),
  );
  await expect.element(unreadCount).toHaveAccessibleName("1 unread");
  frame.expectNoHostAction();
});

test("a message whose story has disappeared shows the ordinary unavailable feedback and stays readable", async () => {
  const gone = "SEED-404#gone";
  const read = answering(
    inDoughnut(gone, "A story since removed")
      .because("The trunk build failed.", "Trunk d4e5f6a failed CI.")
      .please(),
  );
  const frame = await mountStoryUrl(wide, {
    otherWork: [doughnut],
    messages: read,
  });
  await openMessages();
  await entry("A story since removed").getByRole("link").click();
  await expect
    .element(
      referenceNotice.getByText(
        `${gone} is unavailable in Doughnut's dashboard.`,
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect
    .element(
      entry("A story since removed").getByText("Trunk d4e5f6a failed CI.", {
        exact: true,
      }),
    )
    .toBeVisible();
  frame.expectNoHostAction();
});
