import path from "node:path";
import { projectConfigurationDocumentName } from "./configuredProjectDocument.ts";
import {
  automaticStartDocument,
  automaticStartMessagesDocument,
  ciFollowUpDocument,
  feedbackMaintenanceDocument,
  landedCiHistoryDocument,
  storyNotesDocument,
  storyReviewStatesDocument,
  terminalThemeDocument,
} from "./durableDashboardDocuments.ts";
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

export const backupIndependentDocuments: readonly string[] = [
  projectConfigurationDocumentName("development"),
  projectConfigurationDocumentName("production"),
  automaticStartDocument,
  automaticStartMessagesDocument,
  ciFollowUpDocument,
  feedbackMaintenanceDocument,
  landedCiHistoryDocument,
  storyNotesDocument,
  storyReviewStatesDocument,
  terminalThemeDocument,
];

export function isDashboardBackupFile(file: string): boolean {
  if (
    backupIndependentDocuments.includes(file) ||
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
