// One dashboard server's saved story review state changes
// (`./storyReviewStates.ts`), shared by its project configuration boundary,
// which saves them, and its authenticated read boundary, whose revision
// streams that ask for review states write them
// (`./revisionStreamObservation.ts`). `localBoundaries()` creates one per
// server. Every answer carries this server instance's identity and the
// sequence of the last change it saved, so a page keeps the newest answer
// from the current instance and accepts any answer from a new one. Changes
// written by another process reach a page on its next read.

import { randomUUID } from "node:crypto";
import type {
  SavedStoryReviewStates,
  StoryReviewStatesAnswer,
} from "../src/storyReviewState.ts";

type Listener = (project: string, answer: StoryReviewStatesAnswer) => void;

export class ReviewStateChanges {
  private readonly serverInstance = randomUUID();
  private sequence = 0;
  private readonly listeners = new Set<Listener>();

  // Stamps states read after this call with the last change saved before
  // it, so a change saved during the read answers as newer.
  stamp(): (states: SavedStoryReviewStates) => StoryReviewStatesAnswer {
    const { serverInstance, sequence } = this;
    return (states) => ({ ...states, serverInstance, sequence });
  }

  // A saved change: the project's answer, announced to every listener.
  saved(
    project: string,
    states: SavedStoryReviewStates,
  ): StoryReviewStatesAnswer {
    this.sequence += 1;
    const answer = this.stamp()(states);
    for (const listener of [...this.listeners]) listener(project, answer);
    return answer;
  }

  // Hears each later saved change until the returned function is called.
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
