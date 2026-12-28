# Work-item analysis

## Identity and sources

- Jira key and URL: [CHOIR-113](https://rubengarcia0510.atlassian.net/browse/CHOIR-113)
- Work-item type / parent: Subtask / CHOIR-23 (`Bloquear decisiones artísticas y definir restricciones`)
- Jira status and last checked: Tareas por hacer / 2026-12-27
- Local ticket specification: No `docs/tickets/CHOIR-113.md`; related frontend snapshot `docs/tickets/CHOIR-87.md` is stale for the implemented backend contract.
- Repository branch and worktree: detached worktree at `origin/develop` (`446fbf2d76fd97d22c9631355c1abd4bd6fdb866`), created for isolation.
- Jira dependencies and related items: CHOIR-87 is Finalizada; CHOIR-112 is En curso; CHOIR-111 is Finalizada; CHOIR-114 is a downstream subtask and remains Tareas por hacer. CHOIR-113 has no comments. CHOIR-87's Jira comment records merged backend PR #113 and the structured 409 response.

## Requested outcome and current behavior

CHOIR-113 asks the Formations editor to explain backend-rejected manual position saves, help the director correct the issue, and display the last backend-confirmed positions after a functional rejection. Unexpected failures must remain distinguishable from constraint rejections. Angular must display backend results and must not evaluate formation rules.

`FormationsPage.savePositions()` in `src/app/pages/formations/formations.page.ts` sends the current stage positions through `SaveFormationPositionsUseCase`. On any request error it currently leaves the local `singerPositions` unchanged and shows one generic message. The prior `selectedDraft` is retained and `saveSuccess` stays false, but the stage still draws the rejected local coordinates. The error callback filters by choir, concert, repertoire item, and formation, but does not include the saved draft version in its stale-response guard.

`FormationStageComponent` in `src/app/formations/formation-stage/formation-stage.component.ts` already renders the people and supports a selected-proximity overlay. Its template has accessible person buttons in `formation-stage.component.html`; this is the existing boundary for identifying singers from a returned violation. `formations.page.html` owns the save error/status region and connects page signals to the stage.

## Scope and acceptance-criteria coverage

| Jira criterion / requirement                                    | Existing behavior                                                                                                                                  | Evidence to collect or code area                                                                                                                                 |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rejected moves show an actionable reason.                       | All save failures currently show the same generic message.                                                                                         | Parse CHOIR-87 `ProblemDetail.detail` and structured `violations[].message`; render an accessible error summary and violation messages.                          |
| The interface does not retain a rejected move as saved.         | A failed PUT leaves local stage coordinates visible while `selectedDraft` still has prior backend data.                                            | On compatible functional 409, restore stage positions from the captured backend-confirmed draft and keep success false. Test the rendered coordinates and state. |
| Unexpected errors are distinguished from functional rejections. | Save callback does not inspect status or payload.                                                                                                  | Cover structured 409, malformed/unstructured 409, 400, 403, network/server failures with distinct contextual feedback and safe fallback behavior.                |
| Tests cover rejection, visual-state recovery, and success.      | Existing `formations.page.spec.ts` has generic 409 and successful-save coverage, but not CHOIR-87 payload rendering or rejected-position rollback. | Extend page and stage specs for structured violations, affected singers, rollback, stale responses, and successful save behavior.                                |

## Architecture and contracts

- Save boundary: `FormationPositionsPort` -> `SaveFormationPositionsUseCase` -> `FormationsHttpAdapter.saveDraftPositions()`.
- Endpoint: `PUT /api/choirs/{choirId}/concerts/{concertId}/repertoire/{repertoireItemId}/formations/{formationId}/versions/{versionId}/positions`.
- Backend implementation evidence: `choir-platform/docs/tickets/CHOIR-87.md` and backend `FormationConstraintViolationPresenter` / `FormationPlanningExceptionHandler`.
- Functional rejection is HTTP 409 `ProblemDetail` with title `Conflict`, status 409, a general `detail`, and `violations`.
- Each violation exposes a stable `code`, a readable `message`, and only available identifiers from `constraintId`, `singerId`, `singerOneId`, `singerTwoId`, `positionId`, plus optional `reason` for mobility not-evaluable results. Current codes include `LOCKED_POSITION_MOVED`, `PROXIMITY_VIOLATION`, `MOBILITY_CONSTRAINT_VIOLATION`, and `MOBILITY_NOT_EVALUABLE`.
- Singer highlights can be derived from `singerId`, `singerOneId`, and `singerTwoId`. Do not infer IDs or evaluate the constraints in Angular. Unknown codes/extra fields must not break rendering.
- Keep transport parsing at the presentation/application edge; retain a generic fallback if the backend body is absent or incompatible.

## Dependencies and risks

- CHOIR-87 backend is Finalizada. Its Jira comment confirms merged PR #113 and structured HTTP 409 `ProblemDetail.violations` for locked, proximity, and mobility failures. Visibility is explicitly excluded by that backend ticket.
- The older `choir-platform-web/docs/tickets/CHOIR-87.md` still describes the backend response as proposed and uses `type`, top-level `message`, and older singer-ID names. The merged backend implementation is authoritative; use `code`, top-level `detail`, `singerOneId`, and `singerTwoId`.
- Restoring from the draft captured for the request is safe for a rejected write because CHOIR-87 validates within the transaction before persistence. A version/context guard is needed to avoid applying an old response to another selected draft.
- Repository instructions conflict on integration target: `docs/development-workflow.md` assigns feature work to `124-integradora`, while the branch is absent from the fetched remote; `.github/copilot-instructions.md` requires an explicitly assigned integration branch. The user explicitly chose `develop` as the base for the immediately preceding CHOIR-112 frontend work, and its PR #69 was merged into `develop`. This plan carries that explicit frontend integration choice forward to the adjacent CHOIR-113 work; base and PR target are `develop`.

## Discrepancies and open questions

| Question or conflict                                                                                                     | Impact if unresolved                                                 | Source / decision owner                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Frontend CHOIR-87 snapshot describes an older proposed error body.                                                       | Could parse the wrong fields and fail to show actionable violations. | Resolved from current Jira CHOIR-87 completion comment and merged backend contract; Jira/backend owner.                          |
| Repository workflow refers to unavailable `124-integradora`; previous user instruction selected `develop` for CHOIR-112. | A wrong base would put the PR on an incorrect integration line.      | Resolved by carrying forward the user's explicit `develop` choice and merged PR #69 precedent for this frontend ticket sequence. |

## Readiness

- [x] Jira and local related specification were compared; no CHOIR-113-specific file exists.
- [x] Relevant page, stage, save adapter, tests, and backend contract were traced.
- [x] Base branch and PR target are recorded as `develop` from the user's prior explicit choice; the documented `124-integradora` branch is unavailable remotely.
- [x] No material product or backend-contract decision remains unresolved.
