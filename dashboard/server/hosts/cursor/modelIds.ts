// Each id `cursor-agent models` prints is one model. Reasoning effort is a
// separate CLI flag, so an id is never split or rejoined to express it.
import type { LaunchHostOptions } from "../../../src/launchHostOptions.ts";

export type ListedCursorModel = {
  readonly model: string;
  readonly name: string;
};

export function projectCursorModels(
  listed: readonly ListedCursorModel[],
): LaunchHostOptions["models"] {
  const seen = new Set<string>();
  const models: LaunchHostOptions["models"] = [];
  for (const item of listed) {
    if (seen.has(item.model)) continue;
    seen.add(item.model);
    models.push({
      model: item.model,
      name: item.name,
      description: "",
      efforts: [],
    });
  }
  return models;
}
