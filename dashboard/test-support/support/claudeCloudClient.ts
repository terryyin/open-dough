// A controlled `claude --cloud`, printing what Claude Code 2.1.353 printed in
// a terminal (captured 2026-12-20, its rules and links shortened). It refuses
// without a terminal, as the real one does, and records what it was started
// with and every byte typed into it.
import { appendedFileRecords } from "./appendedRecords.ts";

export const hostedSession = "session_01WcuQCCCP82EvFCJZHhyfVK";
export const hostedSessionUrl = `https://claude.ai/code/${hostedSession}`;

const entered =
  "\u001b7\u001b[r\u001b8\u001b[?25h\u001b[?25l\u001b[?2004h\u001b[?2031h\u001b[?1004h";
const left =
  "\u001b(B\u000f\u001b[0m\u001b[?1004l\u001b[?2004l\u001b[?7h\u001b[<u\u001b[?25h\u001b7\u001b[r\u001b8";

export const trustQuestion = (folder: string) =>
  `${entered}\r\r\n\u001b[38;2;255;193;7m────────\u001b[39m\r\r\n` +
  "\u001b[2G\u001b[38;2;255;193;7m\u001b[1mTrust\u001b[8Gthis\u001b[13Gfolder?\u001b[22m\u001b[39m\r\r\n\r\r\n" +
  `\u001b[2G\u001b[1m${folder}\u001b[22m\r\r\n\r\r\n` +
  "\u001b[2GFiles\u001b[8Ghere\u001b[13Gcan\u001b[17Grun\u001b[21Gcode\u001b[26Gwithout\u001b[34Gasking.\u001b[42G\u001b]8;id=tq3bj3;https://code.claude.com/docs/en/permissions#workspace-trust\u0007\u001b[38;2;168;168;168mLearn more: https://code.claude.com/docs/en/permissions\u001b[39m\u001b]8;;\u0007\r\r\n\r\r\n" +
  "\u001b[2G\u001b[38;2;177;185;249m❯\u001b[4GNo,\u001b[8Gexit\u001b[39m\r\r\n" +
  "\u001b[4GYes,\u001b[9GI\u001b[11Gtrust\u001b[17Gthis\u001b[22Gfolder\r\r\n\r\r\n" +
  "\u001b[2G\u001b[38;2;168;168;168menter\u001b[8Gto\u001b[11Gconfirm\u001b[19G·\u001b[21Gesc\u001b[25Gto\u001b[28Gcancel\u001b[39m\r\r\n" +
  "\u001b[1C\u001b[4A\u001b]11;?\u0007\u001b[c\u001b[>0q\u001b[?u";

export const createdSessionOutput = (
  url = `${hostedSessionUrl}?from=cli&m=0`,
) =>
  `${entered}\u001b[2K\u001b[1A\u001b[2K\u001b[G\u001b[1A\u001b[K\r\u001b[1B\u001b[K\r\u001b[11A` +
  "Created cloud session: Dough story refinement\r\n" +
  `View: ${url}\r\n` +
  `Resume with: claude --teleport ${hostedSession}\r\n${left}`;

export type ClaudeSubmission = {
  readonly args: readonly string[];
  readonly cwd: string;
  readonly gitVariables: readonly string[];
};

// The executable's source. `submitted` and `typed` are the files it records
// to; `act` runs once it has a terminal, with `show` to print there.
export const claudeCloudClient = (
  submitted: string,
  typed: string,
  act: string,
) => `#!/usr/bin/env node
const fs = require("node:fs");
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error("Error: --cloud requires an interactive terminal.");
  process.exit(1);
}
const show = (text) => fs.writeSync(1, text);
const stay = () => setInterval(() => {}, 1000);
fs.appendFileSync(${JSON.stringify(submitted)}, JSON.stringify({
  args: process.argv.slice(2),
  cwd: process.cwd(),
  gitVariables: Object.keys(process.env).filter((name) => /^GIT_(DIR|WORK_TREE|INDEX_FILE)$/.test(name)),
}) + "\\n");
process.stdin.setRawMode(true);
process.stdin.on("data", (bytes) => fs.appendFileSync(${JSON.stringify(typed)}, bytes));
${act}
`;

export const claudeSubmissions = (submitted: string) =>
  appendedFileRecords<ClaudeSubmission>(submitted);
