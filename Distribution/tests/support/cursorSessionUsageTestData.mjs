// @ts-check
// GraphBuild session usage.json turns, including workers and CLI-shaped rows.

const endedAt = "2026-11-14T10:00:00.000Z";

export class CursorSessionUsageBuilder {
  #sessionId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
  #effort = "high";
  #model = "grok-4.7";
  /** @type {Record<string, unknown>[]} */
  #turns = [];

  /** @param {string} sessionId */
  forSession(sessionId) {
    this.#sessionId = sessionId;
    return this;
  }

  /** @param {string} effort */
  withEffort(effort) {
    this.#effort = effort;
    return this;
  }

  /**
   * @param {{
   *   turnId: string,
   *   inputTokens: number,
   *   cachedReadTokens: number,
   *   cacheCreationTokens?: number,
   *   outputTokens: number,
   *   reasoningTokens?: number,
   *   model?: string,
   *   endedAt?: string,
   * }} turn
   */
  withTurn(turn) {
    this.#turns.push({
      turnNumber: this.#turns.length + 1,
      endedAt: turn.endedAt ?? endedAt,
      turnId: turn.turnId,
      inputTokens: turn.inputTokens,
      outputTokens: turn.outputTokens,
      cachedReadTokens: turn.cachedReadTokens,
      cacheCreationTokens: turn.cacheCreationTokens ?? 0,
      reasoningTokens: turn.reasoningTokens ?? 0,
      primaryModelId: turn.model ?? this.#model,
    });
    return this;
  }

  /**
   * @param {{
   *   turnId: string,
   *   inputTokens: number,
   *   cachedReadTokens: number,
   *   cacheCreationTokens?: number,
   *   outputTokens: number,
   *   reasoningTokens?: number,
   *   model?: string,
   *   endedAt?: string,
   * }} turn
   */
  withWorkerTurn(turn) {
    return this.withTurn(turn);
  }

  /**
   * @param {{
   *   inputTokens: number,
   *   cachedReadTokens: number,
   *   cacheCreationTokens?: number,
   *   outputTokens: number,
   *   reasoningTokens?: number,
   *   model?: string,
   *   endedAt?: string,
   * }} turn
   */
  withCliTurn(turn) {
    this.#turns.push({
      turnNumber: this.#turns.length + 1,
      endedAt: turn.endedAt ?? endedAt,
      inputTokens: turn.inputTokens,
      outputTokens: turn.outputTokens,
      cachedReadTokens: turn.cachedReadTokens,
      cacheCreationTokens: turn.cacheCreationTokens ?? 0,
      reasoningTokens: turn.reasoningTokens ?? 0,
      primaryModelId: turn.model ?? this.#model,
    });
    return this;
  }

  please() {
    return {
      sessionId: this.#sessionId,
      effort: this.#effort,
      usage: {
        sessionId: this.#sessionId,
        updatedAt: endedAt,
        session: { primaryModelId: this.#model },
        turns: this.#turns.map((turn) => ({ ...turn })),
      },
    };
  }
}
