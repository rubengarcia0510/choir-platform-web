# Work-item specification

## Identity

- Jira key and URL: [CHOIR-113](https://rubengarcia0510.atlassian.net/browse/CHOIR-113)
- Type: subtask
- Parent: CHOIR-23
- Local ticket spec: no CHOIR-113 file; the related CHOIR-87 frontend snapshot is stale about the merged backend error shape.
- Status and snapshot date: Tareas por hacer, 2026-12-27

## Outcome

When the backend rejects a manual position save because of a formation constraint, the director can identify the reason and affected singers, correct the draft, and see the last confirmed positions until a later save succeeds. Other failures remain understandable without being misreported as constraint violations.

## Evidence and constraints

| Source                                     | Verified fact or constraint                                                                                                                                                                                                                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jira CHOIR-113                             | Backend validation results must be shown; rejected movements must not look persisted; unexpected errors are distinct; tests cover rejection, state recovery, and success.                                                                                             |
| Jira CHOIR-87 and completion comment       | Backend dependency is done; PUT rejects violations transactionally with HTTP 409 and a structured `violations` collection.                                                                                                                                            |
| Backend implementation and ticket snapshot | ProblemDetail has `detail`; violations use `code`, readable `message`, optional IDs (`constraintId`, `singerId`, `singerOneId`, `singerTwoId`, `positionId`) and optional `reason`. Known codes are locked-position, proximity, mobility, and mobility-not-evaluable. |
| Frontend repository                        | `FormationsPage.savePositions()` currently shows one generic message for every error and leaves local positions on screen. The selected draft contains the last backend-confirmed positions.                                                                          |
| Repository workflow                        | `124-integradora` is absent from fetched origin. The user selected `develop` for CHOIR-112 in this frontend sequence; CHOIR-112 PR #69 is merged into `develop`. CHOIR-113 uses `develop` as base and PR target.                                                      |

## Acceptance criteria

| ID    | Observable criterion                                                                                                                                                                                                                                                                   | Verification evidence                                                                                             |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| AC-01 | For a structured HTTP 409 constraint rejection, the editor shows the backend's general detail and readable violation messages, plus an accessible indication of the affected singers identified by the response. Unknown codes or optional/missing identifiers do not break rendering. | Formations page and stage component tests with multiple structured violations, optional fields, and unknown code. |
| AC-02 | After a structured functional rejection, the stage displays the position set from the last backend-confirmed draft, not the rejected coordinates; no save-success state is shown.                                                                                                      | Page integration test asserts recovered stage coordinates and error state after a rejected PUT.                   |
| AC-03 | A malformed/unstructured rejection and other HTTP, authorization, network, or server failures show contextual fallback feedback and are not presented as structured constraint violations.                                                                                             | Page tests for malformed 409, 400, 403, network, and server errors.                                               |
| AC-04 | A successful save continues to replace the selected draft and stage positions with the backend response, and clears prior rejection feedback.                                                                                                                                          | Existing and updated successful-save page tests.                                                                  |
| AC-05 | A delayed save response for another selection or draft version does not change the current draft, positions, error, highlight, or success state.                                                                                                                                       | Page integration test for stale formation/version response.                                                       |

## In scope

- Parse and present the implemented CHOIR-87 HTTP 409 ProblemDetail contract.
- Show backend-readable messages and accessible, non-color-only affected-singer cues.
- Restore backend-confirmed draft positions after a compatible functional 409.
- Distinguish structured constraint rejection from generic/malformed errors and preserve successful save behavior.
- Clear transient violation feedback when a new save/edit or formation context begins.

## Out of scope

- Angular-side validation or geometry calculations.
- New or changed backend endpoints, payloads, or rule semantics.
- Automatic retries or saving during drag operations.
- Visibility violations, which CHOIR-87 backend explicitly excludes.
- Changes to the CHOIR-87 backend or the scope of CHOIR-114's broader test task.

## Dependencies and risks

- CHOIR-87 backend is Finalizada and provides the response contract needed by this UI.
- The local frontend CHOIR-87 documentation is an older proposal; implementation follows the current backend and Jira completion evidence.
- Error rendering must tolerate optional IDs, optional `reason`, and unrecognized violation codes without trusting arbitrary values as template markup.
- Restoring the captured selected draft is valid after a structured 409 because backend validation occurs before writes within the transaction. Guard callbacks by both selection and draft version.

## Open questions / discrepancies

None remain. `analysis.md` records the stale local snapshot and branch-workflow discrepancy with its resolution.
