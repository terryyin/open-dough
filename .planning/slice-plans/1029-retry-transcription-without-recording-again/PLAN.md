# Retry transcription without recording again

**Identity:** SEED-503#retry-voice-transcription

**Source:** [Retry transcription without recording again](../../seeds/SEED-503-recover-voice-input.md#retry-voice-transcription).

## Goal and scope

A developer whose dictated instruction fails to upload or transcribe in Start
session sees the failure, taps Retry, and gets the transcript of the recording
they already made. The seed holds the scope, the baseline, and the key
examples. The work changes the dictation hook and controls under
`dashboard/src/`, the transcription boundary under `dashboard/server/`, and
their specs.

Excluded:

- Keeping a clip past the open dialog, automatic retries, and resumed or split
  uploads.
- Retry in session terminal dictation. It keeps today's failure handling.
- Separate proof for story launch and story notes dialogs. They share the
  controls and get the behavior with them.
- The phone proxy. Its configuration is machine-local.
- A check on Terry's phone. Production serves the change only after landing.

## Existing solutions

- [`useInstructionRecording`](../../../dashboard/src/useInstructionRecording.ts)
  owns a clip from Record to transcript and discards it on every failure.
  Change it there: it becomes the one owner of the waiting clip. Launch
  dialogs, story notes and terminal dictation all use this hook.
- [`useLaunchInstruction`](../../../dashboard/src/LaunchInstruction.tsx) renders
  the dictation controls for launch dialogs and story notes. Retry and its
  line go there, so `LaunchDialog.tsx` (259 lines) is not edited.
- A trip to OpenAI settings keeps the dialog mounted, so a clip held in the
  hook survives it with the draft.
- [`instructionTranscription.ts`](../../../dashboard/src/instructionTranscription.ts)
  already holds the limits and messages that the browser and the server share.
  The time allowed for an attempt joins them as one rule.
- [`withResponseSignal`](../../../dashboard/server/responseSignal.ts) already
  takes the wait as an argument. The boundary passes the allowance instead of
  `60_000`.
- Bringing an element into view uses `scrollIntoView({ block: "nearest" })`
  elsewhere in `dashboard/src/`. Reuse that call.

North Star:

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  The allowance is a pure exported rule that specs call directly. New cases
  mount `LaunchDialog` with a typed transcription source, as the voice specs
  do today. Test support gains no wrapper. Slice 5 edits one condition in the
  existing provider preload.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Mounted cases go in `dashboard/frontend-tests/launches/`. The phone-size
  journey through the real Start session dialog goes in `e2e/launches/`.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  New cases act directly and wait through retrying assertions.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| At phone size the failure message is hidden in Start session today. | Headless Chromium at 390×664 against production `496bf2d57`, 2026-12-31, with the upload request aborted: the alert sat at 501–570 px, below the dialog body's visible bottom at 477 px and under the footer (477–651 px). At 1280×800 it was visible. `dashboard/src` and `dashboard/server` are identical between `496bf2d57` and this plan's base `29e27a72b`. |
| The clip is discarded on failure today. | `failed` in `useInstructionRecording.ts` calls `cancel`, and the clip lives only in the recorder's closure. The e2e case "explicit retry after refusal appends once…" records a second clip and counts two provider calls. |
| A backend spec can read the length of the server's deadline. | Scratch case in `session-instruction-voice-boundary.spec.ts` at `29e27a72b`, 2026-12-31: a spy on `globalThis.setTimeout` during a held request recorded exactly one wait of 60 000 ms or more, `[60000]`. Passed, then reverted. |
| Fake timers cannot drive that deadline. | Scratch case in the same spec, same revision: with `setTimeout` faked, advancing 59 999 ms already produced a 503, because the server's `fetch` uses the same timers. Reverted. Slices 5 and 6 read the timer instead. |
| Existing failure journeys keep passing when the alert text and the ready status line stay as they are. | `recovered` and `recoveredDialog` in `voiceRecovery.ts` assert the alert's whole text, the status "Dictate, then review or edit the text before Start.", an enabled Record, and an aborted last request. Six e2e calls use them. The kept-recording line and Retry therefore sit outside the alert element, and a failed attempt's signal ends aborted. |
| The e2e deadline case shortens only a wait of exactly 60 000 ms. | The provider preload in `voiceProvider.ts` compares `milliseconds === 60000`. With a declared recording length the wait is longer, so slice 5 changes that comparison and the case's expected value. |
| File sizes before the work. | `wc -l` at `29e27a72b`: `useInstructionRecording.ts` 202, `LaunchInstruction.tsx` 111, `instructionTranscription.ts` 72, `instructionTranscriptionSource.ts` 59, `instructionTranscriptionBoundary.ts` 88, `launch-dialog.css` 250, `session-instruction-voice-boundary.spec.ts` 230, `voiceProvider.ts` 148. |

Unobserved: a mounted spec reading the browser's deadline from a `setTimeout`
spy. The backend observation is a proxy for it. Both spy on the global the
production code calls, and the browser adds no other caller of a wait of
60 000 ms or more while a dialog is mounted with a typed source. Slice 6
confirms it first and stops if the spy sees other such waits.

## Current decisions

- The hook keeps one waiting clip: the audio and its recorded length in
  milliseconds. Starting a recording, a successful transcript, and `cancel`
  clear it. Terminal dictation ignores it.
- The alert keeps today's message texts. Retry and the line "Your recording is
  kept." render beside it, outside the alert element, only while a clip waits.
  The status line stays "Dictate, then review or edit the text before Start."
- The recorded length is the time from the recorder's start to Stop, measured
  in the browser and sent with the clip in one request header. The server
  reads it and applies the shared rule. A missing or invalid value counts as
  zero. The server bounds the declared length at 60 minutes, because the value
  comes from the caller.
- The rule is `60 000 ms + recorded length`. The browser and the server both
  call it.
- `launch-dialog.css` is at the 250-line limit. Retry uses the existing
  `frame-button` and `.launch-dictation` rules and the file gains no line.

## Ordered slices

Focused proof commands. Each slice names which it runs, and writes its new
case to fail before the change.

```sh
# frontend
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/launches dashboard/frontend-tests/stories/story-note-voice.spec.ts dashboard/frontend-tests/stories/story-note-voice-recovery.spec.ts dashboard/frontend-tests/terminals/session-terminal-voice.spec.ts dashboard/frontend-tests/terminals/session-terminal-voice-touch.spec.ts
# backend
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- dashboard/backend-tests/sessions/session-instruction-voice-boundary.spec.ts
# e2e
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR npm run test:e2e -- launches/session-instruction-voice.spec.ts launches/session-instruction-voice-provider-failures.spec.ts launches/session-instruction-voice-key-failures.spec.ts
```

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
before changing a test. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
A slice that adds a file also owes the
[added-file proof](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).

### 1. Capturing a clip is separate from transcribing it

Type: Structure
Status: done

Internal change: `useInstructionRecording.ts` hands a completed clip, with its
recorded length, to one transcription attempt that lives in its own module
beside the hook. The attempt returns the transcript or the problem. The hook
keeps phases, capture, and cancellation. External behavior is unchanged: every
failure still discards the clip. This enables slice 2, where the same attempt
runs again for a waiting clip, and keeps the hook under 250 lines.

Proof: the frontend command stays green with no spec edited.

Result: the attempt is `dashboard/src/instructionTranscriptionAttempt.ts`. The
frontend command passed 191 tests, and the provider and key failure journeys
passed. No spec was edited.

### 2. Retry transcribes the kept clip

Type: Behavior
Status: done

Behavior: the draft reads "Keep this work local" and a recorded clip fails to
transcribe → the dialog shows the message, Retry, and "Your recording is
kept."; the draft is unchanged and editable, Start and Record are enabled, and
the microphone is released → the developer taps Retry → the status reads
Transcribing…, the same clip is sent, and no microphone opens → on success the
transcript is added once after the current draft text, and the message, Retry
and the line are gone. Another failure shows that failure's message with Retry
again.

Proof:

- New mounted cases in a new `mounted-instruction-voice-retry.spec.ts`: retry
  after a network problem passes the same `Blob` to `transcribe` and adds the
  transcript once; a usage-limit failure on the second attempt and success on
  the third; text typed between failure and Retry comes before the transcript.
  `getUserMedia` is called once throughout.
- The e2e case "explicit retry after refusal…" taps Retry instead of recording
  again: the second provider call carries the same byte count as the first,
  the page opened one microphone track, and the edited draft reaches Start.
- Frontend and e2e commands. Story notes and terminal voice specs stay green.

Result: the frontend command passed 196 tests and the e2e command 9. The
terminal voice journeys passed too. A waiting clip is replaced when the new
recorder starts, so a refused microphone leaves Retry in place.

### 3. The failure and Retry are in view at phone size

Type: Behavior
Status: done

Behavior: Start session is open at 390×664 and a clip fails → the message and
Retry are fully inside the visible part of the dialog, above the footer,
without the developer scrolling.

When a problem appears, the controls bring the message and Retry into view
within the dialog body.

Proof: a new e2e case in `session-instruction-voice-provider-failures.spec.ts`
at 390×664 through the real Start session dialog. The browser's upload request
is aborted once, so the message is the network one. The alert and Retry are
each fully in the viewport. Retry then succeeds and the transcript is added.
The case fails before the change on the alert, as the first premise observed.
E2e command.

Result: the case failed on the alert before the change and passes after it.
It also shows a repeated failure and Open OpenAI settings in view. The e2e
command passed 10 tests and the frontend command 196.

### 4. A waiting clip lasts until it is replaced or the dialog closes

Type: Behavior
Status: done

Behavior, with a failed clip waiting:

- The developer records a new clip that transcribes → only the new transcript
  is added and Retry is gone.
- The failure says no API key is configured → Open OpenAI settings and Retry
  both show → after the settings trip the same draft and Retry are there, and
  Retry succeeds.
- The developer cancels and opens the dialog again → the draft is empty and no
  Retry shows.

Proof: new mounted cases in `mounted-instruction-voice-retry.spec.ts`. The
first passes a different `Blob` on the second `transcribe` call. Frontend
command.

Result: slice 2's code already kept these promises, so only tests changed. Each
new case failed under one scratch fault. A new e2e case takes the settings trip
at phone size and finds the message and Retry in view on return. The frontend
command passed 200 tests and the e2e command 11.

### 5. A longer recording is allowed more time

Type: Behavior
Status: done

Behavior: a clip is posted with a recorded length of 180 000 ms and the
service holds its answer → the server's deadline for that request is
240 000 ms. With no declared length, or an invalid one, it is 60 000 ms. A
declared length over 60 minutes counts as 60 minutes. The browser sends the
recorded length with the first attempt and with each retry.

Node's HTTP server refuses any request still arriving after 300 seconds, which
is shorter than the allowance of a recording over four minutes. The boundary
receives that server at install and raises its `requestTimeout` to the longest
allowance, 61 minutes.

Proof:

- New backend cases in `session-instruction-voice-boundary.spec.ts` read the
  wait from the `setTimeout` spy, as the third premise did, for the three
  inputs above. If the spec passes 250 lines, the deadline cases move to a new
  spec file beside it.
- The e2e "deadline" case keeps proving that the deadline firing answers with
  the timeout message. The provider preload shortens the boundary's wait of
  60 000 ms or more, and the case expects a wait between 60 000 and 70 000 ms.
  After the timeout it taps Retry with the provider released and the
  transcript is added.
- A backend case reads `requestTimeout` from the server the boundary was
  installed with.
- A mounted case asserts the recorded length handed to `transcribe` is a
  positive number of milliseconds, the same on Retry.
- Backend, frontend and e2e commands.

Result: the deadline cases are in `session-instruction-voice-deadline.spec.ts`,
which joins the backend command. The backend command passed 15 tests, the
frontend command 202, and the e2e command with the terminal voice specs 19. The
preload shortens only the first wait set by `withResponseSignal`, so Retry runs
with its whole allowance.

### 6. The browser stops waiting when the allowance ends

Type: Behavior
Status: done

Behavior: a clip is sent and no answer comes → when `60 000 ms + recorded
length` has passed in the browser, the attempt is aborted and the dialog shows
"Transcription took too long…" with Retry and the kept-recording line. An
answer that arrives after that adds nothing.

Proof: a new mounted case holds `transcribe`, reads the one wait of 60 000 ms
or more from a `setTimeout` spy, checks it equals the shared rule for the
recorded length, runs that timer's callback, and asserts the timeout message,
Retry, and the aborted signal. It then delivers the held answer and the draft
stays unchanged. Confirm the spy premise first. Frontend command.

Result: the spy saw no other wait of 60 000 ms or more, so the premise holds.
The cases are in `mounted-instruction-voice-deadline.spec.ts`. The frontend
command passed 207 tests, and the e2e command with the terminal voice specs 19.
The settings-trip case of slice 4 failed once because it returned before the
dialog's `close` event; it now waits for that event.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| A completed clip is kept after a failure, with draft, Start and Record available | 2 | Mounted cases; e2e retry case |
| Retry sends the same clip without the microphone | 2 | Mounted `Blob` identity and one `getUserMedia`; e2e byte count and one track |
| Another failure keeps clip, draft and Retry | 2 | Mounted usage-limit case |
| Transcript added once, after text typed since | 2 | Mounted cases |
| Failure and Retry in view at phone size | 3 | E2e case at 390×664 |
| An upload that breaks off offers Retry | 3 | E2e case with the request aborted |
| A new recording replaces the waiting clip | 4 | Mounted case |
| Settings trip keeps the clip; closing drops it | 4 | Mounted cases |
| 60 seconds plus the recording's length, first attempt and retry | 5 | Backend cases; mounted length case |
| A timeout keeps the clip and offers Retry | 5, 6 | E2e deadline case; mounted case |
| A stalled connection becomes a timeout in the browser | 6 | Mounted case |
| The clip is never stored | 1 to 6 | The clip is held in hook state only; no slice adds storage or a server write |
| Capture failures, over-limit review and cancellation behave as today | 1, 2 | Existing mounted and e2e voice specs stay green |
| Story notes and terminal dictation keep working | 1, 2 | Their existing voice specs stay green |

## Story obligations

### G1. Replacing and dropping a waiting clip is unproved
Reported: slice 2 — "Clearing the clip on a new recording or on cancel is implemented but unproved"
Story clause: "A new recording replaces the waiting clip."
Disposition: proved by slice 4: `mounted-instruction-voice-retry.spec.ts`, the replacing, newer-clip and cancelling cases

### G2. Retry after a settings trip at phone size is unobserved
Reported: slice 3 — "After a settings trip the draft takes focus. Whether Retry is still in view then at phone size was not observed"
Story clause: "visible without scrolling in the open dialog, including at phone size"
Disposition: proved by slice 4: `session-instruction-voice-provider-failures.spec.ts`, "at phone size a settings trip returns to the failure and its Retry in view"

### G3. Screens shorter than 664 px are unobserved
Reported: slice 3 — "On screens shorter than 664 px, for example with the keyboard open, the group may not fit whole."
Story clause: "visible without scrolling in the open dialog, including at phone size"
Disposition: no user cost "They see the failure where they are looking": the story's phone size is 390×664, and no field has focus when a dictated clip fails, so the keyboard is closed.

### G4. No upload longer than 300 seconds was run
Reported: slice 5 — "That Vite's own server is passed to the boundary was only read in `localBoundaryPlugin.ts`, and no upload longer than 300 s was run"
Story clause: "Each attempt, first or retried, is allowed 60 seconds plus the length of the recording to upload and transcribe."
Disposition: proved by slice 5: `session-instruction-voice-deadline.spec.ts` reads the raised limit from the server the boundary is installed with, and a scratch Vite dev server and preview server that mounted the boundary each reported 3,660,000 ms

### G5. The browser does not bound the declared length
Reported: slice 6 — "The server caps the declared length at 60 minutes, but the browser does not."
Story clause: "The browser stops waiting at the same limit"
Disposition: no user cost "gets the transcript from the recording they already made": the two limits differ only for a recording over 60 minutes, where the server's timeout message arrives first with Retry.

### G6. No stalled upload was run for its real minute
Reported: slice 6 — "No real wait of a minute or more, and no stalled real upload, was run in a browser."
Story clause: "so a stalled connection becomes a timeout failure with Retry"
Disposition: proved by slice 6: `mounted-instruction-voice-deadline.spec.ts` checks the browser's one long wait against the shared rule and runs that timer against a source that never answers

## Plan review

Refinement was not needed: six slices, each with one outcome and its own proof
loop, and no interim behavior. This review found no remaining slice-specific
concern.

## Execution complete

Product advice: no change. The delivered behavior keeps every promise of the
story, and the review found no correction. It answers a failure Terry reported,
an accepted exception to the near-future direction. The use on Terry's phone
stays to be seen after production serves it.
