// The comparison Review changes (./reviewChangesPage.ts) shows, as the reader
// chooses it from Review scope or from the remaining session run controls.
// Scenarios name the comparison they choose. Choosing waits for no read.

import { expect, type Locator } from "@playwright/test";
import { tapWhereShown } from "./pageLayout.ts";
import {
  openReviewScope,
  pressReviewScopeOption,
  reviewScope,
  reviewScopeList,
  reviewScopeOptions,
} from "./support/reviewControls.ts";

export type Using = "mouse" | "keyboard" | "touch";

const sessionOptionSelector = '[id*="-session:"]';

export class ReviewComparison {
  readonly #review: Locator;
  readonly #reach: () => Promise<unknown>;

  constructor(review: Locator, reach: () => Promise<unknown>) {
    this.#review = review;
    this.#reach = reach;
  }

  #choice(name: string) {
    return reviewScopeList(this.#review).getByRole("option", {
      name,
      exact: true,
    });
  }

  async choose(name: string, using: Using = "mouse") {
    await openReviewScope(this.#review, using);
    const choice = this.#choice(name);
    if (using === "keyboard")
      await pressReviewScopeOption(this.#review, choice, "Space");
    else if (using === "touch") {
      await choice.scrollIntoViewIfNeeded();
      await tapWhereShown(choice);
    } else await choice.click();
    return this;
  }

  async press(name: string, key: string) {
    await openReviewScope(this.#review, "keyboard");
    await pressReviewScopeOption(this.#review, this.#choice(name), key);
    return this;
  }

  async expectChosen(name: string) {
    await expect(reviewScope(this.#review)).toHaveText(name);
    return this;
  }

  async expectOffered(name: string, offered = true) {
    const list = await openReviewScope(this.#review);
    await (offered
      ? expect(this.#choice(name)).toBeVisible()
      : expect(this.#choice(name)).toHaveCount(0));
    await list.press("Escape");
    return this;
  }

  async expectOnly(name: string) {
    await this.expectChosen(name);
    await this.expectListed([name]);
    return this;
  }

  async expectListed(labels: readonly string[]) {
    const list = await openReviewScope(this.#review);
    await expect(reviewScopeOptions(this.#review)).toHaveText([...labels]);
    await list.press("Escape");
    return this;
  }

  async expectNoSwitch() {
    await expect(reviewScope(this.#review)).toHaveCount(0);
    return this;
  }

  // Chooses one of an execution checkout session's runs.
  async chooseExecutionCheckoutRun(label: string) {
    await this.#reach();
    await this.#review
      .getByRole("radiogroup", { name: "Execution checkout runs" })
      .getByRole("radio", { name: label, exact: true })
      .check();
    return this;
  }

  async choosePublishedRange(label: string) {
    await this.#reach();
    await this.#review
      .getByRole("radiogroup", { name: "Published ranges" })
      .getByRole("radio", { name: label, exact: true })
      .check();
    return this;
  }

  // The review scopes Review scope offers, in order, by name: Whole story,
  // then each session by its workflow name, which its time follows. The
  // dropdown opens to read them and is dismissed after.
  async expectSessions(names: readonly string[]) {
    await openReviewScope(this.#review);
    await expect(this.#sessionOptions()).toHaveText(
      names.map((name) => new RegExp(`^\\s*${name}( — |$)`)),
    );
    await reviewScopeList(this.#review).press("Escape");
    return this;
  }

  // Chooses the scope offered at `position` by Review scope, Whole story
  // first.
  async chooseSession(position: number) {
    await openReviewScope(this.#review);
    await this.#sessionOptions().nth(position).click();
    await expect(reviewScopeList(this.#review)).toHaveCount(0);
    return this;
  }

  // Review scope marks the sessions at `positions` as selected and names their
  // selection when closed. With no positions, at least one session is selected.
  async expectSessionChosen(...positions: readonly number[]) {
    const list = await openReviewScope(this.#review);
    const selected = this.#sessionOptions().and(
      list.getByRole("option", { selected: true }),
    );
    if (positions.length === 0) {
      await expect(
        selected.and(list.locator(sessionOptionSelector)).first(),
      ).toBeVisible();
    } else {
      await expect(selected).toHaveCount(positions.length);
      for (const position of positions) {
        await expect(this.#sessionOptions().nth(position)).toHaveAttribute(
          "aria-selected",
          "true",
        );
      }
      const name =
        positions.length > 1 ? "Multiple selected" : await selected.innerText();
      await expect(reviewScope(this.#review)).toHaveText(name);
    }
    await list.press("Escape");
    return this;
  }

  // The comparison summary counts its changed files as `files`, such as
  // "1 changed file".
  async expectSummaryCounts(files: string) {
    await expect(
      this.#review.getByRole("group", { name: "Comparison summary" }),
    ).toContainText(` — ${files}`);
    return this;
  }

  #sessionOptions() {
    return reviewScopeOptions(this.#review).and(
      this.#review.locator(`[id$="-whole-story"], ${sessionOptionSelector}`),
    );
  }

  #mergedCheck() {
    return this.#review.getByRole("checkbox", {
      name: "Include merged changes",
      exact: true,
    });
  }

  async includeMerged(include: boolean) {
    await this.#reach();
    await this.#mergedCheck().setChecked(include);
    return this;
  }

  async expectMergedIncluded(included: boolean | "not offered") {
    await this.#reach();
    await (included === "not offered"
      ? expect(this.#mergedCheck()).toHaveCount(0)
      : expect(this.#mergedCheck()).toBeChecked({ checked: included }));
    return this;
  }
}
