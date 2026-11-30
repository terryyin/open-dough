// The selected story's evidence in a mounted Intent view
// (./intent-story-compare-page.ts): Story Home's CI views, with the ranges
// sessions chosen together offer there, and the selected file's Proof tab.
import type { Locator } from "vitest/browser";

const textOf = (element: Element | null | undefined) =>
  element?.textContent ?? "";

type View = "CI comparison" | "Intent coverage";

export function intentStoryEvidence(
  intent: Locator,
  // The panel a Story Home tab controls.
  view: (name: View) => HTMLElement | null,
  activate: (control: Locator) => Promise<void>,
) {
  const proof = intent.getByRole("region", { name: "Proof", exact: true });
  const fileTabs = intent.getByRole("tablist", {
    name: "Purpose and Proof",
    exact: true,
  });
  type CiView = "CI comparison" | "Intent coverage" | "Proof";
  const ciView = (name: CiView) =>
    name === "Proof"
      ? intent.query()?.querySelector(".intent-proof")
      : view(name);
  return {
    // A CI view's text, Proof that of the selected file's Proof tab.
    viewText: (name: CiView) => textOf(ciView(name)),
    // What a CI view says while another comparison than the default is
    // chosen: the whole-story note, and the build its `code` names.
    noteIn: (name: CiView) =>
      ciView(name)?.querySelector('[role="note"]')?.textContent ?? null,
    noteBuild: (name: CiView) =>
      ciView(name)?.querySelector('[role="note"] code')?.textContent ?? null,
    // Chooses the selected file's Proof tab.
    chooseProof: () =>
      activate(fileTabs.getByRole("tab", { name: "Proof", exact: true })),
    choosePurpose: () =>
      activate(fileTabs.getByRole("tab", { name: "Purpose", exact: true })),
    // The CI comparison identity labels Proof reads for `identity`.
    proofLabels: (identity: string) =>
      [
        ...proof
          .getByRole("list", {
            name: `CI timing comparison of ${identity}`,
            exact: true,
          })
          .element()
          .querySelectorAll("li"),
      ].map(textOf),
    // The CI comparison's landed endpoint, its third measured build.
    landedEndpoint: () =>
      textOf(
        view("CI comparison")?.querySelectorAll(
          ".intent-ci-comparison-identity",
        )[2],
      ),
    // The ranges sessions chosen together offer in the CI comparison, each
    // named by its session and revisions, and measuring the one named `name`.
    ciRanges: () =>
      [
        ...(view("CI comparison")?.querySelectorAll(
          '[aria-label="Chosen ranges"] label',
        ) ?? []),
      ].map((range) => textOf(range).trim()),
    chooseCiRange: (name: string) =>
      activate(
        intent
          .getByRole("radiogroup", { name: "Chosen ranges" })
          .getByRole("radio", { name, exact: true }),
      ),
  };
}
