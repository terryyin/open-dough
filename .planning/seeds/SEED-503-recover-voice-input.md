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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer who stops recording an instruction in Start session can recover
from a failed upload or transcription without repeating what they said.
Terry reported that the error appeared behind the dialog and the recording
was gone.

Keep the completed audio in the browser with the draft. Show the failure
and a visible Retry action together inside the open dialog, including on a
phone. Retry sends the same clip without reopening the microphone. Another
failure leaves the clip and draft available for another attempt. On success,
add the transcript once to the current draft for review before Start.

The [dashboard's 60-second deadline](../../dashboard/server/instructionTranscriptionBoundary.ts)
currently covers both receiving the recording and calling the transcription
service. Increase the upload timeout with the duration of the recording
so longer clips get more time to upload, both on the first attempt and on
retry. A timeout leaves the clip and draft available to retry.

<a id="use-ios-for-a-failed-transcription"></a>

### Use iOS speech recognition for a failed transcription

**Identity:** SEED-503#use-ios-for-a-failed-transcription
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

After the usual service fails, a developer on iOS can choose to transcribe
the [retained recording](#retry-voice-transcription) with iOS speech
recognition. Use the system defaults with no language, model or provider
settings. Add the result to the same editable draft. If iOS recognition is
unavailable or fails, keep the recording and the usual Retry action.

During refinement, verify that iOS can transcribe the original clip without
asking the developer to speak again. Safari supports [live speech recognition](https://webkit.org/blog/11648/new-webkit-features-in-safari-14-1/),
but [iOS Safari lacks support for supplying an audio track](https://caniuse.com/mdn-api_speechrecognition_start_audiotrack).
Opening the microphone again would leave the original recording untranscribed.
