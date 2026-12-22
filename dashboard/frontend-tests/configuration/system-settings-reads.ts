import { vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { DashboardSettingsSources } from "../../src/App.tsx";
import type { ProjectSettingsSource } from "../../src/projectSettingsSource.ts";
import { projectReplies } from "./system-settings-projects-page.ts";

export function settingsReplies(projects: Partial<ProjectSettingsSource> = {}) {
  const reply = {
    projects: { ...projectReplies(), ...projects },
    openAI: {
      read: () =>
        Promise.resolve(
          makeMe.anOpenAIConfigurationStatus
            .with({ configured: false })
            .please(),
        ),
      save: vi
        .fn<DashboardSettingsSources["openAI"]["save"]>()
        .mockRejectedValue(new Error("Unexpected OpenAI save")),
      remove: vi
        .fn<DashboardSettingsSources["openAI"]["remove"]>()
        .mockRejectedValue(new Error("Unexpected OpenAI remove")),
    },
    grokBuild: {
      read: () =>
        Promise.resolve(
          makeMe.aGrokBuildConfigurationStatus
            .with({ configured: false })
            .please(),
        ),
      save: vi
        .fn<DashboardSettingsSources["grokBuild"]["save"]>()
        .mockRejectedValue(new Error("Unexpected Grok Build save")),
      remove: vi
        .fn<DashboardSettingsSources["grokBuild"]["remove"]>()
        .mockRejectedValue(new Error("Unexpected Grok Build remove")),
    },
    terminalTheme: {
      read: () =>
        Promise.resolve(
          makeMe.aTerminalThemeSetting.with({ theme: "default" }).please(),
        ),
      save: vi
        .fn<DashboardSettingsSources["terminalTheme"]["save"]>()
        .mockRejectedValue(new Error("Unexpected terminal theme save")),
    },
    backup: {
      read: () =>
        Promise.resolve(
          makeMe.aDashboardBackupSetting.with({ destination: null }).please(),
        ),
      save: vi
        .fn<DashboardSettingsSources["backup"]["save"]>()
        .mockRejectedValue(new Error("Unexpected backup destination save")),
      backUpNow: vi
        .fn<DashboardSettingsSources["backup"]["backUpNow"]>()
        .mockRejectedValue(new Error("Unexpected manual backup")),
    },
  } satisfies DashboardSettingsSources;
  return reply;
}

export function machineLocalSettingWrites(
  sources: ReturnType<typeof settingsReplies>,
) {
  return [
    sources.projects.add,
    sources.projects.remove,
    sources.projects.setHidden,
    sources.openAI.save,
    sources.openAI.remove,
    sources.grokBuild.save,
    sources.grokBuild.remove,
    sources.terminalTheme.save,
  ];
}
