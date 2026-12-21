// @ts-check
// Where a kept story launch ran when that was its host's cloud
// (`./launchTestData.mjs`): the cloud start its request asked for and the
// hosted launch its record keeps.

import { LaunchReportingBuilder } from "./launchReportingTestData.mjs";

/** @typedef {import("../../../dashboard/src/launchRecord.ts").LaunchRecord} LaunchRecord */

export class HostedLaunchBuilder extends LaunchReportingBuilder {
  /** @type {{ launch: string, revision: string } | undefined} */
  #hosted;

  /**
   * The story launch ran in its host's cloud: the accepted attempt's id its
   * published Take names, and the trunk revision it was started from.
   * @param {{ launch: string, revision: string }} hosted
   */
  asHostedLaunch(hosted) {
    this.#hosted = hosted;
    return this;
  }

  /**
   * The record fields of the kept `request`, in its host's cloud when hosted.
   * @param {{ request: LaunchRecord["request"] }} kept
   * @returns {Pick<LaunchRecord, "request" | "hostedLaunch">}
   */
  hostedFacts({ request }) {
    const hosted = this.#hosted;
    if (!hosted) return { request };
    if (request.workflow === "ad-hoc")
      throw new Error("only a story launch runs in its host's cloud");
    return {
      request: {
        ...request,
        location: "cloud",
        cloudRevision: hosted.revision,
      },
      hostedLaunch: { id: hosted.launch },
    };
  }
}
