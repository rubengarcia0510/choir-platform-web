# Implementation plan

## Work item

- Jira key: [CHOIR-113](https://rubengarcia0510.atlassian.net/browse/CHOIR-113)
- Spec: `.specify/work-items/CHOIR-113/spec.md`
- Base branch: `develop` (`origin/develop` at `446fbf2d76fd97d22c9631355c1abd4bd6fdb866`)
- PR target: `develop`

## Current behavior and boundaries

`FormationsPage.savePositions()` serializes the stage's local positions through `SaveFormationPositionsUseCase` and `FormationsHttpAdapter`. On any rejection it currently shows a generic string, leaves rejected local coordinates displayed, and sets no structured error details. `selectedDraft` remains the last backend-confirmed draft and `applyDraftPositions()` already maps that draft into stage state. `FormationStageComponent` renders the affected singer buttons and already has a proximity-constraint highlight input. Backend CHOIR-87 guarantees a transactional HTTP 409 `ProblemDetail` with `detail` and `violations` entries using `code`, `message`, and optional identifiers/reason.

## Chosen approach

Add a defensive, text-only parser/presenter at the frontend save-error boundary. Keep backend rule evaluation in CHOIR-87. Store structured violation view data only for compatible 409 responses; render general and per-violation messages accessibly. Derive affected singer IDs from returned IDs, pass them to the existing stage, and provide a non-color-only indicator. On any HTTP 409, restore the draft captured when the request started because the transaction rejects before persistence; malformed 409 payloads get a generic conflict message without fabricated violations. Other failures use contextual fallback messages and do not masquerade as constraint violations. Ignore results after choir/concert/repertoire/formation or draft-version changes.

## Ordered implementation steps

| Step | Change and expected result                                                                                                                                                       | Verification                                                                                                |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1    | Define defensive parsing/presentation for HTTP 409 ProblemDetail and violation entries from CHOIR-87, tolerating optional fields and unknown codes.                              | Focused helper/page tests for valid, incomplete, and malformed payloads.                                    |
| 2    | Show structured rejection detail and messages, derive affected singer IDs, and mark those stage people accessibly without color-only feedback.                                   | Formation page and stage component tests for multiple affected singers and accessible cues.                 |
| 3    | Restore the request's last confirmed draft on HTTP 409 and guard responses by selection and draft version; preserve existing success updates and clear stale rejection feedback. | Page integration tests for rollback, stale response, retry/edit clearing, and success.                      |
| 4    | Review complete diff and correct confirmed issues; record criterion evidence and sequential repository checks.                                                                   | Read-only diff review; focused tests, full suite, architecture, lint/format, build, and `git diff --check`. |

## Risks and mitigations

- Backend and frontend CHOIR-87 docs disagree. Match the current backend `FormationConstraintViolationPresenter` and Jira completion record; keep parser tolerant of absent optional fields.
- A stale response could affect a different draft in the same formation. Capture `draftVersionId` and guard all state changes.
- A 409 must not leave the rejected positions visible as confirmed. Restore the captured draft after both structured and malformed 409 responses.
- The full repository Prettier check may expose baseline failures. Record results without broad formatting-only changes.

## Validation plan

Run commands sequentially, focused checks first:

1. `npm.cmd run test -- --watch=false --include=src/app/formations/formation-drafts.integration.spec.ts --include=src/app/formations/formation-stage/formation-stage.component.spec.ts`
2. `npm.cmd run test:ci`
3. `npm.cmd run test:architecture`
4. `npm.cmd run lint`
5. `npm.cmd run build`
6. `git diff --check`

## Exit gates

- [ ] All acceptance criteria are mapped to implementation and evidence.
- [ ] Review has no unresolved blocking findings.
- [ ] Required validations pass or failures/limitations are recorded.
- [ ] PR is merged into `develop` before Jira is moved to Done, as required by the repository workflow.
