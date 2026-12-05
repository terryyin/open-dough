#!/usr/bin/env bash
# Evidence identities of the Git publication fixture families: the inputs that
# build and observe each family's fixtures. Sourced by
# git-publication-native-evidence.sh.
# shellcheck disable=SC2154 # source_dir comes from the sourcing runner.

# The publication identity plus the inputs that build and observe family $1's
# fixtures: each fixture entry and shell-launched module with its import
# closure in source_dir, the family's journey helpers and guidance, and the
# installer inputs. Generated project sources stay data inside their fixture
# module, which is hashed whole.
git_publication_fixture_family_identity() {
  git_publication_write_evidence_identity publication || return
  case $1 in
    startup)
      # The startup fixture entry materializes the queued trunk, and the
      # claim-race and resume cases run the startup command.
      native_import_closure_input_hash_lines \
        Distribution/evaluation/cases/git-publication/git-publication-native-startup-fixture.mjs \
        Distribution/src/skills/dough-execute-plan/scripts/execution-start.mjs || return
      ;;
    admission)
      # The admission fixture entry materializes the probed queued trunk, then
      # its journeys admit, prepare and draft through the admission helpers
      # and the startup operation.
      native_result_input_hash_lines \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission-closure.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission-correction.sh \
        Distribution/evaluation/cases/git-publication/git-publication-admission-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission-observe.mjs || return
      native_import_closure_input_hash_lines \
        Distribution/tests/skills/dough-execute-plan/workspace-publication-admission-fixtures.mjs \
        Distribution/src/skills/dough-execute-plan/scripts/execution-start.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-admission-observe.mjs || return
      ;;
    owned-context)
      # The owned-context fixture entry materializes the named trunk, then
      # its real writers keep only the retained worktree and advance the
      # origin; the journeys start, prepare and land through the skills.
      native_result_input_hash_lines \
        Distribution/evaluation/cases/git-publication/git-publication-native-owned-context.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-owned-context-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-startup-owned-context.sh \
        Distribution/evaluation/cases/git-publication/git-publication-owned-startup-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-preparation-land.sh \
        Distribution/evaluation/cases/git-publication/git-publication-preparation-land-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-push-log-observe.mjs \
        Distribution/evaluation/src/native-harness-observation.sh \
        Distribution/evaluation/src/native-harness-login-shell.sh \
        Distribution/evaluation/src/native-node-call-recorder.mjs \
        Distribution/src/skills/dough-execute-plan/SKILL.md \
        Distribution/src/skills/dough-story-refinement/references/preparation-assignment.md \
        Distribution/src/skills/dough-story-refinement/references/preparation-workspace.md || return
      git_publication_closing_input_hash_lines \
        Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-select.mjs \
        Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs \
        Distribution/src/skills/dough-story-refinement/scripts/preparation-assignment.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-owned-context-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-push-log-observe.mjs \
        Distribution/evaluation/src/native-node-call-recorder.mjs || return
      ;;
    one-shot)
      # The one-shot fixture entry materializes each journey's named trunk,
      # with queued B and its sibling B2 or the escalation product; the
      # journeys then start, deliver, refine and observe through the skills'
      # operations.
      native_result_input_hash_lines \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-result-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-fixture.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-unobserved.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-queued.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-queued-observe.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-escalation.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-escalation-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-escalation-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-retained.sh \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-review.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-review-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-refinement.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-refinement-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-refinement-observe.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-default-main.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-default-main-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-auto-land.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-blocked-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-established.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-established-verdict.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-refinement-auto-land.sh \
        Distribution/evaluation/cases/git-publication/git-publication-one-shot-refinement-auto-land-verdict.mjs \
        Distribution/src/skills/dough-story-refinement/references/preparation-disposition.md \
        Distribution/evaluation/cases/git-publication/git-publication-native-push-log-observe.mjs \
        Distribution/src/skills/dough-execute-plan/SKILL.md \
        Distribution/src/skills/dough-execute-plan/references/one-shot.md \
        Distribution/src/skills/dough-execute-plan/references/established-start.md \
        Distribution/src/skills/dough-story-refinement/SKILL.md \
        Distribution/src/skills/dough-story-refinement/references/one-shot-refinement.md || return
      native_import_closure_input_hash_lines \
        Distribution/src/skills/dough-execute-plan/scripts/execution-start.mjs \
        Distribution/src/skills/dough-execute-plan/scripts/execution-increment-delivery.mjs \
        Distribution/src/skills/dough-execute-plan/scripts/established-start.mjs \
        Distribution/src/skills/dough-story-refinement/scripts/preparation-assignment.mjs \
        Distribution/src/skills/dough-product-backlog/scripts/product-backlog.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-fixture.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-queued-observe.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-one-shot-refinement-observe.mjs \
        Distribution/evaluation/cases/git-publication/git-publication-native-push-log-observe.mjs || return
      ;;
    *) return 2 ;;
  esac
  git_publication_installer_input_hash_lines
}

# One input-hash line per input a fresh `install.sh --source source_dir` run
# reads from that working tree: the entry and the install, release-check,
# update-decision and hook-registration helpers it sources or runs, VERSION
# and CHANGELOG.md, and every payload file its payload inventory delivers,
# hook fragments included.
git_publication_installer_input_hash_lines() {
  local declared tracked input
  local -a payload installer_inputs=() installer_modules=()
  declared=$(
    # shellcheck source=Distribution/src/install/open-dough-release-version.sh
    # shellcheck disable=SC1091
    source "${source_dir}/Distribution/src/install/open-dough-release-version.sh" \
      && read_release_payload "${source_dir}"
  ) || return
  mapfile -t payload <<< "${declared}"
  # All tracked installer inputs are shipped with the fixture. Discover the
  # Node entry roots here too: a shell helper may invoke a new module directly.
  tracked=$(git -C "${source_dir}" ls-files -- Distribution/src/install) || return
  while IFS= read -r input; do
    case ${input} in
      '') ;;
      *.mjs) installer_modules+=("${input}") ;;
      *) installer_inputs+=("${input}") ;;
    esac
  done <<< "${tracked}"
  native_result_input_hash_lines \
    install.sh VERSION CHANGELOG.md \
    "${installer_inputs[@]}" || return
  if ((${#installer_modules[@]})); then
    native_import_closure_input_hash_lines "${installer_modules[@]}" || return
  fi
  native_result_input_hash_lines "${payload[@]/#/Distribution/src/skills/}"
}
