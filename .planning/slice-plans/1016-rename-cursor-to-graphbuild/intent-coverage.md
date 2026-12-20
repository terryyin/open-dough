## Dough Intent Coverage — Caught

**Verdict: Caught.** The maintained heading assertion failed because the mounted startup-recovery heading named the host Grok Build. The claim is limited to that heading for an ad hoc session whose host id is `cursor`.

**Next proof action:** Keep the existing heading assertion. This check does not indicate a stronger assertion or another journey for the path it exercised. That is not a new repair decision. Slice 1 of `.planning/slice-plans/1016-rename-cursor-to-graphbuild/PLAN.md` already records this command as the proof that the heading requires the literal GraphBuild.

**Story and revision:** SEED-486#rename-cursor-to-graphbuild, section "Rename Cursor to GraphBuild" in `.planning/seeds/SEED-486-rename-cursor-to-graphbuild.md`. Checked revision `7d811036cc4704c9559dc09698c3edc156707e4b`. Plan `.planning/slice-plans/1016-rename-cursor-to-graphbuild/PLAN.md`.

**Promise checked:** An explanation that names the host whose id is `cursor`, and an expectation whose subject is that communicated name, require GraphBuild. The path exercised here is the startup-recovery heading. `StartupRecovery` renders `{subject} · {named} in {hostName(request.host)}`, and `hostName` reads `hostDescriptions.cursor.name`. For this ad hoc cursor session the heading is "Ad hoc session · session start in GraphBuild". The selected expectation's subject is that heading and requires the literal GraphBuild.

**Fault:** In an isolated detached scratch checkout of that revision, changed only `dashboard/src/hostDescription.ts` line 44 from `const cursorName = "GraphBuild"` to `const cursorName = "Grok Build"`. Fixtures and assertions were left unchanged. The suggested fault held, so it was not revised. The startup-recovery check exercises that constant, so the effort-refusal spec was not run.

**Checkout:** Detached worktree at the revision, with dependencies copied from the execution worktree and not written back. Pre-probe state was a clean porcelain and `dashboard/src/hostDescription.ts` SHA-256 `2e02ccb4bcf35534ddecef18e03fb10a284adc6e2260732865d86f079039c9ec`. The execution worktree was not edited. An exit trap restored the file after the faulted run. The faulted run left an untracked `.vitest/` failure screenshot; that directory was removed before the restored run. After restoration the SHA-256 matched, `git diff` was empty, and porcelain was clean. The scratch checkout was then removed.

**Maintained check:** `dashboard/frontend-tests/launches/startup-recovery.spec.ts`, "Cursor recovery offers Recheck and Continue without another host's native-check advice". The catching assertion is `toBeVisible()` at line 101 on the heading named "Ad hoc session · session start in GraphBuild" (locator at lines 95–100). Fixture: `makeMe.anAcceptedAttempt.adHoc({ host: "cursor" })`, mounted through the real recovery view. Command, same for baseline, fault, and restoration:

```sh
npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/frontend.vitest.config.mts dashboard/frontend-tests/launches/startup-recovery.spec.ts -t "Cursor recovery offers Recheck"
```

The plan's recorded proof wraps that vitest invocation with `caffeinate -s -i`. The file, filter, and assertion are the suggested check.

**Runs:** Baseline exit 0: 1 passed, 3 skipped, Vitest duration 1.63s. Fault exit 1: 1 failed, 3 skipped, Vitest duration 16.59s. Restored exit 0: 1 passed, 3 skipped, Vitest duration 1.76s. Vitest 5.1.2.

**Reach and wrong behavior:** During the fault, importing `hostDescription("cursor").name` returned `Grok Build`. The failed browser assertion's ARIA tree showed `heading "Ad hoc session · session start in Grok Build"` and the `<h3>` text "Ad hoc session · session start in Grok Build". The locator still required "Ad hoc session · session start in GraphBuild", and `toBeVisible()` timed out. The reconciliation paragraph did not name the host. Other explanations that also call `hostName("cursor")` were not part of this run.

- **Test runtime.** 19.98 s (measured), the sum of Vitest's reported Duration for the three runs of this command: baseline 1.63 s, fault 16.59 s, restored 1.76 s. The faulted duration includes the assertion waiting about 15 s. Lint ran as the command prefix and did not report a separate duration.
- **Human effort.** Unavailable. No separate human-effort measurement was taken for this check.
- **Agent effort.** Unavailable. No separate agent-effort figure was supplied for this invocation.


- **Invocation-to-report elapsed.** 674815 ms (measured), from 1797754202444 to 1797754877259 in Unix epoch ms. The end clock was sampled after writing the prepared report body.

Checked revision `7d811036cc4704c9559dc09698c3edc156707e4b`. Verdict: Caught. No follow-up.
