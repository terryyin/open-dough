// Mark as read in the banner's Messages (../../src/AutomaticStartMessages.tsx):
// the read is kept on the machine, the entry stays listed, an answer read
// before the mark cannot undo it, and a mark made on another page reaches this
// one at its own pace or when revealed. Listing and opening messages:
// ./automatic-start-messages.spec.ts.
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type {
  AutomaticStartMessage,
  AutomaticStartMessagesAnswer,
} from "../../src/automaticStartMessage.ts";
import type { PageReads } from "../../src/pageReads.tsx";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { revealPage } from "../sessions/session-card-mount.ts";
import {
  banner,
  messages as messagesButton,
} from "./dashboard-header-reading.ts";
import { focus } from "./project-navigation-frame.ts";
import {
  doughnut,
  doughnutStory,
  mountStoryUrl,
  wide,
} from "./story-url-frame.ts";

const hold = makeMe.anAutomaticStartMessage
  .holding({
    project: doughnut.source.id,
    identity: doughnutStory.identity,
    title: doughnutStory.title,
  })
  .please();
const listed = (
  ...saved: AutomaticStartMessage[]
): AutomaticStartMessagesAnswer => ({ kind: "messages", messages: saved });

const panel = page.getByRole("dialog", { name: "Messages", exact: true });
const shown = panel.getByRole("article", {
  name: doughnutStory.title,
  exact: true,
});
const markAsRead = shown.getByRole("button", { name: "Mark as read" });
const unreadCount = banner.getByRole("img", { name: /^\d+ unread$/ });

async function openMessages() {
  focus(messagesButton);
  await userEvent.keyboard("{Enter}");
  await expect.element(panel).toHaveFocus();
}

async function expectReadAndListed() {
  await expect.element(unreadCount).not.toBeInTheDocument();
  await expect.element(shown).toBeVisible();
  await expect.element(shown.getByText(/Unread/)).not.toBeInTheDocument();
  await expect.element(markAsRead).not.toBeInTheDocument();
}

test("Mark as read clears the count and keeps the entry, and a read answered after it stays read", async () => {
  let answerStale: (answer: AutomaticStartMessagesAnswer) => void = () =>
    undefined;
  const read = vi
    .fn<PageReads["messages"]>()
    .mockResolvedValueOnce(listed(hold))
    .mockImplementation(
      () =>
        new Promise((resolve) => {
          answerStale = resolve;
        }),
    );
  const mark = vi
    .fn<PageReads["messageReadMarks"]>()
    .mockResolvedValue(listed({ ...hold, read: true }));
  const frame = await mountStoryUrl(wide, {
    otherWork: [doughnut],
    messages: read,
    messageReadMarks: mark,
  });
  await expect.element(unreadCount).toHaveAccessibleName("1 unread");

  await openMessages();
  await markAsRead.click();
  await expectReadAndListed();
  expect(mark).toHaveBeenCalledExactlyOnceWith(hold.id);

  answerStale(listed(hold));
  await expectReadAndListed();
  frame.expectNoHostAction();
});

test("a mark made on another page reaches this page when it is revealed", async () => {
  let saved = hold;
  const read = vi.fn<PageReads["messages"]>(() =>
    Promise.resolve(listed(saved)),
  );
  const frame = await mountStoryUrl(wide, {
    otherWork: [doughnut],
    messages: read,
  });
  await expect.element(unreadCount).toHaveAccessibleName("1 unread");
  const show = revealPage();

  saved = { ...hold, read: true };
  show();
  await expect.element(unreadCount).not.toBeInTheDocument();
  await openMessages();
  await expectReadAndListed();
  frame.expectNoHostAction();
});

test("Messages refreshes on its own pace without a settled session overview", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const read = vi
    .fn<PageReads["messages"]>()
    .mockResolvedValueOnce(listed(hold))
    .mockResolvedValue(listed({ ...hold, read: true }));
  const sessionRead = vi.fn<PageReads["machine"]["readSessionsSince"]>(
    () => new Promise(() => undefined),
  );
  await mountStoryUrl(wide, { messages: read }, undefined, {
    read: sessionRead,
  });
  await expect.element(unreadCount).toHaveAccessibleName("1 unread");

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.element(unreadCount).not.toBeInTheDocument();
  expect(sessionRead).toHaveBeenCalledTimes(1);
});

test("by keyboard, a confirmed mark keeps focus in Messages, whose Escape returns to the Messages control", async () => {
  const frame = await mountStoryUrl(wide, {
    otherWork: [doughnut],
    messages: vi.fn<PageReads["messages"]>(() => Promise.resolve(listed(hold))),
    messageReadMarks: vi
      .fn<PageReads["messageReadMarks"]>()
      .mockResolvedValue(listed({ ...hold, read: true })),
  });
  await openMessages();
  await expect.element(markAsRead).toBeVisible();
  while (document.activeElement !== markAsRead.element()) await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expectReadAndListed();
  await expect.element(shown).toHaveFocus();

  await userEvent.keyboard("{Escape}");
  await expect.element(panel).not.toBeInTheDocument();
  await expect.element(messagesButton).toHaveFocus();
  frame.expectNoHostAction();
});

test("a refused mark says so and leaves the message unread", async () => {
  const frame = await mountStoryUrl(wide, {
    otherWork: [doughnut],
    messages: vi.fn<PageReads["messages"]>(() => Promise.resolve(listed(hold))),
    messageReadMarks: vi
      .fn<PageReads["messageReadMarks"]>()
      .mockRejectedValue(new Error("refused")),
  });
  await openMessages();
  await markAsRead.click();
  await expect
    .element(shown.getByRole("alert"))
    .toHaveTextContent("The message could not be marked read.");
  await expect.element(unreadCount).toHaveAccessibleName("1 unread");
  frame.expectNoHostAction();
});
