import { restoreDashboardBackup } from "../dashboard/server/dashboardRestore.ts";

const usage = `Usage: npm run restore:dashboard -- <backup-directory>
Stop all dashboard processes before restoring. If ~/.open-dough/dashboard exists, move it aside before retrying. The restore installs the selected backup at that path.`;

const args = process.argv.slice(2);
const archive = args[0];
if (args.length === 1 && (archive === "--help" || archive === "-h")) {
  console.log(usage);
} else if (args.length !== 1 || !archive.trim()) {
  console.error(usage);
  process.exitCode = 1;
} else {
  try {
    const restored = await restoreDashboardBackup(archive);
    console.log(`Dashboard data restored to ${restored}.`);
    console.log(
      "When you restart the dashboard, re-enter your OpenAI API key and choose a backup destination in System settings.",
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
