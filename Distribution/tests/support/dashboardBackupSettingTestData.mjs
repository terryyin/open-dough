// @ts-check

/** @typedef {import("../../../dashboard/src/dashboardBackupSetting.ts").DashboardBackupSetting} DashboardBackupSetting */

class DashboardBackupSettingBuilder {
  /** @param {DashboardBackupSetting} facts */
  with(facts) {
    return {
      /** @returns {DashboardBackupSetting} */
      please: () => ({ ...facts }),
    };
  }
}

/** @typedef {{ aDashboardBackupSetting: DashboardBackupSettingBuilder }} DashboardBackupSettingMakeMe */

/** @returns {PropertyDescriptorMap} */
export function dashboardBackupSettingMakeMeProperties() {
  return {
    aDashboardBackupSetting: {
      enumerable: true,
      get: () => new DashboardBackupSettingBuilder(),
    },
  };
}
