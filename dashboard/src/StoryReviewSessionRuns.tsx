import { ComparisonChoices } from "./StoryReviewComparison.tsx";

export function publishedRangeKeys(ranges: number) {
  const positions = Array.from({ length: ranges }).keys();
  return Array.from(positions, String);
}

// A range's place among its published close record's ranges, from 1.
export function publishedRangeWords(position: number, of: number) {
  return `Published range ${String(position)} of ${String(of)}`;
}

// The ranges a published close record names, chosen by position.
export function PublishedRangeSwitch({
  ranges,
  selected,
  onSelect,
}: {
  readonly ranges: number;
  readonly selected: string | undefined;
  readonly onSelect: (key: string) => void;
}) {
  return (
    <ComparisonChoices
      label="Published ranges"
      choices={publishedRangeKeys(ranges).map((key, position) => ({
        key,
        label: publishedRangeWords(position + 1, ranges),
      }))}
      shown={selected}
      onChoose={onSelect}
    />
  );
}
