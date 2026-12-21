import { useEffect, useRef, useState } from "react";
import {
  grokBuildUpdateFailure,
  type GrokBuildConfigurationSource,
} from "./grokBuildConfigurationSource.ts";
import "./frame-controls.css";
import { LocalSettingProblem } from "./LocalSettingProblem.tsx";
import { useLocalSetting } from "./useLocalSetting.ts";

export function GrokBuildSettings({
  source,
}: {
  readonly source: GrokBuildConfigurationSource;
}) {
  const {
    value: status,
    problem,
    reportProblem,
    busy,
    retryRead,
    change,
  } = useLocalSetting(
    source.read,
    "Grok Build configuration could not be read.",
    grokBuildUpdateFailure,
  );
  const [apiKey, setAPIKey] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const focusAfterSave = useRef(false);
  useEffect(() => {
    if (!busy && focusAfterSave.current) {
      focusAfterSave.current = false;
      input.current?.focus();
    }
  }, [busy]);
  async function update(remove: boolean) {
    if (busy) return;
    if (!remove && !apiKey.trim()) {
      reportProblem(
        "Enter an API key before saving. The previous key was kept.",
      );
      input.current?.focus();
      return;
    }
    await change(async () => {
      const answer = await (remove ? source.remove() : source.save(apiKey));
      setAPIKey("");
      focusAfterSave.current = true;
      return answer;
    });
  }
  return (
    <section
      className="settings-section"
      aria-labelledby="settings-grok-build-heading"
    >
      <div className="settings-section-heading">
        <h2 id="settings-grok-build-heading">Grok Build</h2>
      </div>
      <p role="status" className="grok-build-status">
        Grok Build key:{" "}
        {status === undefined
          ? "Status unavailable"
          : status.configured
            ? "Configured"
            : "Not configured"}
      </p>
      <p className="settings-note">
        A saved key configures Grok Build cloud agents on this machine. Saving
        does not verify it or start a cloud agent.
      </p>
      <form
        className="grok-build-settings-form"
        onSubmit={(event) => {
          event.preventDefault();
          void update(false);
        }}
      >
        <label htmlFor="grok-build-api-key">Grok Build API key</label>
        <input
          ref={input}
          id="grok-build-api-key"
          className="frame-input"
          type="password"
          autoComplete="off"
          value={apiKey}
          disabled={busy}
          onChange={(event) => {
            setAPIKey(event.target.value);
          }}
        />
        <div className="grok-build-settings-actions">
          <button
            type="submit"
            className="frame-button frame-button-primary"
            disabled={busy}
          >
            Save Grok Build key
          </button>
          {(status?.configured || problem) && (
            <button
              type="button"
              className="frame-button"
              disabled={busy}
              onClick={() => {
                void update(true);
              }}
            >
              Remove Grok Build key
            </button>
          )}
        </div>
      </form>
      {busy && (
        <p role="status" className="settings-note">
          Updating Grok Build configuration…
        </p>
      )}
      <LocalSettingProblem setting={{ problem, busy, retryRead }} />
    </section>
  );
}
