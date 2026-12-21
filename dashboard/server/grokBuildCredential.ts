// One machine credential, shared by dev and preview. Read afresh for every use;
// no environment import, cache, or provider request is part of configuration.
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
} from "node:fs";
import path from "node:path";
import { replaceFile } from "./fileReplacement.ts";
import { machineDashboardPath } from "./machineHome.ts";

// The local JSON admission allows 32 KiB; our canonical file adds one newline.
// Both writes and reads bound the serialized UTF-8 bytes, not key characters.
const credentialLimitBytes = 32 * 1024 + 1;

export class GrokBuildCredentialProblem extends Error {}
export function grokBuildCredentialFile(): string {
  return machineDashboardPath("credentials", "grok.json");
}

function credentialDirectoryIsSafe(): void {
  try {
    const directory = lstatSync(path.dirname(grokBuildCredentialFile()));
    if (!directory.isDirectory() || directory.isSymbolicLink())
      throw new Error();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export function readGrokBuildAPIKey(): string | undefined {
  try {
    credentialDirectoryIsSafe();
    const file = grokBuildCredentialFile();
    // Refuse directories and symbolic links rather than reading unrelated files.
    let stat;
    try {
      stat = lstatSync(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw error;
    }
    if (!stat.isFile() || stat.size > credentialLimitBytes) throw new Error();
    const value: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (
      typeof value !== "object" ||
      value === null ||
      !("apiKey" in value) ||
      typeof value.apiKey !== "string" ||
      !value.apiKey.trim()
    )
      throw new Error();
    return value.apiKey;
  } catch {
    throw new GrokBuildCredentialProblem(
      "The saved Grok Build API key could not be read. Check its file permissions, replace it, or remove it in System settings.",
    );
  }
}

export function saveGrokBuildAPIKey(apiKey: string): void {
  const file = grokBuildCredentialFile();
  const directory = path.dirname(file);
  const serialized = `${JSON.stringify({ apiKey })}\n`;
  if (Buffer.byteLength(serialized, "utf8") > credentialLimitBytes)
    throw new GrokBuildCredentialProblem(
      "The API key is too large to save. The previous key was kept.",
    );
  try {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    credentialDirectoryIsSafe();
    chmodSync(directory, 0o700);
    replaceFile(file, serialized, 0o600);
  } catch {
    throw new GrokBuildCredentialProblem(
      "The Grok Build API key could not be saved. Check the credential folder permissions and retry; the previous key was kept.",
    );
  }
}

export function removeGrokBuildAPIKey(): void {
  try {
    credentialDirectoryIsSafe();
    unlinkSync(grokBuildCredentialFile());
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw new GrokBuildCredentialProblem(
      "The Grok Build API key could not be removed. Check the credential folder permissions and retry; the previous key was kept.",
    );
  }
}
