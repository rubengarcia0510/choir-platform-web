# Work-item specification

## Identity

- Jira key: [CHOIR-112](https://rubengarcia0510.atlassian.net/browse/CHOIR-112)
- Type: Subtask
- Parent: [CHOIR-23](https://rubengarcia0510.atlassian.net/browse/CHOIR-23)
- Local ticket spec: none; related snapshot is `docs/tickets/CHOIR-86.md`.
- Status and snapshot date: `Tareas por hacer`, checked 2026-12-27.

## Outcome

From the selected formation in Angular, an authorized director can consult and manage the mobility and visibility restriction types supported by the backend, understand what each option represents, and see only values confirmed by the server.

## Evidence and constraints

| Source                                  | Verified fact or constraint                                                                                                                                                         |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jira CHOIR-112                          | Covers structured mobility/visibility constraints, CRUD through CHOIR-86 contracts, meaningful option explanations, loading/saving/error states, and no frontend domain validation. |
| Jira CHOIR-23                           | Restrictions are visible/editable by the director as part of formation editing.                                                                                                     |
| Jira CHOIR-86                           | Backend dependency is final; mobility/visibility are distinct; do not guess missing visibility data.                                                                                |
| Backend controllers in `choir-platform` | Mobility uses `/constraints/physical` with `/mobility`; visibility uses `/visibility-constraints`; both provide GET/POST/PUT/DELETE with the DTOs in `analysis.md`.                 |
| Repository                              | Angular 22, standalone components, feature folders, domain/application-port/HTTP-adapter boundaries, Vitest, and `withCredentials` for authenticated HTTP.                          |
| Repository branching docs               | Ticket base/PR target is not safely resolved; see the blocker in `analysis.md`.                                                                                                     |

## Acceptance criteria

| ID    | Observable criterion                                                                                                                                                                                                                                                                                                     | Verification evidence                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | When a formation is selected, the UI loads and displays active mobility constraints and all backend-returned visibility constraints with their real singers and persisted active state.                                                                                                                                  | Component/page test with multiple constraints; adapter GET tests for both exact routes and DTO mappings.                                      |
| AC-02 | An authorized director can create, edit, and delete the supported restriction types using backend contracts; visibility active state can be changed, and successful responses are reflected in the UI. Mobility editing preserves the active value returned by the backend because its GET contract omits inactive rows. | Component interaction tests plus adapter POST/PUT/DELETE tests asserting URLs, bodies, credentials, and mapped server responses.              |
| AC-03 | Loading, empty, saving, success, and error states are understandable and accessible; authorization, invalid input, missing resource, conflict, and connection failures are contextualized, and failed changes do not appear persisted.                                                                                   | Component tests for each visible state and representative 400/403/404/409/network failures; verify list remains backend-confirmed on failure. |
| AC-04 | The UI explains the meaning of the supported mobility and visibility options without offering arbitrary text rules or implementing domain/geometric validation.                                                                                                                                                          | Rendered copy/control tests and code review confirming values are typed and no client evaluator/validator is added.                           |
| AC-05 | Restriction data and UI are isolated to the selected formation; late responses from a previous formation cannot overwrite the current one.                                                                                                                                                                               | Component/page context-switch test with delayed responses.                                                                                    |

## In scope

- Separate mobility and visibility domain types and application ports.
- HTTP adapters and DTO mapping for the verified CHOIR-86 API contracts.
- Edit returned mobility regions and visibility active state; do not expose a mobility active toggle because inactive mobility rows cannot be listed by its GET contract.
- Selected-formation UI for listing and creating/updating/deleting restrictions, with meaningful labels and accessible feedback.
- Focused adapter, component, and page integration tests.

## Out of scope

- Geometry calculations, mobility/visibility enforcement, or domain validation in Angular.
- Arbitrary free-text rules, new backend endpoints, or changes to backend semantics.
- Proximity constraints, position locking, or movement rejection feedback (separate tickets).
- Backend tests or backend code changes.

## Dependencies and risks

- Depends on backend CHOIR-86 (`Finalizada`).
- Blocks CHOIR-114 frontend integration testing.
- The user selected `develop` as the base and delegated target selection. PR #68 for prerequisite CHOIR-111 was merged into `develop`, so this ticket also targets `develop`.

## Open questions / discrepancies

- Repository documents conflict about feature targets and `124-integradora` is unavailable. For this ticket, the user chose `develop` as base and the PR #68 precedent establishes `develop` as target.
- The old CHOIR-86 frontend snapshot is stale for visibility route and update operations; use current backend controllers as the contract evidence.
