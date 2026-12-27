# CHOIR-111 implementation plan

## Work item

- Jira key: CHOIR-111
- Spec: `.specify/work-items/CHOIR-111/spec.md`
- Base branch: `origin/develop` (`22f4a57`)
- PR target: `develop`

## Current behavior and boundaries

`FormationsPage` manages formation selection and draft editing via `FormationDraftsPort`, `FormationPositionsPort`, `FormationPositionLocksPort`, and `SingersRosterPort`. `FormationsHttpAdapter` handles formation/draft/position/lock endpoints. No proximity-constraint module exists yet.

All production code must satisfy `tools/check-frontend-architecture.mjs` (hexagonal layer direction, no cycles, no cross-feature infrastructure imports outside `app.config.ts`, dedicated component folders with external templates/styles).

## Chosen approach

Add a dedicated `ProximityConstraintsPort` and `ProximityConstraintsHttpAdapter` inside `src/app/formations/` following the same pattern as `OptimizationPreferencesPort` / `OptimizationPreferencesHttpAdapter`, bind it in `app.config.ts`, build a self-contained `ProximityConstraintsComponent` under `src/app/formations/proximity-constraints/`, add an optional `highlightedConstraint` SVG line overlay to `FormationStageComponent`, and wire both in `FormationsPage`.

## Ordered implementation steps

| Step | Change and expected result | Verification |
| --- | --- | --- |
| 1 | Add `ProximityConstraint` domain model, `ProximityConstraintsPort`, DTOs/mapper, `ProximityConstraintsHttpAdapter`, and bind in `app.config.ts`. | `proximity-constraints-http.adapter.spec.ts` + `npm run test:architecture` |
| 2 | Implement `ProximityConstraintsComponent` (list, create, edit, delete, select, loading/empty/error states, normalized units, no same-singer pairing). | `proximity-constraints.component.spec.ts` |
| 3 | Add `highlightedConstraint` dotted SVG line overlay to `FormationStageComponent` and integrate `ProximityConstraintsComponent` in `FormationsPage`. | `formation-stage.component.spec.ts` + `formations.page.spec.ts` |
| 4 | Run full architecture check, Vitest suite, formatting check on modified files, and production build. | `test:architecture`, `test:ci`, `build`, `git diff --check` |

## Risks and mitigations

- Rapidly switching formations could cause out-of-order `GET` responses; guard with a request sequence/formation-ID check.
- Editing/deleting must only update local state after HTTP confirmation and show clear errors on `400`/`403`/`404`/`409`/network failures.
- Keep `FormationStageComponent` overlay `aria-hidden="true"` and `pointer-events: none` so it never interferes with drag-and-drop or keyboard navigation.

## Validation plan

1. `npm run test:architecture`
2. Focused Vitest specs (`proximity-constraints-http.adapter.spec.ts`, `proximity-constraints.component.spec.ts`, `formation-stage.component.spec.ts`, `formations.page.spec.ts`)
3. `npm run test:ci`
4. `npm run build`
5. `npx prettier --check` on modified/created files and `git diff --check`

## Exit gates

- [ ] All acceptance criteria are mapped to implementation and evidence.
- [ ] Review has no unresolved blocking findings.
- [ ] Required validations pass.
- [ ] PR is merged into `develop` before Jira is moved to Done.
