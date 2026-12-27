# CHOIR-111 implementation tasks

## Work item

- Jira key: CHOIR-111
- Plan: `.specify/work-items/CHOIR-111/plan.md`

## Tasks

| ID | Task | Depends on | Files / boundaries | Acceptance evidence | Status |
| --- | --- | --- | --- | --- | --- |
| T-01 | Add proximity constraint domain model, port, HTTP adapter, DTOs, mapper, and `app.config.ts` binding | — | `src/app/formations/domain/`, `application/ports/`, `infrastructure/http/`, `src/app/app.config.ts` | `proximity-constraints-http.adapter.spec.ts` (4 tests) passes | done |
| T-02 | Build `ProximityConstraintsComponent` with CRUD, validation, states, selection, and formation-scoped singer options | T-01 | `src/app/formations/proximity-constraints/` | `proximity-constraints.component.spec.ts` (13 tests) passes | done |
| T-03 | Add stage dotted-line highlight and integrate in `FormationsPage` using `stageSingers()` + `selectedSingers()` fallback | T-01, T-02 | `src/app/formations/formation-stage/`, `src/app/pages/formations/` | `formation-stage.component.spec.ts` (17 tests) and `formations.page.spec.ts` (16 tests) pass | done |
| T-04 | Run complete validation (`test:architecture`, `test:ci`, `build`, accessibility, `git diff --check`) | T-01, T-02, T-03 | Repository checks | All runnable checks pass and recorded below | done |

## Completion evidence

- Acceptance criteria verified: AC-01–AC-07 verified by unit/component tests, architecture checks, and production build.
- Tests and checks run:
  - Focused proximity specs (`ng test --watch=false --include ...proximity-constraints*`): passed (`2` files, `17` tests).
  - `npm run test:architecture`: passed (`Authentication and feature boundaries are valid.`, `Frontend architecture check passed (81 production TypeScript files).`).
  - `npm run test:ci`: passed (`40` test files, `275` tests passed, including `home-page.accessibility.spec.ts` and `app-reduced-motion.spec.ts`).
  - `npm run build`: passed (browser and server bundles generated).
  - `scripts/accessibility-audit.mjs`: blocked because `axe-core` is not installed in `node_modules` / `package.json` (`Cannot find module 'axe-core/axe.min.js'`).
  - `git diff --check`: passed.
- Review findings resolved:
  - Changed `<app-proximity-constraints>` input in `formations.page.html` from `selectedSingers()` to `stageSingers()` (plus `rosterSingers` fallback for resolving names of existing constraints whose singers left the formation, and clearing stale dropdown selections when `singers` updates).
  - Added HTTP `400`, `404`, and `409` error-handling tests verifying alert messages and reset of `loading`/`creating`/`pendingConstraintIds`.
- PR / merge: PR #68 open against `develop` (`https://github.com/rubengarcia0510/choir-platform-web/pull/68`); local review-fix changes are uncommitted pending user authorization.
- Jira status: unchanged (`Tareas por hacer`); pending PR merge before transitioning to Done.
