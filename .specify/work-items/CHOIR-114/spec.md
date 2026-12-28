# Work-item specification

## Identity

- Jira key: [CHOIR-114](https://rubengarcia0510.atlassian.net/browse/CHOIR-114)
- Type: Subtask
- Parent: CHOIR-23 â€” Bloquear decisiones artÃ­sticas y definir restricciones
- Local ticket spec: none (`docs/tickets/CHOIR-114.md` is absent)
- Status and snapshot date: En curso, 2026-12-28

## Outcome

The Angular restriction flows have focused integration evidence for selection context, confirmed API results, errors, and stale responses. The frontend presents backend outcomes without duplicating backend rules or tests.

## Evidence and constraints

| Source                        | Verified fact or constraint                                                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jira                          | The 2026-12-28 refinement comment defines the scenarios and exclusions for this test-only ticket.                                                        |
| Dependencies                  | CHOIR-88, CHOIR-111, CHOIR-112, and CHOIR-113 are Finalizada.                                                                                            |
| Repository                    | Existing component specs cover most CRUD, state, error, and accessibility behavior. Add only identified gaps.                                            |
| Repository / backend contract | The frontend presents restriction resources and movement violations returned by the server. Do not recalculate proximity, mobility, or visibility rules. |
| Workflow                      | Create the feature branch from `develop` and target `develop`; the formerly documented `124-integradora` remote ref is gone.                             |

## Acceptance criteria

| ID    | Observable criterion                                                                                                                                                                                                                                                                         | Verification evidence                                                                                                                                                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | Selecting a formation passes its choir, concert, repertoire item, and formation context to proximity, mobility, and visibility flows. A late proximity response from a previously selected formation does not replace the current formation's data.                                          | Page test checks exact context calls for the selected formation; proximity component test resolves requests out of order and checks only current data renders.                                                 |
| AC-02 | Proximity create, edit, and delete UI state reflects server-confirmed results and preserves confirmed constraints when an operation fails.                                                                                                                                                   | Existing proximity component success and failure tests; verify no regression in focused suite.                                                                                                                 |
| AC-03 | Mobility and visibility management reflects server-confirmed results; rejected operations do not make local changes appear successful.                                                                                                                                                       | Existing physical constraints component success and failure tests; verify no regression in focused suite.                                                                                                      |
| AC-04 | Integrated flows represent loading, empty, success, and errors. Validation, permission, missing-resource, conflict, server, and network failures remain distinguishable where already supported; errors are exposed through accessible alerts and retry remains available for load failures. | Existing component state/error tests plus new 5xx cases that assert an alert and unchanged confirmed constraints.                                                                                              |
| AC-05 | A movement rejected with HTTP 409 shows backend detail/violations and restores the last confirmed positions without frontend rule evaluation.                                                                                                                                                | Existing `formation-drafts.integration.spec.ts` tests from CHOIR-113.                                                                                                                                          |
| AC-06 | Restriction flows do not mutate stage positions, position locks, or selected formation as a side effect. Restriction controls and messages remain identifiable without color alone.                                                                                                          | Page integration test updates mobility and asserts formation selection, confirmed stage coordinates, and lock state are unchanged; existing accessibility assertions cover named controls and semantic alerts. |
| AC-07 | The relevant frontend suite, architecture checks, and Angular build pass. Automated accessibility behavior is covered through semantic DOM assertions; the repository route audit is not required because this patch changes tests only and no product UI.                                   | Focused tests, `npm run test:ci`, `npm run test:architecture`, `npm run lint`, `npm run build`, and `git diff --check`; report local results separately from CI.                                               |

## In scope

- Add tests for page-to-restriction context propagation and proximity response isolation across a formation switch.
- Add missing 5xx error evidence for proximity and combined physical restriction components.
- Run and record focused and repository-required frontend checks.

## Out of scope

- Backend domain, persistence, authorization, or HTTP adapter contract tests (CHOIR-88 and existing adapter suites own these).
- Repeating already-covered proximity, mobility, visibility CRUD or movement 409 scenarios.
- Implementing frontend rule evaluation or changing production behavior, API contracts, or UI.
- Testing visibility evaluation over HTTP; that capability is not exposed by the backend contract documented for CHOIR-86.

## Dependencies and risks

- Dependencies CHOIR-88, CHOIR-111, CHOIR-112, and CHOIR-113 are complete.
- Keep the additions confined to tests unless a concrete regression is exposed by them.
- The historical docs target `124-integradora`, which is no longer available remotely; the user and Jira refinement explicitly establish `develop` for this work.

## Open questions / discrepancies

- None. The Jira refinement comment resolves the test scope, and no product behavior change is required.
