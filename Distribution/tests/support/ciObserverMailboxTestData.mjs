// @ts-check
// Execution-observer mailbox construction for MakeMe: the files
// `ci-mailbox-match` reads, with no running worker behind them.
import { createMailbox } from "../../src/skills/dough-execute-plan/scripts/ci-mailbox-location.mjs";
import { publishJson } from "../../src/skills/dough-execute-plan/scripts/ci-mailbox-json-file.mjs";
import { claimMailbox } from "../../src/skills/dough-execute-plan/scripts/ci-observer-owner.mjs";

// An execution observer's mailbox whose worker only injected liveness runs.
export class CiObserverMailboxBuilder {
  #request = { mode: "execution", repo: "owner/project", branch: "main" };
  #location = { root: "", storage: "" };
  /** @type {{ pid: number, mode?: string }} */
  #worker = { pid: 0, mode: "stream" };
  #owner = "";
  /** @type {object | undefined} */
  #terminal;

  /** @param {{ root: string, storage: string }} location */
  armedAt(location) {
    this.#location = location;
    return this;
  }

  /** @param {{ repo?: string, branch?: string }} target */
  observing(target) {
    Object.assign(this.#request, target);
    return this;
  }

  /** @param {string} owner */
  claimedBy(owner) {
    this.#owner = owner;
    return this;
  }

  detached() {
    this.#worker = { pid: 0 };
    return this;
  }

  /** @param {object} terminal the observer's `result.json` */
  endedWith(terminal) {
    this.#terminal = terminal;
    return this;
  }

  please() {
    const directory = createMailbox(this.#request, this.#location);
    publishJson(directory, "worker.json", this.#worker);
    if (this.#owner) claimMailbox(directory, this.#owner);
    if (this.#terminal) publishJson(directory, "result.json", this.#terminal);
    return directory;
  }
}
