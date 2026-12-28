# Implementation tasks

## Work item

- Jira key: [CHOIR-113](https://rubengarcia0510.atlassian.net/browse/CHOIR-113)
- Plan: `.specify/work-items/CHOIR-113/plan.md`

## Tasks

| ID   | Task                                                                                                                                                             | Depends on | Files / boundaries                              | Acceptance evidence                                                                                                            | Status  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------- |
| T-01 | Read Jira, related work, backend contract, repository instructions, and current frontend behavior; record discrepancies.                                         | —          | `analysis.md`                                   | Jira CHOIR-113 and CHOIR-87 completion evidence traced; stale frontend snapshot recorded.                                      | done    |
| T-02 | Refine Jira scope into observable criteria and define direct verification.                                                                                       | T-01       | `spec.md`                                       | AC-01…AC-05 cover structured rejection, state recovery, error separation, success, and stale responses.                        | done    |
| T-03 | Confirm `develop` base/target and establish isolated ticket branch/worktree.                                                                                     | T-02       | Git branch/worktree                             | `feature/CHOIR-113-rejected-movement-feedback` starts at current `origin/develop` `446fbf2`; `124-integradora` is unavailable. | done    |
| T-04 | Implement defensive CHOIR-87 rejection parsing, accessible violation feedback, affected singer cues, rollback to confirmed positions, and stale-response guards. | T-03       | Formations page, stage component, focused tests | AC-01…AC-05 covered without frontend constraint evaluation.                                                                    | done    |
| T-05 | Review complete ticket diff and resolve confirmed findings.                                                                                                      | T-04       | Ticket diff                                     | Read-only review found no blocking issues; focused tests pass.                                                                 | done    |
| T-06 | Run focused and repository checks in sequence and record exact results.                                                                                          | T-05       | Ticket files, `tasks.md`                        | Focused tests, full suite, architecture, lint/format, build, and diff checks recorded.                                         | done    |
| T-07 | Commit, push, and open PR against `develop`.                                                                                                                     | T-06       | Ticket branch / GitHub PR                       | Commit `2855bc5` is pushed; PR #70 is open against `develop`.                                                                  | done    |
| T-08 | Verify merged PR and move Jira to Done only when every gate passes.                                                                                              | T-07       | Jira / PR                                       | Jira transition is verified after PR merges into `develop`; otherwise report blocker and leave status unchanged.               | pending |

## Completion evidence

- Acceptance criteria verified: AC-01…AC-05 are covered by the structured 409 integration test, stage indicator test, malformed/other-error cases, save success assertions, and stale-version case.
- Tests and checks run sequentially: focused `npm.cmd run test -- --watch=false --include=src/app/formations/formation-drafts.integration.spec.ts --include=src/app/formations/formation-stage/formation-stage.component.spec.ts` (2 files, 36 tests passed); `npm.cmd run test:ci` (43 files, 295 tests passed); `npm.cmd run test:architecture` (passed); `npx.cmd prettier --check` on the four CHOIR-113 work-item documents (passed); `npm.cmd run build` (passed); `git diff --check` (passed).
- `npm.cmd run lint` failed because Prettier reported 253 files; many are unrelated repository files. No broad formatting-only rewrite was applied.
- Review findings resolved: no blocking findings in the complete ticket diff.
- Commit: `2855bc5` (`feat(CHOIR-113): show rejected formation moves`), pushed to `origin/feature/CHOIR-113-rejected-movement-feedback`.
- PR: [#70](https://github.com/rubengarcia0510/choir-platform-web/pull/70), open against `develop`; not merged.
- Jira status: unchanged (`Tareas por hacer`); Done remains blocked until the PR is merged and required checks pass.
