import path from "node:path";
import { projectConfigurationDocumentName } from "./configuredProjectDocument.ts";
import {
  isLaunchHistoryMonth,
  launchHistoryDirectoryName,
  launchRecordsDocumentName,
} from "./launchRecordPaths.ts";
import {
  pageDirectory,
  referencedUsagePages,
  usageHistoryDocument,
  usagePageName,
} from "./usageHistoryStorage.ts";

export const backupProjectDocuments = [
  projectConfigurationDocumentName("development"),
  projectConfigurationDocumentName("production"),
];

export function isDashboardBackupFile(file: string): boolean {
  if (
    backupProjectDocuments.includes(file) ||
    file === launchRecordsDocumentName ||
    file === usageHistoryDocument
  )
    return true;
  const name = path.basename(file);
  return (
    (isLaunchHistoryMonth(name) &&
      file === `${launchHistoryDirectoryName}/${name}`) ||
    (usagePageName.safeParse(name).success &&
      file === `${pageDirectory(usageHistoryDocument)}/${name}`)
  );
}

export function verifyUsageBackupInventory(
  files: ReadonlyMap<string, Buffer>,
): void {
  const usage = files.get(usageHistoryDocument);
  const expected =
    usage === undefined ? new Set<string>() : referencedUsagePages(usage);
  const prefix = `${pageDirectory(usageHistoryDocument)}/`;
  for (const file of files.keys()) {
    if (file.startsWith(prefix) && !expected.delete(file.slice(prefix.length)))
      throw new Error(`Unexpected dashboard backup usage page: ${file}`);
  }
  const missing = expected.values().next().value;
  if (missing !== undefined)
    throw new Error(
      `Dashboard backup is missing a required usage page: ${prefix}${missing}`,
    );
}
