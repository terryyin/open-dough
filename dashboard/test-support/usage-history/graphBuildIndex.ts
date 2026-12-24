// Independent Grok 4.7 Token index from the 2026-12-24 rate card: input $2,
// cache read $0.50 and output $6 per 1M tokens. Cache writes take the input
// rate. The result is Grok 4.7 input-token equivalents.
const inputRate = 2;
const cacheReadRate = 0.5;
const outputRate = 6;

export const grokIndex = ({
  uncachedInput,
  cacheRead,
  cacheWrite = 0,
  output,
}: {
  readonly uncachedInput: number;
  readonly cacheRead: number;
  readonly cacheWrite?: number;
  readonly output: number;
}) =>
  (uncachedInput * inputRate +
    cacheWrite * inputRate +
    cacheRead * cacheReadRate +
    output * outputRate) /
  inputRate;
