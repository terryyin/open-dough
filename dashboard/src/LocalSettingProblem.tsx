// The problem a System settings section shows for its machine-local setting
// (`./useLocalSetting.ts`), with a retry of the setting's read; nothing while
// there is none.
import type { LocalSetting } from "./useLocalSetting.ts";
import "./frame-controls.css";

export function LocalSettingProblem({
  setting: { problem, busy, retryRead },
}: {
  readonly setting: Pick<
    LocalSetting<unknown>,
    "problem" | "busy" | "retryRead"
  >;
}) {
  if (!problem) return null;
  return (
    <div role="alert" className="settings-problem">
      {problem}{" "}
      <button
        type="button"
        className="frame-button"
        disabled={busy}
        onClick={retryRead}
      >
        Retry status
      </button>
    </div>
  );
}
