---
id: SEED-503
status: active
planted: 2026-12-31
planted_during: Terry reported losing a recording when voice input failed in Start session
trigger_when: selected from the product backlog
scope: epic
---

# SEED-503 — Recover voice input after transcription fails

<a id="retry-voice-transcription"></a>

### Retry transcription without recording again

**Identity:** SEED-503#retry-voice-transcription
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1029-retry-transcription-without-recording-again/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"b2e0e326b3a5d29046358c1a117fcc10de3ee4f80f2c5f9b38a701a53ec8b4e8","plan":"082ac4543538a5a3b83a80cf8803be0b9576d54799d213527760f9ea7814a6a0"}}
```

**Goal:** A developer who dictates an instruction in Start session, most
often from a phone on a weak connection, gets the transcript from the
recording they already made when its upload or transcription fails. They see
the failure where they are looking and retry without speaking again, so voice
input is dependable away from the desk.

**Baseline** (observed 2026-12-31 on production revision `496bf2d57`):

- The phone proxy's error log holds five failed transcription uploads from
  2026-12-20 to 2026-12-31. Each broke off before the whole clip arrived, 13
  to 47 seconds in, for clips of 170 to 490 KB. None reached the
  [dashboard's 60-second deadline](../../dashboard/server/instructionTranscriptionBoundary.ts).
- In Start session at 390×664, the message for a failed upload renders below
  the visible part of the dialog body, covered by the dialog's footer, so the
  dialog shows no sign of the failure. At 1280×800 it is visible. This is the
  error Terry reported as appearing behind the dialog.
- The dialog discards the clip on every failure, leaving Record as the only
  way forward.

**Scope**

Required behavior:

- When Stop recording completes a clip, the dialog keeps it until its
  transcript joins the draft, a new recording replaces it, or the dialog
  closes. A trip to OpenAI settings from the dialog keeps the clip as it keeps
  the draft.
- Every failure after that point shows its message and a Retry action
  together, visible without scrolling in the open dialog, including at phone
  size. This covers an upload that breaks off, a timeout, a refusal by the
  service, a missing or refused API key, a usage limit, and an empty
  transcript. A line beside Retry says the recording is kept.
- Retry sends the same clip without opening the microphone and shows
  Transcribing… while it runs. One attempt runs at a time.
- Another failure leaves the clip, the draft, and Retry available, for any
  number of attempts.
- On success, the transcript is added once to the current draft, after any
  text typed since the failure, for review before Start. The message and Retry
  go away. A transcript that does not fit uses the existing transcript review.
- While a failed clip waits, the draft stays editable, Start stays available,
  and Record stays available. A new recording replaces the waiting clip.
- Each attempt, first or retried, is allowed 60 seconds plus the length of the
  recording to upload and transcribe. The browser stops waiting at the same
  limit, so a stalled connection becomes a timeout failure with Retry.

Required restriction:

- The clip stays in the open page's memory. It is never written to browser
  storage or kept by the dashboard server, because a spoken instruction can
  hold private content and only reviewed text takes the launch path.

Scope limits:

- Closing or cancelling the dialog, Start, and reloading the page drop the
  clip with the draft. Cancel during an attempt still closes the dialog.
- The other dialogs that share these dictation controls behave the same as a
  consequence. This story proves Start session only.
- Dictation into a session terminal keeps its current failure handling.
- Retry is always the developer's action. Uploads are not resumed or split.

**Key examples**

- **Phone upload breaks off.** At 390×664 the draft reads "Keep this work
  local". The developer records, stops, and the upload connection breaks. The
  failure message and Retry show in the visible part of the dialog, the draft
  is unchanged, and the microphone is released. They tap Retry and the service
  answers "Do not implement yet". The microphone is not opened, the same clip
  is sent, the draft reads "Keep this work local", a blank line, then "Do not
  implement yet", and the message and Retry are gone.
- **Repeated failure.** Retry meets the usage limit. The usage-limit message
  and Retry show. A third attempt succeeds and the transcript is added once.
- **Editing while the clip waits.** After a failure the developer types
  "First check the tests" and taps Retry. The transcript follows the typed
  text.
- **Missing API key.** The attempt fails because no key is configured. Open
  OpenAI settings and Retry both show. The developer saves a key and returns
  to the same draft and clip. Retry succeeds.
- **Longer recording.** A 3-minute recording whose upload and transcription
  take 2 minutes succeeds on its first attempt, where today it fails at 60
  seconds.
- **Stalled connection.** A 30-second recording is sent and no answer comes.
  After 90 seconds the timeout message and Retry show, with the clip and draft
  kept.
- **Recording again.** With a failed clip waiting, the developer records a
  new clip that transcribes. Only the new transcript is added and Retry is
  gone.
- **Closing.** With a failed clip waiting, the developer cancels and opens
  Start session again. The draft is empty and no Retry shows.
