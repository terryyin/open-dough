// A session entry's More session actions disclosure and the lifecycle actions
// it reveals. Scope may also be a panel or an already-open question, whose
// existing direct controls need no disclosure.
import { expect, type Locator } from "@playwright/test";

// The disclosure control itself, for a journey whose input or focus on it is
// under proof.
export const sessionActionsControl = (scope: Locator) =>
  scope.getByRole("button", { name: "More session actions", exact: true });

async function disclose(scope: Locator, control: Locator): Promise<Locator> {
  await scope.waitFor({ state: "attached" });
  if (
    (await control.count()) === 1 &&
    (await control.getAttribute("aria-expanded")) === "false"
  ) {
    // A visible session disclosure can still be disabled during startup.
    await expect(control).toBeEnabled();
    // Pressed from the keyboard, as the dashboard's normal cross-column
    // keyboard route does: its focus slides a paged-out Board column into
    // view, which a pointer click could miss mid-slide.
    await control.press("Enter");
  }
  return scope;
}

export const sessionActions = (scope: Locator) =>
  disclose(scope, sessionActionsControl(scope));

// The named lifecycle control after its entry disclosure is opened. A panel or
// in-place question already offering the control follows the same route.
export async function sessionAction(
  scope: Locator,
  name: string,
): Promise<Locator> {
  return (await sessionActions(scope)).getByRole("button", {
    name,
    exact: true,
  });
}

// The question Delete record… asks in place on an entry, a group named by its
// words, with its confirming and keeping answers. The caller states the words
// it expects the question to say.
export function deleteRecordQuestion(entry: Locator) {
  const question = entry.getByRole("group", {
    name: /^Delete this session's dashboard record\?/,
  });
  return {
    question,
    confirm: question.getByRole("button", {
      name: "Delete record",
      exact: true,
    }),
    keep: question.getByRole("button", { name: "Keep", exact: true }),
  };
}

// Presses the entry's Delete record…, opening its actions first, and returns
// the question it asks; answering it stays the caller's separate step.
export async function askToDeleteRecord(entry: Locator) {
  await (await sessionAction(entry, "Delete record…")).click();
  return deleteRecordQuestion(entry);
}
