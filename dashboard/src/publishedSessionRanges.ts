export function publishedRangeKeys(ranges: number) {
  const positions = Array.from({ length: ranges }).keys();
  return Array.from(positions, String);
}

// A range's place among its published close record's ranges, from 1.
export function publishedRangeWords(position: number, of: number) {
  return `Published range ${String(position)} of ${String(of)}`;
}
