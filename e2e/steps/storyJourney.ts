// A scenario's story destination: the page object it opened and how to give
// Git back the published work it took away.
import type { storyHistoryPage } from "../navigation/story-url-history-page.ts";

type StoryView = Awaited<
  ReturnType<ReturnType<typeof storyHistoryPage>["open"]>
>;

export class StoryJourney {
  #view: StoryView | undefined;
  #target: { disconnectGit(): () => void } | undefined;
  #restore: (() => void) | undefined;

  published(target: { disconnectGit(): () => void }) {
    this.#target = target;
  }

  opened(view: StoryView) {
    this.#view = view;
  }

  get view(): StoryView {
    if (this.#view === undefined) {
      throw new Error("This scenario opened no story URL.");
    }
    return this.#view;
  }

  disconnect() {
    if (this.#target === undefined) {
      throw new Error("This scenario published no story destination.");
    }
    this.#restore = this.#target.disconnectGit();
  }

  reconnect() {
    if (this.#restore === undefined) {
      throw new Error("This scenario disconnected no published work.");
    }
    this.#restore();
  }
}
