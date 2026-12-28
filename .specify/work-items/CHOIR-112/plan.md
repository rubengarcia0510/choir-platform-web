# Implementation plan

## Work item

- Jira key: [CHOIR-112](https://rubengarcia0510.atlassian.net/browse/CHOIR-112)
- Spec: `.specify/work-items/CHOIR-112/spec.md`
- Base branch: `develop` (`6fd5c2f`).
- PR target: `develop`, following merged CHOIR-111 PR [#68](https://github.com/rubengarcia0510/choir-platform-web/pull/68).

## Current behavior and boundaries

`FormationsPage` owns selected formation context and provides real formation/roster singers. CHOIR-111 proximity constraints show the repository pattern for the selected-formation UI, API adapter, `withCredentials`, and contextual HTTP errors. Mobility and visibility need separate domain types and ports because their contracts differ. HTTP DTOs and routes must match the current backend controllers documented in `analysis.md`; presentation code must not import HTTP infrastructure or calculate domain rules.

## Chosen approach

An isolated `feature/CHOIR-112-mobility-visibility-constraints` worktree now exists from `develop`. Add separate mobility and visibility models, ports, DTOs, mappers, and HTTP adapters. Add focused accessible controls to the selected formation workflow, update confirmed state only from server responses, and ignore responses for stale formation context. Add focused adapter/component/page tests.

## Ordered implementation steps

| Step | Change and expected result                                                                                           | Verification                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1    | Establish an isolated CHOIR-112 worktree from `develop`.                                                             | Confirm branch ancestry, clean worktree, and target `develop` based on PR #68 precedent.            |
| 2    | Add mobility and visibility domain/application contracts plus HTTP DTOs, mappers, adapters, and app-config bindings. | Adapter tests assert GET/POST/PUT/DELETE routes, request bodies, credentials, and response mapping. |
| 3    | Add selected-formation mobility/visibility controls and accessible loading/empty/saving/error feedback.              | Component tests cover display, edit/CRUD, failure feedback, and context changes.                    |
| 4    | Integrate the UI in `FormationsPage` while preserving its selection context.                                         | Page integration tests verify selected formation ids and actual singer options.                     |
| 5    | Review the complete ticket diff and fix confirmed findings.                                                          | Read-only review against all ACs and the approved base.                                             |
| 6    | Run focused tests, repository-required checks, and inspect `git diff --check`.                                       | Record exact commands/results in `tasks.md`; map evidence to AC-01…AC-05.                           |

## Risks and mitigations

- Repository workflow documents conflict and `124-integradora` is unavailable. The user selected `develop` as base, and merged CHOIR-111 PR #68 provides a concrete `develop` target precedent.
- The old `docs/tickets/CHOIR-86.md` contract is incomplete. Use the current backend controller contracts and add tests for exact paths and DTO fields.
- Concurrent formation changes can make responses stale. Bind requests/results to the complete selected formation context and test delayed responses.

## Validation plan

Run focused HTTP adapter tests, component tests, and the formation page integration tests first. Then run `npx ng test --watch=false`, `npx ng build`, the repository architecture check (`node tools/check-frontend-architecture.mjs`), and `git diff --check`. Record any failures or skips explicitly.

## Exit gates

- [ ] All acceptance criteria have direct evidence.
- [ ] Review has no unresolved blocking findings.
- [ ] Required validations pass.
- [ ] PR is merged into the agreed target before Jira is moved to Done.
