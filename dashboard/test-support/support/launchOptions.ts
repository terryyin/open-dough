// A launch dialog's Options: its checkboxes, exclusive groups of radios and the
// command line they build, read from the dialog as its Host currently names it.

import { expect, type Locator } from "@playwright/test";

// A named group's radio choice within `scope`.
export const groupRadio = (scope: Locator, group: string, name: string) =>
  scope
    .getByRole("group", { name: group })
    .getByRole("radio", { name, exact: true });

export class LaunchOptions {
  constructor(private readonly dialogNow: () => Locator) {}

  get options() {
    return this.dialogNow().getByRole("group", { name: "Options" });
  }

  get command() {
    return this.dialogNow().locator("code");
  }

  option(name: string) {
    return this.options.getByRole("checkbox", { name, exact: true });
  }

  optionGroup(name: string) {
    return this.options.getByRole("group", { name });
  }

  groupChoice(group: string, name: string) {
    return groupRadio(this.options, group, name);
  }

  // Opens the options disclosure, which starts closed; an open one stays open.
  async show() {
    const dialog = this.dialogNow();
    const summary = dialog.page().locator("summary", { hasText: "options" });
    const disclosure = dialog.locator("details", { has: summary });
    if ((await disclosure.getAttribute("open")) === null) {
      await disclosure.locator("summary").click();
    }
    return this;
  }

  async chooseOption(name: string) {
    await this.show();
    await this.option(name).check();
    return this;
  }

  async showsRemovedOption(name: string, explanation: string) {
    await expect(this.dialogNow()).toContainText(explanation);
    await expect(this.option(name)).toHaveCount(0);
    return this;
  }

  // The dialog shows the case's explanation in place of any option.
  async showsNoOptions(explanation: string) {
    await expect(this.dialogNow().getByText(explanation)).toBeVisible();
    await expect(this.options).toHaveCount(0);
    return this;
  }
}
