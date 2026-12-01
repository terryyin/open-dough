// When GitHub requests resume and when the page retries detail withheld by
// that limit (`./limitRecovery.ts`).

import { Moment } from "./Moment.tsx";

export function ReadingLimitNotice({
  until,
  withheld,
}: {
  readonly until: Date;
  // Whether the limit withheld detail of the shown snapshot.
  readonly withheld: boolean;
}) {
  return (
    <p>
      GitHub requests are paused until <Moment at={until} />.
      {withheld &&
        " This page retries the marked details then, or when it is next visible."}
    </p>
  );
}
