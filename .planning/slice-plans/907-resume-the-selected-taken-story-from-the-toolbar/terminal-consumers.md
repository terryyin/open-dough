# Consumers of the Taken terminal control

The removal probe used `2f9622d74` in this preparation worktree. It
temporarily omitted only the Open terminal control for each Taken card's
newest open record with terminal access. The probe passed that record's
host-qualified key from `StoryCardLaunches` through its session list to
`SessionEntry`. It left all records and other controls in place. The
temporary toolbar probe and removal probe ran separately, and both were
reverted.

## Discovery and reproduction

Trace the changed entry, control and page objects. Follow the matched
helpers to their callers. A launch begins on Backlog in some fixtures and
advances to Taken in others. Inspect the card the test actually waits for.

```sh
node .agents/skills/dough-execute-plan/scripts/consumer-trace.mjs \
  --checkout "$PWD" --base HEAD \
  --term 'Open terminal' --term 'session-primary-action' \
  --term 'openTerminalControl' --term 'openTerminalFromEntry' \
  --term 'startedSessionTerminal' --term 'openTerminal'
```

The removal probe selected 54 E2E files with the following direct
action patterns. It ran in the built Dashboard preview with the maintained
fake hosts and Git fixtures. Run the demonstrated consumers after moving
them. Recheck the consumer trace against the eventual production diff and
the active versions of both sibling toolbar stories.

```sh
rg -l -e 'openTerminalControl\(' -e 'tapTerminal\(' \
  -e 'openSessionTerminal\(' -e '\.openTerminal\(' \
  -e "name:\s*[\"']Open terminal" e2e -g '*.spec.ts' |
  sort |
  xargs caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
    -u FORCE_COLOR -u NO_COLOR npm run test:e2e -- --workers=4 --reporter=line
```

## Mounted readers to run in slice 4

The scratch removal caused 13 expected failures in these mounted readers,
at the nested control or a helper waiting to use it. The same six files
passed all 16 cases after restoration. Preserve the asserted effect of
each journey when replacing its opening step.

| Consumer | Why it was reached | Observation to keep |
| --- | --- | --- |
| `navigation/board-paging-side-panel.spec.ts` | Opens the running Taken story inside its column | Real split, paging, keyboard handoff, close/reopen, and the same terminal record through resize and a separate launch |
| `navigation/side-panel-width.spec.ts`, `side-panel-width-covering.spec.ts`, `side-panel-width-kept.spec.ts` | Shared width page opens the Taken entry and waits for the panel | Real keyboard and pointer resizing, cover, kept/restored width, and return to the opener or the existing fallback where appropriate |
| `navigation/recent-stories.spec.ts` | Opens the terminal to select its Taken story for the first time | Use the sidebar session to keep the independent Side panel selection assertion and history order |
| `stories/story-card-scan-emphasis.spec.ts` | The mount waits for a control in the current session before checking facts, scan order and focus | Wait for the actual session entry. Keep its prominence, fit, facts and remaining control order on the card |

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- \
  '(navigation/(board-paging-side-panel|recent-stories|side-panel-width(-covering|-kept)?)|stories/story-card-scan-emphasis)\.spec\.ts$' --reporter=line
```

The compact session-entry, launch-detail, Recently done, and
terminal-done mounted cases that passed the probe keep exercising their
own access or facts. The row's kept launch and Follow up readers are listed
under their own slices in the plan.

## E2E readers to run in slices 1–4

The direct-action selection ran 105 cases. It produced 71 passes and 34
failures. A second selection ran 17 cases from 12 additional specs whose
calls enter through `startedSessionTerminal`, `startAdHocAndClose`, or
`openTerminalFromEntry`. It produced 12 passes and five failures. Across
the selections, 38 cases reached a missing Open terminal lookup on the
Taken card. One launch timed out before the terminal lookup, as described
below.

Replay the following readers as the slices switch their respective
openers. Keep their existing contexts and assertions, including
host-qualified session identity when the card contains multiple sessions.

| Slice | Consumer files under `e2e/` | Proof to retain |
| --- | --- | --- |
| 1–2 | `launches/agent-launch-ad-hoc.spec.ts`, `agent-launch-ad-hoc-codex.spec.ts`, `agent-launch-ad-hoc-cursor.spec.ts`, `agent-launch-ad-hoc-instructed.spec.ts`, `agent-launch-start-session-isolated.spec.ts`, and `agent-launch-start-session-touch.spec.ts` | Started subject, actual host, recorded workspace, preserved report, and first input or attachment. Move their shared current-Taken opener. |
| 1–2 | `launches/agent-launch-cursor-model.spec.ts`, `cursor-startup-trust.spec.ts`, `terminals/agent-terminal-cursor-launch-page.spec.ts`, and `agent-launch-ad-hoc-terminal.spec.ts` | Host-scoped model and trust, first input, attachment, and the original keyboard and session outcome across startup. A launch already showing its terminal still observes its original opener and handoff. |
| 3–4 | `review/story-card-review-intent.spec.ts`, `navigation/side-panel-terminal-continuity.spec.ts`, `terminals/agent-terminal.spec.ts`, and `agent-terminal-theme.spec.ts` | Same underlying attachment through view, layout, theme and Close, the reviewed story and files, and existing return focus. Continuity keeps its direct older-entry case if the fixture actually uses Backlog or Done. |
| 3–4 | `sessions/agent-completion-cursor.spec.ts`, `agent-completion-execution.spec.ts`, `agent-launch-ad-hoc-sessions.spec.ts`, `agent-launch-done-question-follows.spec.ts`, `agent-launch-story-card-sessions.spec.ts`, `agent-session-cursor-stop.spec.ts`, and `agent-terminal-done-report.spec.ts` | The same session's observed completion, report, Stop, or Done lifecycle, plus story membership and session listing. Swap only the opening step or an access-presence assertion that points at the moved control. |
| 3–4 | `sessions/cursor-runner-replacement.spec.ts`, `cursor-session-scope-continuation.spec.ts`, `terminals/agent-terminal-cursor-page.spec.ts`, and `agent-terminal-cursor-trust-page.spec.ts` | The same recorded scope, exact resumed conversation, trust rendition and one attachment, using a session-keyed entry or sidebar path for explicitly named sessions. |
| 3–4 | `stories/recently-done-progressive-navigation.spec.ts` and `recently-done-progressive-state.spec.ts` | Panel stays on its own session, its Done mark preserves the intended reveal range, and focus returns to the story from split and covering layouts. |

The passing probe cases include direct access on Backlog and retained Done,
the alternate final report for a missing workspace, Backlog refinement
launches, independent sidebar selection, and attachment continuity in a
fixture that did not use the removed control. Those are preserved
boundaries. A reference in a fixture, support reader or historical record
does not itself indicate that the Removed terminal control is reached.
Revisit it when its caller actually reads a Taken card's current entry.

### Launch synchronization in the installed terminal journey

The restored source passed seven of eight representative E2E cases in the
two-worker run. The failing `terminals/agent-terminal.spec.ts` stopped
at its first five-second Sessions count, before any Open terminal lookup.
The trace showed a successful launch acceptance followed by an outstanding
attempt-change GET at teardown. The same test had reached the absent
control in the earlier six-file removal probe. It passed in 18.8 seconds
after restoration with one worker and the other owned runs finished.
Treat its acceptance-to-listing synchronization as part of slice 3.
Use the existing accepted-attempt and settlement observation before the
card assertion, as the kept-start journey does. Keep its complete
two-session, detach, reopen, and Done assertions, and verify it in the
focused E2E selection. Follow the same failure policy as the plan.
