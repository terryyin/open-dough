// @ts-check
// Native settings documents consumed by the installation hook merger. Host
// identity comes from its inventory; handler shapes follow mergeDocument's
// flat Cursor entries and command-wrapper Codex/Claude entries.
import { HOSTS } from "../../src/install/open-dough-register-hooks-fragments.mjs";

/** @typedef {{ command: string, timeout?: number, matcher?: string, asyncRewake?: boolean }} HostHandler */
/** @typedef {{command?: string, hooks?: HookEntry[]} & Record<string, unknown>} HookEntry */
/** @typedef {{ hooks: Record<string, HookEntry[]>, version?: number } & Record<string, unknown>} HostSettings */
/** @typedef {{ hooks: Record<string, HookEntry[]>, version?: number }} HookFragment */

export class HostHookSettingsBuilder {
  /** @type {string | undefined} */
  #host;
  /** @type {HostSettings} */
  #settings = { hooks: {} };

  /** @param {string} host */
  forHost(host) {
    if (!HOSTS.some(({ id }) => id === host)) {
      throw new Error(`Unknown hook-settings host: ${host}`);
    }
    this.#host = host;
    return this;
  }

  /** @param {Record<string, unknown>} settings unrelated native settings */
  with(settings) {
    Object.assign(this.#settings, structuredClone(settings));
    return this;
  }

  /**
   * @param {string} event
   * @param {HostHandler} handler
   */
  handling(event, handler) {
    if (!this.#host) throw new Error("choose .forHost(host) first");
    const { matcher, ...command } = handler;
    const entry =
      this.#host === "cursor"
        ? structuredClone(handler)
        : {
            ...(matcher === undefined ? {} : { matcher }),
            hooks: [{ type: "command", ...command }],
          };
    (this.#settings.hooks[event] ??= []).push(entry);
    return this;
  }

  // Familiar client settings, with handlers in the same events as managed hooks
  // and a matcher sibling that must not be merged into the managed wrapper.
  withClientHandlers() {
    switch (this.#host) {
      case "codex":
        return this.with({ sentinel: "keep Codex settings" }).handling(
          "PostToolUse",
          { matcher: "Bash", command: "echo unrelated-codex-event" },
        );
      case "cursor":
        return this.with({
          version: 1,
          sentinel: "keep Cursor settings",
          permissionMode: "default",
        })
          .handling("sessionStart", {
            command: "echo unrelated-cursor-event",
            timeout: 1,
          })
          .handling("stop", {
            command: "echo unrelated-cursor-sibling",
            timeout: 2,
          });
      case "claude":
        return this.with({
          sentinel: "keep Claude settings",
          permissions: { allow: ["Bash(ls)"] },
        })
          .handling("PostToolUse", {
            matcher: "Bash",
            command: "echo unrelated-claude-matcher",
            timeout: 3,
          })
          .handling("Stop", {
            command: "echo unrelated-claude-stop",
            timeout: 4,
          });
      default:
        throw new Error("choose .forHost(host) first");
    }
  }

  /**
   * Arrange an already registered document from authoritative native fragments.
   * This only appends the supplied entries; it never invokes the merge under test.
   * @param {(HookFragment | null)[]} fragments
   */
  registeredWith(...fragments) {
    if (!this.#host) throw new Error("choose .forHost(host) first");
    for (const fragment of fragments) {
      if (fragment === null) continue;
      for (const [event, entries] of Object.entries(fragment.hooks)) {
        (this.#settings.hooks[event] ??= []).push(...structuredClone(entries));
      }
    }
    return this;
  }

  /** @returns {HostSettings} */
  please() {
    if (!this.#host) throw new Error("choose .forHost(host) first");
    return structuredClone(this.#settings);
  }
}

/** @typedef {{hostHookSettings: HostHookSettingsBuilder, theHostHookSettings: (host: string, settings: HostSettings) => HostHookSettingsBuilder}} HostHookSettingsMakeMe */

/** @returns {PropertyDescriptorMap} */
export function hostHookSettingsMakeMeProperties() {
  return {
    hostHookSettings: {
      enumerable: true,
      get() {
        return new HostHookSettingsBuilder();
      },
    },
    theHostHookSettings: {
      enumerable: true,
      value: (
        /** @type {string} */ host,
        /** @type {HostSettings} */ settings,
      ) => new HostHookSettingsBuilder().forHost(host).with(settings),
    },
  };
}

// Installation cases check this narrow typed builder graph without loading the
// unrelated dashboard and publication builders in the aggregate.
export const makeMe = Object.defineProperties(
  /** @type {HostHookSettingsMakeMe} */ ({}),
  hostHookSettingsMakeMeProperties(),
);
