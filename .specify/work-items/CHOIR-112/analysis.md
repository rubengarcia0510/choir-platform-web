# Work-item analysis

## Identity and sources

- Jira key and URL: [CHOIR-112](https://rubengarcia0510.atlassian.net/browse/CHOIR-112)
- Work-item type / parent: Subtask of [CHOIR-23](https://rubengarcia0510.atlassian.net/browse/CHOIR-23), “Bloquear decisiones artísticas y definir restricciones” (`En curso`).
- Jira status and last checked: `Tareas por hacer` (2026-12-27); assigned to Francisco Noblía; no comments.
- Local ticket specification: `docs/tickets/CHOIR-112.md` does not exist. Related snapshot [`docs/tickets/CHOIR-86.md`](../../../docs/tickets/CHOIR-86.md) describes the earlier frontend contract proposal and is superseded by the current backend controllers for HTTP details.
- Repository branch and worktree: `feature/CHOIR-112-mobility-visibility-constraints` in `C:/Users/Bangho/proyectos/choir-112-mobility-visibility-constraints`, based on `develop` at `6fd5c2f`. The primary worktree remains clean on `develop`.

## Requested outcome and current behavior

Jira asks the authorized director to consult and manage supported mobility and visibility restrictions for the selected formation, see backend-persisted values, receive contextual errors, and have rendering/editing/persistence/error tests. It explicitly excludes frontend domain semantics and client-side validation.

The current frontend has no mobility or visibility UI, ports, models, or HTTP adapters. `FormationsPage` already selects the choir, concert, repertoire item, formation, and formation singers, and embeds `ProximityConstraintsComponent` when a formation is selected. That component and its adapter provide a nearby CRUD/UI pattern, including `withCredentials`, 400/403/404/409 handling, and backend-confirmed state updates. Relevant files include:

- `src/app/pages/formations/formations.page.ts` and `.html`
- `src/app/formations/proximity-constraints/proximity-constraints.component.*`
- `src/app/formations/application/ports/proximity-constraints.port.ts`
- `src/app/formations/infrastructure/http/proximity-constraints-http.adapter.*`
- `src/app/app.config.ts`

## Scope and acceptance-criteria coverage

| Jira criterion / requirement                                                                  | Existing behavior                                  | Evidence to collect or code area                                                                                                                                |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authorized director can consult/manage backend-supported mobility and visibility restrictions | Not implemented in Angular                         | Two domain models/ports/adapters and selected-formation UI; use the backend routes and credential behavior below                                                |
| UI reflects persisted backend values                                                          | Not implemented                                    | Load selected formation; update component state only from successful API responses; cover list/create/update/delete and stale formation context                 |
| Errors provide context to correct configuration                                               | Not implemented                                    | Map backend 400/403/404/409/network failures to accessible, actionable messages; keep confirmed list on failed mutation                                         |
| Tests cover rendering, editing, persisted values, and errors                                  | Not implemented                                    | HTTP adapter tests for routes/DTOs/credentials; component tests for visible values, editing and error states; page integration tests                            |
| Do not implement domain semantics or validation in frontend                                   | Existing proximity feature leaves rules to backend | Mobility UI collects the typed rectangle and singer; visibility UI collects the protected singer and active flag; no geometry evaluation or arbitrary rule text |

## Architecture and contracts

The backend repository `choir-platform` currently contains the CHOIR-86 API controllers in its local `develop` checkout. The verified contracts are:

- Mobility base: `/api/choirs/{choirId}/concerts/{concertId}/repertoire/{repertoireItemId}/formations/{formationId}/constraints/physical`.
  - `GET` returns only active records as `{ id, formationId, singerId, minX, maxX, minY, maxY, active, createdAt }`; the service filters inactive records.
  - `POST /mobility` takes `{ singerId, minX, maxX, minY, maxY }` and returns the created constraint.
  - `PUT /{constraintId}` takes `{ minX, maxX, minY, maxY, active }` and returns the updated constraint.
  - `DELETE /{constraintId}` returns 204.
- Visibility base: `/api/choirs/{choirId}/concerts/{concertId}/repertoire/{repertoireItemId}/formations/{formationId}/visibility-constraints`.
  - `GET` returns an array of `{ id, formationId, protectedSingerId, active, createdAt }`.
  - `POST` takes `{ protectedSingerId }` and returns the created constraint.
  - `PUT /{constraintId}` takes `{ active }` and returns the updated constraint.
  - `DELETE /{constraintId}` returns 204.

Mobility coordinates are bounded 0..100 by backend request validation. Backend owns geometric semantics and authorization. The mobility GET intentionally omits inactive records, so the UI edits only returned active mobility restrictions and does not expose deactivation; deletion is the supported removal action. Visibility GET returns active and inactive records, allowing its active flag to be edited. `CHOIR-86` Jira comments also establish that missing visibility height data is not guessed and that mobility and visibility remain separate restrictions. Frontend adapters should map DTOs to domain types and use `withCredentials: true`, matching the existing proximity adapter.

## Dependencies and risks

- Jira marks CHOIR-86 as `Finalizada`; it is the explicit backend dependency and the current controllers are present in the backend workspace.
- CHOIR-112 blocks CHOIR-114, whose frontend test scope includes restrictions and feedback.
- Mobility GET omits inactive rows while PUT accepts `active`; do not expose a one-way deactivate control that would make a saved row disappear and impossible to re-enable through the UI.
- `docs/development-workflow.md` says ticket branches use `124-integradora` as base/target, but that remote branch is unavailable. `.github/copilot-instructions.md` assigns `124-integradora` specifically to CHOIR-124 and says other work must use its explicitly assigned integration branch. The user explicitly selected `develop` as the base and delegated target selection. GitHub PR #68 for CHOIR-111 is merged with base `develop`; use `develop` as this ticket’s PR target to follow the nearest completed Jira predecessor.

## Discrepancies and open questions

| Question or conflict                                                                                                                                                                                                              | Impact if unresolved                                                                                                                          | Source / decision owner                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Repository docs disagree about default feature targets, and `origin/124-integradora` is unavailable.                                                                                                                              | Resolved for this work item: user chose `develop` as base; PR #68 for prerequisite CHOIR-111 was merged to `develop`, so target is `develop`. | User instruction and GitHub PR #68                                                                         |
| `docs/tickets/CHOIR-86.md` proposes one `/constraints/physical` route with GET/POST/DELETE and says DTOs are not yet specified, while current backend exposes separate visibility route plus update operations and concrete DTOs. | Following the snapshot would omit required operations and use the wrong visibility route.                                                     | Resolved for implementation details by current backend controllers; preserve this discrepancy in artifacts |

## Readiness

- [x] Jira and local spec were compared; there is no CHOIR-112 snapshot, and the CHOIR-86 snapshot discrepancy is recorded.
- [x] Relevant frontend patterns and backend controllers were traced.
- [x] Base branch and PR target are identified: `develop` / `develop`.
- [x] No unresolved product or delivery decision remains for the planned UI CRUD surface.
