// A landed execution's completed report naming the next story through this
// run's reporting script in place of the installed one the reporting command
// names, so a journey drives the automatic start before a release installs it.
import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { quote, reportingChild } from "./completionRecovery.ts";

const thisRunsScript = fileURLToPath(
  new URL(
    "../../../Distribution/src/skills/dough-execute-plan/scripts/dashboard-completion.mjs",
    import.meta.url,
  ),
);

export async function reportedNamingNext(
  command: string,
  machine: string,
  identity: string,
) {
  const script = /^'node' '([^']+)'/.exec(command)?.[1];
  if (script === undefined) throw new Error("No reporting script");
  copyFileSync(thisRunsScript, script);
  return reportingChild(
    `${command} --outcome completed --next-story ${quote(identity)}`,
    machine,
  );
}
