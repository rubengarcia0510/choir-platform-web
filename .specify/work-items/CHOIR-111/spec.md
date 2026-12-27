# CHOIR-111 refined specification

## Identity

- Jira key and URL: [CHOIR-111](https://rubengarcia0510.atlassian.net/browse/CHOIR-111)
- Type: Subtask
- Parent: [CHOIR-23](https://rubengarcia0510.atlassian.net/browse/CHOIR-23) (“Bloquear decisiones artísticas y definir restricciones”)
- Local ticket spec: none for `CHOIR-111`; related snapshot [`docs/tickets/CHOIR-85.md`](../../../docs/tickets/CHOIR-85.md)
- Status and snapshot date: `Tareas por hacer` (checked 2026-12-26)

## Outcome

An authorized director editing a formation in Angular can view, create, edit, and delete proximity constraints between pairs of singers using the `CHOIR-85` backend endpoints, see clear loading/empty/saving/error states, and optionally highlight a selected constraint on the visual stage without any client-side proximity calculation or automatic voice-part grouping.

## Evidence and constraints

| Source | Verified fact or constraint |
| --- | --- |
| Jira `CHOIR-111` | Must query, create, edit, and delete proximity constraints using exclusively `CHOIR-85` backend contracts; identify involved singers and spatial condition; show loading, empty, saving, and error states; no browser proximity calculation or automatic voice-part grouping. |
| Backend `FormationProximityConstraintController.java` | Authoritative endpoints under `/api/choirs/{choirId}/concerts/{concertId}/repertoire/{repertoireItemId}/formations/{formationId}/proximity-constraints`: `GET /`, `POST /` (`singerOneId`, `singerTwoId`, `maxDistance >= 0.001`), `PUT /{constraintId}` (`maxDistance >= 0.001`, `active`), `DELETE /{constraintId}`. |
| Repository architecture (`tools/check-frontend-architecture.mjs`) | Hexagonal layers (`domain`, `application/ports`, `infrastructure/http`), port bindings in `app.config.ts`, dedicated component folders with external `.html`/`.scss`. |
| User confirmation (2026-12-26) | Use the authoritative backend contract, include the subtle visual line indicator on `FormationStageComponent` for a selected constraint, and target `develop`. |

## Acceptance criteria

| ID | Observable criterion | Verification evidence |
| --- | --- | --- |
| AC-01 | Selecting a formation queries its proximity constraints from the backend and displays each constraint with both singer names, normalized `maxDistance` (not labeled as meters), and `active` status. | `ProximityConstraintsHttpAdapter` spec + `ProximityConstraintsComponent` spec + `FormationsPage` integration check |
| AC-02 | The director can create a new proximity constraint by choosing two distinct singers and a positive `maxDistance` (`>= 0.001`), sending `POST .../proximity-constraints` and updating the list only after server confirmation. | Component spec (create flow + same-singer validation + invalid distance guard) |
| AC-03 | The director can edit an existing constraint's `maxDistance` and `active` state via `PUT .../proximity-constraints/{constraintId}` and reflect the server-confirmed result. | Component spec (edit/save/cancel flow) |
| AC-04 | The director can delete an existing constraint via `DELETE .../proximity-constraints/{constraintId}` and remove it from the list only after server confirmation. | Component spec (delete flow) |
| AC-05 | Loading, empty, saving, authorization (`403`), validation (`400`), conflict (`409`), not-found (`404`), and network (`0`) error states are displayed clearly without breaking existing stage positions or locks. | Component spec error/loading/empty tests + `FormationsPage` tests |
| AC-06 | Selecting a constraint highlights a subtle dotted line between both positioned singers on `FormationStageComponent`, without calculating or validating proximity in the browser. | `FormationStageComponent` spec + `ProximityConstraintsComponent` selection test |
| AC-07 | Architecture checks, full unit test suite, and Angular production build pass. | `npm run test:architecture`, `npm run test:ci`, `npm run build` |

## In scope

- `ProximityConstraint` domain model, `ProximityConstraintsPort`, DTOs/mapper, `ProximityConstraintsHttpAdapter`, and `app.config.ts` provider binding.
- `ProximityConstraintsComponent` in `src/app/formations/proximity-constraints/` for listing, creating, editing, deleting, and selecting proximity constraints.
- Subtle dotted-line visual indicator on `FormationStageComponent` when a constraint is selected and both singers are on stage.
- Integration in `FormationsPage` when a formation is selected.
- Unit and component tests in Vitest.

## Out of scope

- Backend changes or modifications to `FormationProximityConstraintController`.
- Client-side distance calculation or constraint violation validation (`CHOIR-87` / backend responsibility).
- Mobility/visibility constraints (`CHOIR-86`).
- Modifying `docs/tickets/CHOIR-85.md` or unrelated features.

## Dependencies and risks

- `CHOIR-85` backend is `Finalizada` and present in `choir-platform`.
- Stale HTTP responses when switching formations quickly must not overwrite the currently selected formation's constraints.

## Open questions / discrepancies

- `docs/tickets/CHOIR-85.md` (dated snapshot) differs from `FormationProximityConstraintController.java` in path (`/constraints/proximity` vs `/proximity-constraints`), field names (`firstSingerId`/`secondSingerId` vs `singerOneId`/`singerTwoId`), and `PUT` support. Resolved with user confirmation: follow `FormationProximityConstraintController.java`.
