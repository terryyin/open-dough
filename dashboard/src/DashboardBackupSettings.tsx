import { useEffect, useState } from "react";
import type { DashboardBackupSource } from "./dashboardBackupSource.ts";
import { LocalSettingProblem } from "./LocalSettingProblem.tsx";
import { useLocalSetting } from "./useLocalSetting.ts";
import "./dashboard-backup-settings.css";

const backupStatusRefreshMs = 5_000;

export function DashboardBackupSettings({
  source,
}: {
  readonly source: DashboardBackupSource;
}) {
  const setting = useLocalSetting(
    source.read,
    "Backup settings could not be read.",
    "Backup settings could not be updated.",
  );
  const [draft, setDraft] = useState<string>();
  const [backingUp, setBackingUp] = useState(false);
  const { value: status, busy, change, retryRead } = setting;
  const destination = draft ?? status?.destination ?? "";

  useEffect(() => {
    if (!status?.destination || busy) return;
    const refresh = window.setInterval(retryRead, backupStatusRefreshMs);
    return () => {
      window.clearInterval(refresh);
    };
  }, [status?.destination, busy, retryRead]);

  async function save() {
    await change(async () => {
      const answer = await source.save(destination.trim());
      setDraft(undefined);
      return answer;
    });
  }

  async function backUp() {
    setBackingUp(true);
    try {
      await change(source.backUpNow);
    } finally {
      setBackingUp(false);
    }
  }

  return (
    <section
      className="settings-section dashboard-backup-settings"
      aria-labelledby="settings-dashboard-backup-heading"
    >
      <div className="settings-section-heading">
        <h2 id="settings-dashboard-backup-heading">Dashboard backup</h2>
      </div>
      <p className="settings-note" id="backup-destination-note">
        Choose an existing private folder outside the dashboard data directory.
      </p>
      <form
        className="backup-destination-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (destination.trim()) void save();
        }}
      >
        <label htmlFor="backup-destination">Backup destination</label>
        <input
          id="backup-destination"
          className="frame-input"
          aria-describedby="backup-destination-note"
          value={destination}
          disabled={busy}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
        />
        <div className="backup-settings-actions">
          <button
            type="submit"
            className="frame-button"
            disabled={busy || !destination.trim()}
          >
            Save destination
          </button>
          <button
            type="button"
            className="frame-button frame-button-primary"
            disabled={
              busy ||
              !status?.destination ||
              destination.trim() !== status.destination
            }
            onClick={() => {
              void backUp();
            }}
          >
            Back up now
          </button>
        </div>
      </form>
      {backingUp && <p role="status">Backing up dashboard data…</p>}
      {status?.latest && (
        <div role="region" aria-label="Latest verified backup">
          <h3>Latest verified backup</h3>
          <p>
            <time dateTime={status.latest.capturedAt}>
              {new Date(status.latest.capturedAt).toLocaleString()}
            </time>
          </p>
          <p>
            <code>{status.latest.path}</code>
          </p>
          <p>Contents</p>
          <ul>
            {status.latest.contents.map((file) => (
              <li key={file}>{file}</li>
            ))}
          </ul>
        </div>
      )}
      {status?.problem && (
        <p role="alert" className="settings-problem">
          {status.problem}
        </p>
      )}
      <LocalSettingProblem setting={setting} />
    </section>
  );
}
