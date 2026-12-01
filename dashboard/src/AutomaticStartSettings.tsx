// System settings → Automatic start: whether this dashboard starts the next
// story a completed session names (`./automaticStartSetting.ts`), on by
// default.
import {
  automaticStartEndpoint,
  automaticStartSaveEndpoint,
  automaticStartSettingSchema,
  type AutomaticStartSetting,
} from "./automaticStartSetting.ts";
import { localSettingRequest } from "./localSettingRequest.ts";
import { LocalSettingProblem } from "./LocalSettingProblem.tsx";
import { useLocalSetting } from "./useLocalSetting.ts";
import "./frame-controls.css";

const updateFailure =
  "The automatic start setting could not be updated. Retry the operation.";

async function settingRequest(
  endpoint: string,
  body?: AutomaticStartSetting,
): Promise<AutomaticStartSetting> {
  const setting = automaticStartSettingSchema.safeParse(
    await localSettingRequest(endpoint, body, updateFailure),
  );
  if (!setting.success)
    throw new Error(
      "The automatic start setting could not be read. Retry the operation.",
    );
  return setting.data;
}

function readSetting(): Promise<AutomaticStartSetting> {
  return settingRequest(automaticStartEndpoint);
}

export function AutomaticStartSettings() {
  const {
    value: setting,
    problem,
    busy,
    retryRead,
    change,
  } = useLocalSetting(
    readSetting,
    "The automatic start setting could not be read.",
    updateFailure,
  );
  const enabled = setting?.enabled === true;
  return (
    <section
      className="settings-section"
      aria-labelledby="settings-automatic-start-heading"
    >
      <div className="settings-section-heading">
        <h2 id="settings-automatic-start-heading">Automatic start</h2>
      </div>
      <p role="status" className="openai-status">
        Automatic start:{" "}
        {setting === undefined ? "Status unavailable" : enabled ? "On" : "Off"}
      </p>
      <p className="settings-note">
        When on, this dashboard starts the next story a completed session names
        once it is queued and the trunk build allows it. When off, sessions'
        named next stories wait for a manual start.
      </p>
      <div className="openai-settings-actions">
        <button
          type="button"
          className="frame-button"
          disabled={busy || setting === undefined}
          onClick={() => {
            void change(() =>
              settingRequest(automaticStartSaveEndpoint, { enabled: !enabled }),
            );
          }}
        >
          {enabled ? "Turn off automatic start" : "Turn on automatic start"}
        </button>
      </div>
      {busy && (
        <p role="status" className="settings-note">
          Updating automatic start…
        </p>
      )}
      <LocalSettingProblem setting={{ problem, busy, retryRead }} />
    </section>
  );
}
