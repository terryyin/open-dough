# Open the Board without downloading every Done session

**Identity:** SEED-494#open-the-board-without-downloading-every-done-session

**Source:** [Open the Board without downloading every Done session](../../seeds/SEED-494-open-the-board-without-downloading-every-done-session.md#open-the-board-without-downloading-every-done-session)

## Goal and scope

A Board visit brings the open sessions and only the Done sessions its views
show, so its cost stays level as finished sessions accumulate. Every Done
session stays reachable. The source holds the examples and exclusions.

## Current decisions

- **One Sessions answer, with the history the page names.** Extend the overview
  read instead of adding a second history read. One revision then covers open
  and Done sessions, so a session marked Done moves between them in one answer,
  and the changes answer, live notice and record actions keep working. A separate
  read would need its own revision and would leave a moment in neither place.
- **How history is named.** `history` lists short keys and `latest` a number. A
  key is a synchronous non-cryptographic hash of project and story identity, or
  of project and reporting reference, from one module shared by browser and
  server. The server adds each Done session whose story or reference has a named
  key, and the `latest` newest Done sessions over all projects. Shown records are
  still selected by full identity, so a collision only sends an extra session.
  Full identities took 1.5 kB for 26 stories on every read and would pass Node's
  16 kB header limit after long paging. Refuse a malformed or oversized ask.
- **Count what is left out.** The answer carries how many Done sessions each
  project keeps. "None kept" and the end of the sidebar list use these counts.
- **The revision still covers every listing**, shown or not. A held read repeats
  the history of the answer it holds. When a view needs a story that answer lacks,
  the page reads again without a held revision. Needing less causes no read. Such
  a whole scoped answer is about 11 kB, so it needs no merge protocol.
- **The server compares like with like.** It applies the same history to the
  preceding and the current observation before it makes changes. The shared gzip
  encoding is keyed by revision and history.
- **A view states its need and learns whether it is read.** One page owner beside
  the overview collects the needs of mounted views and answers `reading` or `read`
  for a story. Until it is read, a story card shows no Done count, and a Recently
  done card says its sessions are being read and withholds its review mark and
  Follow up. A failed read keeps what is shown and follows the overview's existing
  retry. No view treats unread history as none.
- **Who needs history.** Backlog and Taken cards, and a selected Taken story's
  Follow up, which one of its Done sessions can withhold. The shown Recently done entries
  and the selected one. The story Intent shows and the story being followed up,
  with the reporting references of its published sessions, since a few of those
  were launched under another story. The story of the session in the side panel,
  because [shownRecord](../../../dashboard/src/sidePanelContent.ts) otherwise keeps
  the state it opened with. The stories of launches this page still follows. The
  opened Recently done sessions list, as `latest`.
- **The sidebar list** asks for the rows it shows plus one batch of 20, so a newer
  completion does not push out the oldest row reached and the next batch is ready.
  It shows only the newest rows up to its range. An older session loaded for a
  story card must not appear there out of order.
- **Published sessions are read by story too.** `sessions=published` takes the same
  keys and the page asks for the shown Done stories, the story Intent shows or
  follows up, and the stories of opened sidebar rows. Reading moves out of the
  published snapshot into an on-demand owner like
  [doneDetails](../../../dashboard/src/doneDetails.ts). It keeps the last answer
  while a newer revision is read. The existing conditional Board transfer then
  answers an unchanged set. Recently done still reports a failed read.
- **Reads that name no history.** Through slice 3 they get every session. Slice 4
  makes them get open sessions and counts only. Slice 6 refuses a published read
  that names no story. A tab opened before the update then
  shows no Done or published sessions until it is refreshed. Accepted, since keeping the whole
  answer would keep the path this story removes.
- PFE found no shared short hash or history owner. Reuse `storySessionsOf`,
  `reportingReferenceOf`, the order of `doneSessionsOf`, the held-answer transfer
  and `useDoneDetails`' reading pattern. Alerts, feedback maintenance and scoped
  session reads already use the server's own records and do not change.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
  Published records and this machine's sessions stay separate sources. Follow the
  North Star topics
  [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  (published sessions keep their pinned revision and shared repository),
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  (history selection and need collection are typed functions, with no new support
  wrapper),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows) and
  [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
- File sizes at preparation: no expected file is over 250 lines, but
  `machineOverview.ts` (248), `ConfiguredDashboard.tsx` (240) and
  `SessionsSidebarSessionEntry.tsx` (245) are close. Slice 2 moves the overview's
  read scheduling (live notice, fallback and when to ask) out of
  `machineOverview.ts` beside it and puts the need owner in its own module.
  `publishedWorkDetails.ts` (247) shrinks in slice 6.

## Decisive premises

Preparation checkout `40e84816d`, 2026-12-20, macOS, Node 24.21.0. Scratch edits
are reverted.

| Consumer | Observation and result | Remainder |
| --- | --- | --- |
| Size of the named history (1, 4, 6) | Read this machine's `agent-launches.json` and this project's records through `sessionListing` and gzip. All 1,007 listings took 299 kB. Open sessions with the history of 16 unfinished and the 10 newest Done stories (14 sessions) took 11 kB, with 20 Done stories 15 kB, with 50 29 kB. The 20 newest Done sessions took 7 kB. Published records of those 10 stories took 3 kB of 140 kB. No story has more than 7 retained Done sessions. | The answer's other fields are outside these sizes. The seed's 302 kB for the whole answer bounds them at a few kB. |
| Server consumers of Done listings (1, 4) | Dropped every Done session from the overview in `machineSessionsFragments.ts` and ran the whole backend suite. 2,385 cases passed and 12 failed, all in `agent-launch-sessions-changes`, `-history`, `-listing` and `-unchanged`. Alerts, maintenance, scoped reads and launches passed. | None. |
| Browser consumers of Done listings (2–4) | Dropped every Done session in `agentLaunches.ts` and ran the whole mounted suite. 1,122 cases passed and 82 failed in 31 specs: session, story, launch, navigation and Intent specs for Recently done cards and review marks, the sidebar list and row selection, Done disclosures, Follow up (a Taken story's included) and Intent's session scopes. Each belongs to a view named above. | The panel and followed launches were found by reading `sidePanelContent.ts` and `askedLaunches.ts`. Slice 3 adds the panel case. |
| Byte limits see the history (7) | A scratch copy of the Board traffic journey seeded the replay's Done sessions on other stories. With 0, 500 and 732 a visit moved 438,200, 565,989 and 624,988 bytes and its data reads 7,978, 135,767 and 194,766. A reload moved the same. Each Done session costs about 256 bytes, and the present 470,000 and 9,200 limits both fail. | Published history was not seeded. Slice 7 adds it. |
| Published sessions of other launches (3) | Paired 626 published records with this machine's launches by reporting reference. Nine launches name another story than their record. Five of those records name no story and are listed nowhere, so story keys alone would miss at most four. | None. Reporting references cover them. |
| Full overview readers (4) | Searched for `agentLaunchEndpoint` and `readMachineSessions`. Besides the page's overview, only `readSession` in `launchRecordActions.ts` reads the whole answer. The installed completion script posts to the endpoint and reads no listing. | Slice 4 makes `readSession` name the page's history. |

## Ordered slices

### 1. Answer a Sessions read with the open sessions and the named history

Type: Behavior
Status: done

Behavior: The machine keeps open and Done sessions → a Sessions read names some
stories, references and a `latest` count → it gets every open session, exactly
those Done listings and each project's Done count. A held read with the same
history gets `unchanged` or only its changes. A session marked Done on a named
story changes to its listing, and one on another story is removed while the
count rises.

Proof: Typed cases on the answer function with visible records: selection by
story, by reference, by `latest` with a tie, and the union without repeats; the
same story identity in two projects; counts; changes for a Done mark inside and
outside the history and for a newer completion that moves `latest`. Admission
refuses malformed and oversized asks. Two viewers with different histories each
get their own gzip body. With 500 more Done sessions on other stories, the
compressed answer grows by less than 100 bytes.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- agent-launch-sessions
```

### 2. Let story cards state the history they show

Type: Structure
Status: done

Internal change: Add the page's need owner and the `reading` or `read` answer.
Backlog, Taken and Recently done cards state their stories and wait for them, and
the Recently done destination waits for the history of the entries it passes. The
overview reader names the collected history and applies the held rule, with the
naming still off, so every answer is whole and the Board is unchanged. Enables
slice 4.

Proof: Typed cases for the owner: a new need asks without a held revision, a
dropped need asks nothing, a held read repeats its history. Mounted cases answer
a read without the needed story first and expect no Done count, the reading words
and no review mark or Follow up, then the count, sessions and mark once it is
read. Existing session, story and navigation specs stay green.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions dashboard/frontend-tests/stories dashboard/frontend-tests/navigation dashboard/frontend-tests/launches
```

### 3. Let the remaining views state the history they show

Type: Structure
Status: done

Internal change: The opened sidebar list, Intent's session scopes, Follow up, the
side panel and followed launches state their needs through the same owner. The
sidebar list ends by the Done counts and shows only its newest rows. Naming is
still off. Enables slice 4.

Proof: Mounted cases: the collapsed sidebar list needs nothing, opening it needs
40 and shows 20, reaching the end shows 40 and needs 60, a newer completion keeps
the oldest row reached, and an older Done session loaded for a card is not listed.
Intent names a session that was launched under another story by its retained title.
A report left open while its session is marked Done elsewhere shows Done.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions dashboard/frontend-tests/intent dashboard/frontend-tests/launches
```

### 4. Open the Board with only the Done sessions it shows

Type: Behavior
Status: done

Behavior: A machine with a long Done history → the developer opens or refreshes
the Board → open sessions, card counts, Recently done and unread reports read as
before, and the Sessions reads carry only the named history. Showing older
entries, opening the sidebar list, and opening a Done session's report, landing
or Follow up bring what they need.

Turn naming on. A read that names no history now gets open sessions and counts.
`readSession` names the page's history.

Proof: Extend `agent-launch-done-listing.spec.ts`, which compares the page with
one served every session in full, with many Done sessions on other stories. Both
pages show the same columns, sidebar rows and opened report, and the answer holds
no listing of the other stories. Add an older Done story reached through Show older
whose session opens its report and offers Follow up. Update the four backend
specs found above to the new default, keeping what each one guards.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- agent-launch-sessions
npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/ observation/session-traffic.spec.ts observation/board-traffic.spec.ts intent/intent-session-scope.spec.ts
```

### 5. Answer a published-session read for named stories

Type: Behavior
Status: done

Behavior: A project publishes many session records → a pinned read names some
stories → it gets exactly those stories' valid records in path order, or that the
answer it holds is unchanged, or the changes to it. A read that names none keeps
getting every record until slice 6.

Proof: Listing cases for named stories, one without records, a malformed and an
oversized ask, and a conditional answer across two revisions. An answer held for
other stories is never used as the base.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- published-session-listing board
```

### 6. Show published sessions from the shown stories' records only

Type: Behavior
Status: done

Behavior: The developer opens the Board → Recently done shows each story's
published sessions and review mark as before, and only those stories' records
travel. Show older, an opened sidebar row, Intent and Follow up bring theirs. A
failed read is reported in Recently done as now, and a new revision keeps the
shown sessions until it answers. A read that names no story is then refused.

Proof: Mounted cases for a card that waits for its published sessions before its
review mark, an older entry, a revision change, a failed read and an opened
sidebar row. Rewrite the supplies that put `publishedSessions` in the snapshot.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- published-session-listing
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions dashboard/frontend-tests/stories dashboard/frontend-tests/intent dashboard/frontend-tests/observation dashboard/frontend-tests/navigation
npm run --silent lint -- --authored && npm run --silent test:e2e -- recently-done-published-sessions.spec.ts intent-session-scope.spec.ts unchanged-records-refresh.spec.ts
```

### 7. Catch a Board visit that brings the whole history

Type: Behavior
Status: done

Behavior: A Board with 500 Done sessions and 500 published records on stories it
does not show → open and reload it → its card is readable and its Done count is
right, and each visit stays within its limits.

Proof: A journey in `e2e/observation/` beside the Board traffic one, with its
counter and page objects. Calibrate from repeated runs, as that spec does, and
keep the figures beside the limits. Show that it fails when the Sessions answer
carries every session, again when the published listing carries every record, and
when the Done count is withheld. Remove those faults.

```sh
npm run --silent lint -- --authored && npm run --silent test:e2e -- --workers=1 traffic.spec.ts
```

### 8. Compare visits over a real slow connection

Type: Behavior
Status: done

Behavior: On the developer's remote client, show what a cold visit, a refresh, a
session that changes state and a terminal exchange cost before and after.

Proof: Recover the probe into this plan's folder with
`git show 1d7ad0221:.planning/slice-plans/1017-slow-connection-budgets/live-cost.mjs`.
Only the developer can provide the slow link, the disposable session and the
terminal typing. Ask for both runs in one request when execution starts, because
the first one needs the deployed Dashboard before this change:

`node .planning/slice-plans/1021-open-the-board-without-done-history/live-cost.mjs --url https://<dashboard tailnet name>/ --connection "<kind of link>"`

Waiting for it does not hold back slices 1–7 or their landing. If the first run
does not happen in time, use the seed's figures as the byte baseline and report
the missing times. After deployment, run `--only unattended` on the host for the
bytes and record the totals here: session data under 45 kB for a visit, against
about 450 kB.

Before, measured 2026-12-20 on the host against the deployed build
`index-BSposFhQ.js` with `--only visits --headless`, three cold and warm pairs:

| Received per visit | Cold | Refresh |
| --- | --- | --- |
| Whole connection | 1,608–1,610 kB | 759 kB |
| Sessions reads | 443 kB | 443 kB |
| Board reads, published sessions included | 156–158 kB | 156 kB |

The developer was away, so a slow link is emulated in the browser with
`--throttle 1600,750,150` (1.6 Mbit/s down, 0.75 up, 150 ms): the same build,
three pairs, on 2026-12-21:

| Emulated slow link | Cold | Refresh |
| --- | --- | --- |
| Card usable | 3.7–3.9 s | 1.6–3.2 s |
| Received until usable | 1,230 kB | 523–544 kB |
| Sessions reads | 442–444 kB | 442–452 kB |

Settling took 14–27 s, set by background reads, so it is no comparison.

After: production `b0b07280` (build `index-GQ7JrdID.js`), the same runs on
2026-12-21:

| Received per visit | Before cold | After cold | Before refresh | After refresh |
| --- | --- | --- | --- | --- |
| Sessions reads | 443 kB | 28–40 kB | 443 kB | 36–40 kB |
| Whole connection until settled | 1,610 kB | 1,203–1,218 kB | 759 kB | 361–399 kB |
| Board reads | 156–158 kB | 165–166 kB | 156 kB | 165–166 kB |

Session data is under the 45 kB target. Board reads grew by 9 kB with trunk's
own records between the runs; this change moved no read into them. On the
emulated slow link a card was usable after 3.8–5.4 s cold and 1.7–2.2 s on
refresh, against 3.7–3.9 s and 1.6–3.2 s before: the Board shows cards before
any session data arrives, so the saving is in bytes and in reads finishing
sooner, not in the first usable card. Times on a real slow link were not
measured, since the developer was away.

## Execution complete

Product advice: keep the change as delivered; session data per visit fell from
443 kB to 28–40 kB and `done-history-traffic.spec.ts` guards it. Do not chase a
faster first card on this evidence: it was never limited by session data, and
the second opening overview read delays only the Done counts. Revisit only if a
real slow-link run shows that delay matters. Refusing reads from tabs opened
before an update shows the Dashboard has no "newer build, reload" signal; a
future wire-format change will strand open phone tabs the same way, which may
deserve its own backlog candidate. Three comments still describe the overview
as complete (`agentLaunch.ts` 100–103 and 184–186, `machineSessionsReads.ts`
36–38), and `doneStoryFollowUp.ts` 71 computes Done sessions nobody reads.

## Learnings

- Slice 1: `dashboard/src/sessionHistory.ts` owns the keys, query form and
  limits (1,000 keys, 100,000 latest). An empty history writes no
  parameters. `doneCounts` leaves out a project that keeps none and is `{}`
  before the first read, so "none kept" also needs the read to have answered.
- MakeMe builders under `Distribution/tests/support/` load no dashboard source
  at run time: native evidence copies their import closure without it, and only
  the hosted Distribution Shell Tests notice.
- Slice 2: `sessionHistoryNeeds.ts` owns stated needs, the held rule and
  `ofStory`. `MachineReadSource.namesHistory` is the switch slice 4 turns on and
  removes. The page reads its overview before published work arrives, so a visit
  makes two overview reads once naming is on. A selected Taken story's history
  is already needed through its card.
- Slice 3: `useHistoryNeed` states keys and `latest`; `useStorySessionsHistory`
  covers a story with its published sessions' references; `newestDone` is the
  only source of the sidebar list's rows. `historyAnsweringMachine` answers
  reads that name history and can change its answer within a case.
- Slice 4: a visit with projects makes two opening overview reads, first the
  open sessions and then the named history, so the Board traffic reload's data
  limit rose from 9,200 to 10,200 bytes (9,498 measured in eight runs). No view
  may read `records` as if it held every Done session; use the Done counts.
- Slice 5: `sessionHistoryQuery({ keys, latest: 0 })` spells the stories of a
  published read, and `boardTransfer.ts` already tells held answers apart by it.
  The backend filter `board` matches `dashboard/` and runs the whole suite;
  name spec paths instead.
- Slice 6: `shownPublishedSessions.ts` owns the published read of the stated
  stories; a project that shows no Done story reads none. A sidebar row asks
  for its linked Done story only, which matches that story's card.
- Slice 7: `done-history-traffic.spec.ts` opens and reloads a Board beside 500
  Done sessions and 500 published records it does not show. Its data reads move
  under 12 kB against a 14 kB limit; either whole history moves at least 50 kB.
  The Board reload's data limit is back down to 9,800 bytes (9,072 measured).
- A hung-up fake terminal writes its last file after `TerminalAttachments.close()`
  returns. Specs that delete its root await `processesEnded` first.

## Story obligations

### G1. Dropped and failed gzip encodings have no direct test
Reported: slice 1 — "Dropping gzip encodings beyond the 8 kept, and retrying a failed encoding, have no direct test."
Story clause: "The cost of a visit follows the work on screen"
Disposition: no user cost "The cost of a visit follows the work on screen": `SharedGzip` in `dashboard/server/agentLaunchResponse.ts` encodes a dropped or failed answer again for the next viewer, so only server work repeats and the bytes and content stay the same.

### G2. No history-naming read has crossed a real socket
Reported: slice 1 — "No test sends a history-naming read over a real socket yet"
Story clause: "opening the Board shows the open sessions and Recently done as today"
Disposition: proved by slice 4: `e2e/sessions/agent-launch-done-listing.spec.ts` and `older-done-story-sessions.spec.ts` read named history from the running server and check which sessions its answers list.

### G3. Recently done cards do not wait before the first overview answer
Reported: slice 2 — "Before the first overview answer, Recently done cards behave as today: the column says "Reading sessions…", but the cards do not, and they do not withhold the review mark or Follow up."
Story clause: "Counts, unread reports and review marks are never wrong while history is still arriving."
Disposition: proved by slice 4: `dashboard/frontend-tests/sessions/story-history-recovery.spec.ts`, first case; `awaits` in `recentlyDoneView.ts` no longer depends on a first answer.

### G4. Recovery and held reads are proved by typed cases only
Reported: slice 2 — "No direct test for: recovery after a failed history read; the held rule and dropped needs on a mounted page; withholding published-only sessions while a story is unread; holding back "absent" for a session destination whose own story is unread"
Story clause: "A failed history read leaves the open sessions and the rest of the Board usable and is tried again."
Disposition: proved by slice 4: recovery, held rule and dropped needs in `story-history-recovery.spec.ts`; "absent" in `recently-done-destination-history.spec.ts`; published-only sessions in `intent-session-scope-history.spec.ts`.

### G5. Stories past 1,000 keys would stay on "Reading sessions…"
Reported: slice 2 — "Over 1,000 keys, the stories cut from the history would stay on "Reading sessions…"."
Story clause: "Every Done session stays reachable"
Disposition: no user cost "The cost of a visit follows the work on screen": views name only mounted cards, ten Done stories at a time, so passing 1,000 needs about a hundred Show older steps on one page, and a fresh visit starts from ten.

### G6. "None kept" also needs a zero Done count
Reported: slice 2 — "A project whose only session is Done and names no story now reads "No sessions are listed in Recently done.""
Story clause: "Counts, unread reports and review marks are never wrong"
Disposition: no user cost "opens or refreshes the Board without downloading the sessions they finished long ago": the project does keep a session, so the new words are true where the old ones were not.

### G7. A session with neither story nor reporting reference has no key
Reported: slice 3 — "A side-panel session with neither a story nor a reporting reference has no history key. Once naming is on, a Done mark elsewhere leaves it in the state it was opened with."
Story clause: "Counts, unread reports and review marks are never wrong"
Disposition: no user cost "The cost of a visit follows the work on screen": every launch carries a reporting context; all 737 records this machine keeps on 2026-12-20 have one, so no such session exists.

### G8. A deletion can place a card's older session in the spare batch
Reported: slice 3 — "After this page deletes one of the newest Done sessions, a card's older session could briefly take the last loaded row until the next read."
Story clause: "scrolling to the end brings older ones until the history ends"
Disposition: no user cost "opens or refreshes the Board without downloading the sessions they finished long ago": that row is the last of the spare batch of 20 below the shown rows, and the deletion itself makes the page read again (`invalidateRevision` in `machineOverview.ts`).

### G9. A session published while a Follow up dialog is open joins late
Reported: slice 3 — "A session published while a Follow up dialog is open joins the choices only once its launch is read, and nothing says so."
Story clause: "its report, landing and Follow up are there"
Disposition: no user cost "The cost of a visit follows the work on screen": the dialog was opened for the sessions read before it, and the new one joins with the read its publication causes.

### G10. No failed history read in the sidebar list, Intent or Follow up
Reported: slice 3 — "No case covers a failed history read in these views." and "In Intent, a chosen session that isn't listed yet shows as reading while its story is unread. No direct test."
Story clause: "A failed history read leaves the open sessions and the rest of the Board usable and is tried again."
Disposition: proved by slice 4: `recently-done-sessions-history.spec.ts` for the sidebar list and `intent-session-scope-history.spec.ts` for Intent, Follow up and a chosen session being read.

### G11. The Follow up key by story has no direct test
Reported: slice 4 — "The Follow up key has no direct test."
Story clause: "A view that needs it says so or waits."
Disposition: no user cost "The cost of a visit follows the work on screen": the React key in `StoryAnchoredFollowUp.tsx` makes each story a new `StoryFollowUpSession`, whose waiting is proved in `intent-session-scope-history.spec.ts`.

### G12. No browser-held published answer carries stories yet
Reported: slice 5 — "Browser-held answer: it is not tested with a `history` query."
Story clause: "Published sessions follow the shown Done stories"
Disposition: proved by slice 6: `dashboard/frontend-tests/observation/authenticated-read-reuse.spec.ts`, "a held answer for some stories continues at a newer revision…", and `e2e/observation/unchanged-records-refresh.spec.ts`.

### G13. Git work and the eight kept listings are not counted per story set
Reported: slice 5 — "no test counts Git reads for viewers naming different stories" and "the server keeps only 8 listings to compute changes from, and different story sets now share them."
Story clause: "The cost of a visit follows the work on screen"
Disposition: no user cost "The cost of a visit follows the work on screen": `performPublishedSessionsRead` selects after the same pinned, memoised listing and blob reads, and an evicted base only sends the named stories' records whole, about 3 kB.

### G14. Intent did not say its published sessions were being read
Reported: slice 6 — "Nothing asserts what Intent or its file Follow up shows while the published read is still held, only after it answers or fails."
Story clause: "A view that needs it says so or waits."
Disposition: proved by slice 6: `dashboard/frontend-tests/intent/intent-published-sessions-reading.spec.ts`, where the Review scope says its sessions are being read and the file Follow up waits.

### G15. The wait on a hidden page after a rate limit is untested
Reported: slice 6 — "Retry after a rate limit is proved on the typed owner, not on a mounted page. The wait on a hidden page is untested."
Story clause: "A failed history read leaves the open sessions and the rest of the Board usable and is tried again."
Disposition: no user cost "The cost of a visit follows the work on screen": nobody sees a hidden page, and `PublishedSessionsOnPage` passes the limit's end and visibility as one fact to the owner whose retry `shown-published-sessions.spec.ts` proves.

### G16. Two ways into Review scope's reading words are untested
Reported: slice 6 — "No test covers the name of a chosen session that isn't listed yet." and "The entry is not asserted when only this machine's history is outstanding."
Story clause: "A view that needs it says so or waits."
Disposition: no user cost "The cost of a visit follows the work on screen": both use the same `sessionsReading` fact from `useStorySessionsHistory`, whose words the held published read proves, and both end with the read that is already being retried.

## Verification and delivery

Story Branch Mode. The focused commands are the local gates. Slices 2 to 6 change
what existing journeys already meet, so they run the directories that open those
views. Follow [AGENTS.md](../../../AGENTS.md) for MakeMe and page-object selection
and the delegated lint prefix. Long macOS checks run on a fully awake machine on AC
power under `caffeinate -s -i`. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure.

## Preparation review

Slice-plan refinement was not needed. Each slice holds one outcome and proof loop
over one rule: a view names the history it shows. Slices 2 and 3 are both Structure
for slice 4, because naming history before every view states its need would hide
sessions from the views left out. They are split to fit the slice time. This review
found no remaining slice-specific concern. Slice 8's remote runs wait for the
developer and do not affect the other slices.
