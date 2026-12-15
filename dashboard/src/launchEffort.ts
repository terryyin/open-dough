// Known models constrain effort; an unknown inherited model is checked in the
// actual workspace at launch, without borrowing the catalog's recommendation.
import type { LaunchHostOptions } from "./launchHostOptions.ts";
import { hostDescription, type HostIdentity } from "./hostDescription.ts";

export function launchEfforts(
  options: LaunchHostOptions | undefined,
  model: string,
) {
  const applicable = model || options?.configuredModel;
  const offering = options?.models.find((item) => item.model === applicable);
  const efforts =
    offering?.efforts ??
    Array.from(
      new Map(
        options?.models
          .flatMap((item) => item.efforts)
          .map((item) => [item.effort, item]),
      ).values(),
    );
  return { efforts, known: offering !== undefined };
}
export function effortBlocked(
  options: LaunchHostOptions | undefined,
  model: string,
  effort: string,
  host: HostIdentity,
) {
  const fixed = hostDescription(host).efforts;
  if (fixed !== undefined) return effort !== "" && !fixed.includes(effort);
  const choices = launchEfforts(options, model);
  if (effort === "") return false;
  return (
    options === undefined ||
    !choices.efforts.some((item) => item.effort === effort)
  );
}
