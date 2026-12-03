import path from "node:path";
import { projectConfigurationDocumentName } from "./configuredProjectDocument.ts";
import {
  isLaunchHistoryMonth,
  launchHistoryDirectoryName,
  launchRecordsDocumentName,
} from "./launchRecordPaths.ts";

export const backupProjectDocuments = [
  projectConfigurationDocumentName("development"),
  projectConfigurationDocumentName("production"),
];

export function isDashboardBackupFile(file: string): boolean {
  if (
    backupProjectDocuments.includes(file) ||
    file === launchRecordsDocumentName
  )
    return true;
  const month = path.basename(file);
  return (
    isLaunchHistoryMonth(month) &&
    file === `${launchHistoryDirectoryName}/${month}`
  );
}
