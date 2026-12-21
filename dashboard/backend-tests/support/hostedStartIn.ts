// The hosted start an instruction carries, as a shell hands it to the
// installed start command and that command reads it.
import { execFileSync } from "node:child_process";
import { parseHostedStart } from "../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-start-input.mjs";

export const hostedStartIn = (instruction: string) =>
  parseHostedStart(
    execFileSync(
      "sh",
      [
        "-c",
        `printf %s ${/--hosted-start ('[^']*')/.exec(instruction)?.[1] ?? ""}`,
      ],
      { encoding: "utf8" },
    ),
  );
