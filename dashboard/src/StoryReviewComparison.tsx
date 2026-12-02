// Accessible range choices and names for story comparisons.

import { useId, type ReactNode } from "react";

export type ComparisonChoice = "landed" | "published";
export const comparisonName = (choice: ComparisonChoice) =>
  choice === "landed" ? "Landed runs" : "Published completion";

// One native radio per offered range, in order.
export function ComparisonChoices<Key extends string>({
  choices,
  shown,
  onChoose,
  label,
}: {
  readonly choices: readonly {
    readonly key: Key;
    readonly label: ReactNode;
  }[];
  readonly shown: Key | undefined;
  readonly onChoose: (key: Key) => void;
  readonly label: string;
}) {
  const name = useId();
  return (
    <div
      className="story-review-comparison"
      role="radiogroup"
      aria-label={label}
    >
      {choices.map(({ key, label }) => (
        <label key={key}>
          <input
            type="radio"
            name={name}
            value={key}
            checked={shown === key}
            onChange={() => {
              onChoose(key);
            }}
          />{" "}
          {label}
        </label>
      ))}
    </div>
  );
}
