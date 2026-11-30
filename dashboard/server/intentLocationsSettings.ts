// Declared Intent settings and source selection share the installed guidance.
import type { DeclaredLocation } from "../../Distribution/src/skills/dough-makeme/scripts/intent-location-settings.mjs";
import { sourceEntriesOf } from "../src/intentLocationSelection.ts";

export { declaredLocations } from "../../Distribution/src/skills/dough-makeme/scripts/intent-location-settings.mjs";
export type {
  DeclaredLocation,
  DeclaredSettings,
} from "../../Distribution/src/skills/dough-makeme/scripts/intent-location-settings.mjs";
export type IntentSettingsProblem = "malformed" | "unreadable";
export type IntentLocationProblem = "unsupported-kind" | "no-matching-files";
export type IntentLocation = DeclaredLocation & {
  readonly files: readonly string[];
  readonly problem?: IntentLocationProblem;
};

// A location's answer carries its declaration as settings gave it: a kind
// with any include patterns, or its source entries with no kind.
export function intentLocationAnswer(
  location: DeclaredLocation,
  files: string[],
): IntentLocation & { readonly files: string[] } {
  if (sourceEntriesOf(location) === undefined)
    return { ...location, files: [], problem: "unsupported-kind" };
  if (files.length === 0)
    return { ...location, files, problem: "no-matching-files" };
  return { ...location, files };
}
