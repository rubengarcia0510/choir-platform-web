# Work-item analysis

## Identity and sources

- Jira key and URL: [CHOIR-111](https://rubengarcia0510.atlassian.net/browse/CHOIR-111)
- Work-item type / parent: Subtask of [CHOIR-23](https://rubengarcia0510.atlassian.net/browse/CHOIR-23) (“Bloquear decisiones artísticas y definir restricciones”, status: `En curso`)
- Jira status and last checked: `Tareas por hacer` (checked 2026-12-26)
- Local ticket specification: `docs/tickets/CHOIR-111.md` does not exist. Related snapshot [`docs/tickets/CHOIR-85.md`](../../../docs/tickets/CHOIR-85.md) exists in `choir-platform-web`.
- Repository branch and worktree: `feature/CHOIR-111-proximity-constraints` in `choir-platform-web.worktrees/choir-111-proximity-constraints`, based on `origin/develop` (`22f4a57`, release `1.0.0`).

## Requested outcome and current behavior

**Jira `CHOIR-111` (“CHOIR-23-FE: Configurar restricciones de proximidad entre coreutas”):**
- Objective: Allow the director to manage proximity constraints defined for a selected formation from Angular.
- Scope in Jira:
  - Query proximity constraints of the selected formation.
  - Create, edit, and delete proximity relationships between singers using exclusively the backend contracts from `CHOIR-85`.
  - Clearly identify the involved singers and configured spatial condition.
  - Show loading, empty, saving, and error states.
  - Do not compute or validate proximity in the browser and do not impose automatic proximity by voice part.
- Acceptance criteria in Jira:
  - Authorized director can manage constraints from the editor.
  - Changes are reflected when re-querying the formation.
  - Authorization and validation errors are presented comprehensibly.
  - Tests cover query, create, edit, delete, and errors.

**Current frontend state (`choir-platform-web` at `origin/develop` `22f4a57`):**
- No proximity constraint models, ports, HTTP adapters, UI components, or tests exist yet in `src/app/`.
- `FormationsPage` (`src/app/pages/formations/formations.page.ts`, `formations.page.html`) manages choir, concert, repertoire item, formation, and draft selection, and embeds `OptimizationPreferencesComponent`, `TransitionSelectionComponent`, and `FormationStageComponent`.
- `FormationsHttpAdapter` (`src/app/formations/infrastructure/http/formations-http.adapter.ts`) implements `FormationDraftsPort`, `FormationPositionsPort`, and `FormationPositionLocksPort` against `/api/choirs/{choirId}/concerts/{concertId}/repertoire/{repertoireItemId}/formations`.
- `app.config.ts` binds domain/application ports to HTTP adapters.

## Scope and acceptance-criteria coverage

| Jira criterion / requirement | Existing behavior | Evidence to collect or code area |
| --- | --- | --- |
| Query proximity constraints of selected formation | Not implemented | Domain model, `ProximityConstraintsPort` (or equivalent), HTTP adapter `GET .../proximity-constraints`, load on formation selection |
| Create, edit, and delete proximity constraints via CHOIR-85 backend contracts | Not implemented | `POST .../proximity-constraints`, `PUT .../proximity-constraints/{constraintId}`, `DELETE .../proximity-constraints/{constraintId}` |
| Identify involved singers and spatial condition | Not implemented | UI panel in `FormationsPage` / dedicated component under `src/app/formations/` mapping `singerOneId` / `singerTwoId` to roster/formation singer names and `maxDistance` / `active` |
| Loading, empty, saving, and error states (auth/validation) | Not implemented | Signals/UI states for list loading, empty list, create/edit/delete pending, and `400`/`403`/`404`/`409`/network errors |
| No client-side proximity calculation or voice-part grouping | Preserved (nothing exists) | Ensure no distance math or automatic section grouping is added |
| Unit/component tests for query, create, edit, delete, errors | Not implemented | Vitest specs for HTTP adapter, use cases (if any), component, and `FormationsPage` integration |

## Architecture and contracts

### Authoritative Backend Contract (`choir-platform` — `FormationProximityConstraintController.java`)

Base path:
`/api/choirs/{choirId}/concerts/{concertId}/repertoire/{repertoireItemId}/formations/{formationId}/proximity-constraints`

- `GET /` → `200 OK` returning `ConstraintResponse[]`:
  `{ id: number, formationId: number, singerOneId: number, singerTwoId: number, maxDistance: number, active: boolean, createdAt: string }`
- `POST /` → `201 Created`
  Request (`CreateConstraintRequest`): `{ singerOneId: number, singerTwoId: number, maxDistance: number }` (`@NotNull @Positive` on IDs, `@NotNull @DecimalMin("0.001")` on `maxDistance`)
  Response: `ConstraintResponse`
- `PUT /{constraintId}` → `200 OK` (or `404` if not found, `400` on `IllegalArgumentException`)
  Request (`UpdateConstraintRequest`): `{ maxDistance: number, active: boolean }` (`@NotNull @DecimalMin("0.001")` on `maxDistance`, `@NotNull` on `active`)
  Response: `ConstraintResponse`
- `DELETE /{constraintId}` → `204 No Content` (or `404` if not found)

### Frontend Architecture Boundaries (`tools/check-frontend-architecture.mjs`)

- Must follow hexagonal layers under `src/app/formations/`:
  - `domain/` (no Angular/HTTP/application/infrastructure dependencies)
  - `application/ports/` (abstract port class bound in `src/app/app.config.ts`)
  - `infrastructure/http/` (adapter + DTOs + mapper)
  - Dedicated component folder with external `.html` and optional `.scss` (no inline templates/styles)
- Presentation components/pages must not import `HttpClient` or `infrastructure/` directly.

## Dependencies and risks

- **Blocked by**: `CHOIR-85` (backend) — status in Jira is `Finalizada`, and `FormationProximityConstraintController.java` is present in `choir-platform` `main`/`develop`.
- **Blocks**: `CHOIR-114` (“CHOIR-23-FE: Probar configuración y feedback de restricciones”, `Tareas por hacer`).
- **Risk**: `FormationProximityConstraintController` uses `singerOneId`/`singerTwoId` and `/proximity-constraints`, whereas the older local snapshot `docs/tickets/CHOIR-85.md` documented `/constraints/proximity` and `firstSingerId`/`secondSingerId` without `PUT`. Implementing against the snapshot would fail against the real backend.

## Discrepancies and open questions

| Question or conflict | Impact if unresolved | Source / decision owner |
| --- | --- | --- |
| `docs/tickets/CHOIR-85.md` lists `/constraints/proximity`, `firstSingerId`/`secondSingerId`, and no `PUT`, while `choir-platform` implements `/proximity-constraints`, `singerOneId`/`singerTwoId`, and `PUT /{constraintId}` (`maxDistance`, `active`). | Frontend requests would 404/400 against the real backend if the snapshot were followed. | Backend code (`FormationProximityConstraintController.java`) is authoritative per Jira “exclusivamente los contratos backend de CHOIR-85”; confirm before refining `spec.md`. |
| `docs/tickets/CHOIR-85.md` mentions a dotted visual line on `FormationStageComponent` for a selected constraint, while Jira `CHOIR-111` focuses on CRUD management + identifying singers and spatial condition. | Determines whether stage visual overlay is in scope for `CHOIR-111` or deferred. | User / Product Owner |
| Base/PR target branch: `docs/development-workflow.md` mentions `124-integradora`, whereas `1.0.0` was just released and `develop` (`22f4a57`) is current. | Ensures PR targets the right integration branch. | User |

## Readiness

- [x] Jira and local spec were compared.
- [x] Relevant code and tests were traced.
- [x] Base branch and PR target confirmed (`develop`, `22f4a57`).
- [x] Material scope/contract questions confirmed (authoritative `FormationProximityConstraintController` contract, stage visual highlight, `stageSingers()` selection scope).
