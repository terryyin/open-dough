import { createElement } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ReadingLimitNotice } from "../../src/ReadingLimitNotice.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";

test.each([
  { withheld: false, nextRead: "" },
  {
    withheld: true,
    nextRead:
      " This page retries the marked details then, or when it is next visible.",
  },
])(
  "the GitHub wait notice names retry timing with withheld detail $withheld",
  async ({ withheld, nextRead }) => {
    const until = new Date("2026-11-21T10:05:00.000Z");
    await mountComponent(
      createElement(ReadingLimitNotice, { until, withheld }),
    );

    const message = `GitHub requests are paused until ${until.toLocaleString()}.${nextRead}`;
    await expect
      .element(page.getByText(message, { exact: true }))
      .toBeVisible();
    await expect
      .element(page.getByRole("time"))
      .toHaveAttribute("datetime", until.toISOString());
  },
);
