# CHOIR-176 refined specification

## Identity

- Jira: [CHOIR-176](https://rubengarcia0510.atlassian.net/browse/CHOIR-176)
- Type: Subtask of CHOIR-168
- Jira summary: “CHOIR-168.8 — Auditar arquitectura y validar la refactorización completa”
- Local Jira snapshot: none; Jira checked 2026-12-25.
- Source analysis: [`analysis.md`](./analysis.md)

## Outcome

Provide evidence that the CHOIR-168 frontend refactor follows its intended architecture and preserves existing behavior, correcting only violations found within that scope.

## Evidence and constraints

| Source                                 | Verified fact or constraint                                                                                                                                |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jira CHOIR-176                         | Requires architecture audit, correction of defects from prior refactor stages, complete tests/build, and no unrelated functional/backend contract changes. |
| Parent and merged PRs                  | CHOIR-176 belongs to CHOIR-168; PR #62 (CHOIR-174), #63 (CHOIR-175), and #64 (Spec Kit) are integrated into the assigned base.                             |
| Repository workflow and user direction | Use `feature/CHOIR-168-frontend-hexagonal` as base and PR target for this child ticket.                                                                    |
| Existing code                          | Three production auth pages contain inline Angular templates; two also contain inline styles, and all three are not in page-specific folders.              |
| Existing checks                        | `check-auth-boundaries.mjs` passes; a one-time production-import scan found no cycles. Add regression coverage for the Jira-wide audit criteria.           |

## Acceptance criteria

| ID    | Observable criterion                                                                                                                                                                                                                   | Verification evidence                                                                                                       |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | Production dependencies respect inward layer direction: domain does not depend on application/infrastructure/presentation; application does not depend on infrastructure/presentation; infrastructure does not depend on presentation. | Architecture checker and full production import graph. Composition-root bindings remain allowed.                            |
| AC-02 | The production TypeScript import graph has no cycles, and no feature imports another feature's private infrastructure.                                                                                                                 | Automated architecture check. Exclude specs and allow `app.config.ts` as the composition root.                              |
| AC-03 | Every production Angular page/component is organized in a page/component folder with an external template; component styles, when present, are external. No empty stylesheet is added where a component has no styles.                 | Architecture check and filesystem inspection. `app.ts` is the application shell exception; test-only fixtures are excluded. |
| AC-04 | No production component declares inline `template` or `styles`.                                                                                                                                                                        | AST/metadata-oriented architecture check. Spec-only inline host components remain allowed.                                  |
| AC-05 | Login, registration, and email-verification routes retain their URLs, behavior, labels, accessibility states, and existing tests after their files are moved and templates/styles extracted.                                           | Existing page tests plus route/build validation.                                                                            |
| AC-06 | Full unit tests, architecture checks, and production build pass; any environmental failure is explicitly recorded.                                                                                                                     | Exact command results recorded in `tasks.md`.                                                                               |
| AC-07 | No backend contract/behavior changes or unrelated functional changes are included.                                                                                                                                                     | Complete diff review; no backend files or API adapter behavior changes.                                                     |

## In scope

- Audit and regression checks for frontend dependency directions, cycles, private infrastructure imports, component metadata, and page/component organization.
- Move the three authentication pages into dedicated folders and externalize their current inline templates and styles without changing behavior.
- Focused updates to route imports, tests, and architecture checks required by those changes.

## Out of scope

- Backend changes, endpoint/DTO changes, authentication behavior changes, and unrelated feature work.
- E2E fixture provisioning or changes to local user data.
- Updating Jira statuses for CHOIR-168 or sibling subtasks.
- Empty CSS files or broad package/tooling changes.

## Dependencies and risks

- Keep the existing lazy route URLs and auth provider setup stable during file moves.
- New worktree has no `node_modules`; restore dependencies only if validation needs them.
- `angular.json` is modified in the user's separate existing checkout; do not copy or stage it.

## Open questions / discrepancies

- CHOIR-174 remains En curso in Jira despite merged PR #62. This is recorded as a Jira-state discrepancy, not an implementation blocker.
- Generic repository workflow mentions `124-integradora`; the user's explicit CHOIR-168 base instruction and the parent-child PR history take precedence for this ticket.
