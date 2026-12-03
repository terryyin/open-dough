import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import {
  confirmationUnavailable,
  submitAndCloseConfirmMs,
} from "../../src/submitAndCloseTerminal.ts";
import { activateButton } from "../page-objects/activateButton.ts";
import { terminal, terminalStatus } from "../sessions/session-terminal-page.ts";
import { actions, submitAndClose } from "./terminal-input-controls.ts";
import { mountTerminalInput } from "./terminal-input-mount.ts";

const commandEnter = "{Meta>}{Enter}{/Meta}";
const enters = (sent: () => string[]) =>
  sent().filter((input) => input === "\r").length;

test("Command+Enter from Session actions sends one Enter while confirming and closes once the session works", async () => {
  const { sent, holdNextRead } = await mountTerminalInput({
    activity: "review",
  });
  const confirmWorking = holdNextRead("working");
  await userEvent.keyboard("{Alt>}{F10}{/Alt}");
  await expect.element(actions).toHaveFocus();
  await userEvent.keyboard(commandEnter);
  await activateButton(submitAndClose);
  expect(enters(sent)).toBe(1);
  await expect.element(terminal).toBeVisible();
  confirmWorking();
  await expect.element(terminal).not.toBeInTheDocument();
  expect(enters(sent)).toBe(1);
});

test("Submit and close on a working session sends no Enter and keeps the terminal", async () => {
  const { sent } = await mountTerminalInput({ activity: "working" });
  await activateButton(submitAndClose);
  expect(enters(sent)).toBe(0);
  await expect.element(terminal).toBeVisible();
});

test("Command+Enter outside the terminal panel sends no Enter", async () => {
  const { sent } = await mountTerminalInput({ activity: "review" });
  (document.activeElement as HTMLElement).blur();
  await userEvent.keyboard(commandEnter);
  expect(enters(sent)).toBe(0);
  await expect.element(terminal).toBeVisible();
});

test("an attachment ending while confirming makes confirmation unavailable, and Submit and close then sends nothing", async () => {
  const { attachment, sent, holdNextRead } = await mountTerminalInput({
    activity: "review",
  });
  holdNextRead("review");
  await activateButton(submitAndClose);
  expect(enters(sent)).toBe(1);
  attachment.end();
  // The ended attachment, not the confirmation bound, answers.
  await expect
    .element(terminalStatus.getByText(confirmationUnavailable), {
      timeout: submitAndCloseConfirmMs / 4,
    })
    .toBeVisible();
  await activateButton(submitAndClose);
  expect(enters(sent)).toBe(1);
  await expect.element(terminal).toBeVisible();
});
