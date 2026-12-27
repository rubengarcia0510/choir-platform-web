# CHOIR-111 implementation tasks

## Work item

- Jira key: CHOIR-111
- Plan: `.specify/work-items/CHOIR-111/plan.md`

## Tasks

| ID | Task | Depends on | Files / boundaries | Acceptance evidence | Status |
| --- | --- | --- | --- | --- | --- |
| T-01 | Add proximity constraint domain model, port, HTTP adapter, DTOs, mapper, and `app.config.ts` binding | — | `src/app/formations/domain/`, `application/ports/`, `infrastructure/http/`, `src/app/app.config.ts` | `proximity-constraints-http.adapter.spec.ts` (4 tests) passes | done |
| T-02 | Build `ProximityConstraintsComponent` with CRUD, validation, states, and selection | T-01 | `src/app/formations/proximity-constraints/` | `proximity-constraints.component.spec.ts` (7 tests) passes | done |
| T-03 | Add stage dotted-line highlight and integrate in `FormationsPage` | T-01, T-02 | `src/app/formations/formation-stage/`, `src/app/pages/formations/` | `formation-stage.component.spec.ts` (17 tests) and `formations.page.spec.ts` (15 tests) pass | done |
| T-04 | Review diff and run full validation (`test:architecture`, `test:ci`, `build`, formatting) | T-01, T-02, T-03 | Repository checks | All checks pass and recorded below | done |

## Completion evidence

- Acceptance criteria verified: AC-01–AC-07 verified by unit/component tests, architecture checks, and production build.
- Tests and checks run:
  - `npm run test:architecture`: passed (`Authentication and feature boundaries are valid.`, `Frontend architecture check passed (81 production TypeScript files).`).
  - `npm run test:ci`: passed (`40` test files, `268` tests passed; first cold-start run had 1 `5000ms` timeout in `formations.page.spec.ts`, second run passed all `268` tests).
  - `npm run build`: passed (browser and server bundles generated).
  - `git diff --check`: passed.
- Review findings resolved: no blocking findings; `CHOIR-85` real backend contract (`FormationProximityConstraintController`) used instead of outdated snapshot.
- PR / merge: pending user instruction to commit, push, and open PR against `develop`.
- Jira status: unchanged (`Tareas por hacer`); pending PR merge before transitioning to Done.
