// The banner's machine-wide Messages: its control with the unread count, the
// held automatic starts it lists, and each entry's Mark as read
// (../src/AutomaticStartMessages.tsx).
import { expect, type Page } from "@playwright/test";

export function messages(page: Page) {
  const control = page
    .getByRole("banner")
    .getByRole("button", { name: "Messages", exact: true });
  // The unread count sits beside the button, in its control group.
  const count = control
    .locator("xpath=..")
    .getByRole("img", { name: /unread$/ });
  const list = page
    .getByRole("dialog", { name: "Messages" })
    .getByRole("list", { name: "Held automatic starts" });
  const entry = (title: string) =>
    list.getByRole("article", { name: title, exact: true });
  return {
    async expectUnread(unread: number) {
      if (unread === 0) await expect(count).toHaveCount(0);
      else await expect(count).toHaveAccessibleName(`${unread} unread`);
    },
    async open() {
      if ((await control.getAttribute("aria-expanded")) !== "true")
        await control.click();
      return list;
    },
    entry,
    async markRead(title: string) {
      await entry(title).getByRole("button", { name: "Mark as read" }).click();
      await expect(entry(title)).toBeFocused();
    },
  };
}
