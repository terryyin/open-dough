// @ts-check
// One saved held automatic start message
// (`../../../dashboard/src/automaticStartMessage.ts`): why the start of a
// named next story was held, unread unless stated. Its id, the reporting
// attempt that evaluated the hold, follows the story and hold time unless
// stated.
/** @typedef {import("../../../dashboard/src/automaticStartMessage.ts").AutomaticStartMessage} AutomaticStartMessage */

export class AutomaticStartMessageBuilder {
  /** @type {Omit<AutomaticStartMessage, "id"> & { id?: string }} */
  #message = {
    project: "open-dough",
    identity: "SEED-1#a-held-story",
    title: "A held story",
    reason: "The trunk build failed.",
    detail: "",
    heldAt: "2026-11-30T09:15:00.000Z",
    read: false,
  };

  /** @param {string} id the reporting attempt that evaluated the hold */
  identifiedAs(id) {
    this.#message.id = id;
    return this;
  }

  /** @param {{ project: string; identity: string; title: string }} story */
  holding({ project, identity, title }) {
    Object.assign(this.#message, { project, identity, title });
    return this;
  }

  /** @param {string} at */
  heldAt(at) {
    this.#message.heldAt = at;
    return this;
  }

  /**
   * @param {string} reason
   * @param {string} [detail]
   */
  because(reason, detail = "") {
    Object.assign(this.#message, { reason, detail });
    return this;
  }

  alreadyRead() {
    this.#message.read = true;
    return this;
  }

  /** @returns {AutomaticStartMessage} */
  please() {
    const { id, ...message } = this.#message;
    return {
      id: id ?? `${message.identity}@${message.heldAt}`,
      ...message,
    };
  }
}

/**
 * Held automatic start builders exposed on MakeMe (fresh on each access).
 * @typedef {object} AutomaticStartMessageMakeMe
 * @property {AutomaticStartMessageBuilder} anAutomaticStartMessage
 */

/** @returns {PropertyDescriptorMap} */
export function automaticStartMessageMakeMeProperties() {
  return {
    anAutomaticStartMessage: {
      enumerable: true,
      get() {
        return new AutomaticStartMessageBuilder();
      },
    },
  };
}
