// Delays independent Board fact requests while letting each ordinary answer
// come from its real published revision.
import type { Page } from "@playwright/test";
import { holdAuthenticatedReadsWhere } from "../holdAuthenticatedReads.ts";

export type FactGroup = "preparation" | "profiles" | "done";
export const factGroups: readonly FactGroup[] = [
  "preparation",
  "profiles",
  "done",
];
type Outcome = "success" | "failure";

const releases = new WeakMap<Page, (() => void)[]>();

export function releaseHeldFactGroupAnswers(page: Page) {
  for (const release of releases.get(page)?.splice(0) ?? []) release();
}

export async function holdFactGroupAnswers(
  page: Page,
  {
    source,
    revision,
    canonicalPath,
  }: {
    readonly source: string;
    readonly revision: string;
    readonly canonicalPath: string;
  },
  heldGroups: readonly FactGroup[] = factGroups,
) {
  function groupOf(query: URLSearchParams): FactGroup | undefined {
    if (query.get("source") !== source || query.get("revision") !== revision)
      return undefined;
    if (query.get("path") === canonicalPath && !query.has("committed"))
      return "preparation";
    if (query.get("agents") === "profiles") return "profiles";
    if (query.get("done") === "bodies") return "done";
    return undefined;
  }
  const callbacks = releases.get(page) ?? [];
  releases.set(page, callbacks);
  const holds = new Map<
    FactGroup,
    Awaited<ReturnType<typeof holdAuthenticatedReadsWhere>>
  >();
  for (const group of heldGroups) {
    holds.set(
      group,
      await holdAuthenticatedReadsWhere(
        page,
        (query) => groupOf(query) === group,
        callbacks,
      ),
    );
  }
  const release = (group: FactGroup, outcome: Outcome = "success") => {
    const held = holds.get(group);
    if (outcome === "failure") {
      held?.failWith(
        {
          error: `Local Git could not read published ${group} from the Review repository.`,
        },
        { persistent: true },
      );
    } else {
      held?.release();
    }
  };
  return {
    reached: () =>
      heldGroups.filter((group) => (holds.get(group)?.held() ?? 0) > 0),
    release,
    releaseAll: (outcome: Outcome = "success") => {
      for (const group of heldGroups) release(group, outcome);
    },
  };
}
