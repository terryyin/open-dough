// Read-only local evidence: node dashboard/server/compareAgentEffort.ts --list
import { renderAgentEffort } from "./agentEffortCommand.ts";

try {
  console.log(await renderAgentEffort(process.argv.slice(2)));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
