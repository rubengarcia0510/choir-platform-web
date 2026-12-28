# Implementation tasks

## Work item

- Jira key: [CHOIR-112](https://rubengarcia0510.atlassian.net/browse/CHOIR-112)
- Plan: `.specify/work-items/CHOIR-112/plan.md`

## Tasks

| ID   | Task                                                                                                                         | Depends on | Files / boundaries                                                              | Acceptance evidence                                                                                               | Status  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------- |
| T-01 | Read Jira, related issues/comments, repository instructions, frontend patterns, and backend contracts; record discrepancies. | —          | `analysis.md`                                                                   | Jira scope and API contract traced; branch/worktree status recorded.                                              | done    |
| T-02 | Refine observable requirements and map them to direct evidence.                                                              | T-01       | `spec.md`                                                                       | AC-01…AC-05 defined without adding backend semantics.                                                             | done    |
| T-03 | Resolve base branch/PR target and establish isolated worktree.                                                               | T-02       | Git branch/worktree                                                             | User selected `develop` base; PR #68 establishes `develop` as target; worktree is isolated from commit `6fd5c2f`. | done    |
| T-04 | Implement separate mobility and visibility models, ports, adapters, UI, and tests.                                           | T-03       | `src/app/formations/**`, `src/app/pages/formations/**`, `src/app/app.config.ts` | AC-01…AC-05 covered.                                                                                              | done    |
| T-05 | Review the complete diff and resolve confirmed findings.                                                                     | T-04       | Ticket diff                                                                     | No unresolved blocking findings.                                                                                  | done    |
| T-06 | Run required focused and repository checks; record evidence.                                                                 | T-05       | `tasks.md`                                                                      | Required checks pass and each criterion has evidence.                                                             | done    |
| T-07 | Verify merged PR and move Jira to Done only if all lifecycle gates pass.                                                     | T-06       | Jira / agreed PR target                                                         | Jira status is verified after an unambiguous Done transition.                                                     | pending |

## Completion evidence

- Acceptance criteria verified: mobility and visibility list, create, update, delete, formation selection, and API errors are covered by adapter and component specs.
- Tests and checks run sequentially: `npm.cmd run test:ci` (43 files, 291 tests passed); `npm.cmd run test:architecture` (passed); `npx.cmd prettier --check` on new ticket files (passed); `git diff --check` (passed); `npm.cmd run build` (passed).
- Repository-wide lint reports 227 pre-existing formatting failures; new ticket files pass Prettier.
- Review findings resolved: no blocking findings; diff includes the implementation, test-provider updates, and two test timeout adjustments needed for the full suite in this environment.
- Commit: `5ef28cc` (`feat(CHOIR-112): manage mobility and visibility constraints`), pushed to `origin/feature/CHOIR-112-mobility-visibility-constraints`.
- PR: [#69](https://github.com/rubengarcia0510/choir-platform-web/pull/69), open against `develop`; not merged.
- Jira status: `En curso` (In Progress), transitioned using the available Jira workflow transition.
