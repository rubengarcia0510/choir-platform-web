# Work-item analysis

## Identity and sources

- Jira key and URL: [CHOIR-114](https://rubengarcia0510.atlassian.net/browse/CHOIR-114)
- Work-item type / parent: Subtask of CHOIR-23, â€œBloquear decisiones artÃ­sticas y definir restriccionesâ€.
- Jira status and last checked: En curso, checked 2026-12-28.
- Jira sources: issue description and the 2026-12-28 comment â€œSpec de pruebas frontend â€” CHOIR-114â€. The comment expands the original four acceptance criteria into seven concrete criteria and is treated as the current refinement.
- Local ticket specification: `docs/tickets/CHOIR-114.md` does not exist.
- Repository branch and worktree for analysis: `origin/develop` at `3d3004598b1b94d68db88db8b1afe4aab4a7a890`; isolated worktree `C:/Users/Bangho/proyectos/choir-platform-web.worktrees/choir-114-restrictions-tests` on `feature/CHOIR-114-restrictions-tests`.
- Branch workflow: `docs/development-workflow.md` names `124-integradora` as base and target, but that remote branch is gone. The user explicitly directed that ticket branches start from `develop`; the Jira refinement comment also says its technical base was `develop`. Use `develop` for base and PR target.

## Requested outcome and current behavior

CHOIR-114 verifies Angular integration of the frontend restriction flows without duplicating domain, persistence, authorization, or HTTP adapter contract tests owned by other tickets. Jira lists the completed dependencies CHOIR-88, CHOIR-111, CHOIR-112, and CHOIR-113 as prerequisites.

`FormationsPage` conditionally renders `ProximityConstraintsComponent` and `PhysicalConstraintsComponent` after a formation is selected. The template passes the selected choir, concert, repertoire item, and formation IDs to both components, together with current formation singers and roster singers. The physical component requests mobility and visibility data together. Both restriction components use load sequence/context guards to ignore outdated responses.

Existing test evidence on `develop`:

- `src/app/pages/formations/formations.page.spec.ts` checks that the physical restrictions component loads mobility and visibility for one selected formation. It does not assert the proximity component's four IDs or verify page-level wiring after switching formations.
- `src/app/formations/proximity-constraints/proximity-constraints.component.spec.ts` covers loading, create/update/delete confirmation, action and load errors (400, 403, 404, 409, and network status 0), accessible error alerts, and singer-selection behavior. It does not test an out-of-order list response after changing formation, nor a 5xx response.
- `src/app/formations/physical-constraints/physical-constraints.component.spec.ts` covers combined mobility/visibility loading and editing, server-confirmed create/update/delete, errors (400, 403, 404, 409, and network status 0), empty/retry states, and stale responses after switching formation. It does not cover a 5xx response.
- `src/app/formations/formation-drafts.integration.spec.ts` covers saved formation/draft integration, locked positions, errors and retry, structured and unstructured 409 movement rejection, and stale responses for a changed formation or draft. CHOIR-113 movement rejection behavior is therefore already covered and must not be duplicated.
- Restriction templates use named sections and `role="alert"`; existing component tests assert alerts for errors. The repository has `scripts/accessibility-audit.mjs`, but `package.json` defines no audit command. It scans served routes; this ticket changes tests only, not product UI.

## Scope and acceptance-criteria coverage

| Jira criterion / requirement                                                   | Existing behavior                                                                                                                                                   | Evidence to collect or code area                                                                                                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Components/services test frontend flows                                        | Existing restriction component specs cover CRUD and most error behavior.                                                                                            | Add only uncovered editor wiring and stale proximity response cases.                                                                                            |
| Valid and failed API responses covered                                         | Existing component specs cover success and 400/403/404/409/network errors.                                                                                          | Add missing 5xx coverage for both proximity and physical restrictions, asserting accessible feedback and unchanged confirmed values.                            |
| No duplication of backend domain tests                                         | Current frontend components present backend results and do not evaluate domain constraints.                                                                         | Keep all changes in frontend tests; do not add rule evaluation or backend test duplication.                                                                     |
| Relevant frontend suite passes in CI                                           | No result collected in Analyze; repository scripts include `test:ci`, `test:architecture`, `lint`, and `build`.                                                     | Run focused restriction tests, then repository checks during Validate.                                                                                          |
| AC-01 editor context and response isolation                                    | Physical context for one selection and component-level physical stale responses are tested; page-level proximity context and proximity stale list response are not. | `formations.page.spec.ts`; `proximity-constraints.component.spec.ts`.                                                                                           |
| AC-02 proximity reflects confirmed values and preserves them on errors         | Covered by proximity component tests.                                                                                                                               | Reuse existing evidence; add no equivalent CRUD test.                                                                                                           |
| AC-03 mobility/visibility reflect confirmed values and preserve them on errors | Covered by physical component tests.                                                                                                                                | Reuse existing evidence; add no equivalent CRUD test.                                                                                                           |
| AC-04 loading, empty, success, errors, accessibility, retry                    | Existing component specs cover these states and the listed error classes except 5xx.                                                                                | Extend error matrices and assert accessible alert plus unchanged state.                                                                                         |
| AC-05 structured movement 409 and rollback                                     | Covered by `formation-drafts.integration.spec.ts` and stage tests from merged CHOIR-113.                                                                            | Reuse current integration evidence; do not recalculate rules or add another 409 case.                                                                           |
| AC-06 restrictions do not affect stage, locks, or formation selection          | Stage/draft and lock behavior have independent integration tests. Restriction management is separated in child components.                                          | Confirm through complete diff and existing page/draft evidence; add a combined invariant assertion only if the focused integration test exposes a concrete gap. |
| AC-07 CI and accessibility verification                                        | Test, architecture, lint, and build scripts are configured; a route audit script exists but is not required for this test-only change.                              | Run configured checks and assert semantic alert/control behavior in tests.                                                                                      |

## Architecture and contracts

- Page ownership and input wiring: `src/app/pages/formations/formations.page.ts` and `.html`.
- Proximity component and port: `src/app/formations/proximity-constraints/` and `src/app/formations/application/ports/proximity-constraints.port.ts`.
- Mobility/visibility component and ports: `src/app/formations/physical-constraints/` and the corresponding application ports.
- Existing backend contracts are already represented by HTTP adapter specs. This ticket must not alter routes, payloads, backend behavior, or rule evaluation.
- No production code change is justified by the Jira refinement or currently identified gaps.

## Dependencies and risks

- CHOIR-88, CHOIR-111, CHOIR-112, and CHOIR-113 are all Finalizada in Jira.
- Parent CHOIR-23 is En curso.
- Risk: adding parallel CRUD cases would duplicate recently completed ticket coverage. Limit additions to context propagation, stale proximity responses, and 5xx handling.
- Risk: `develop` was updated by merged PR #70 after the original checkout; the ticket worktree is based on the refreshed `origin/develop` commit that includes CHOIR-113.

## Discrepancies and open questions

| Question or conflict                                                                         | Impact if unresolved                                   | Source / decision owner                                                                                                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Repository docs still point to `124-integradora`, which is absent from remote.               | Branch base/target could be ambiguous.                 | Resolved by the user's explicit `develop` instruction and the current CHOIR-114 Jira refinement's `develop` technical-base note. |
| Jira issue body has four broad criteria while its latest comment has seven refined criteria. | Could otherwise leave integration gaps underspecified. | Use the dated Jira refinement comment as the detailed current scope; retain the original outcome and exclusions.                 |

## Readiness

- [x] Jira and local spec were compared; no local CHOIR-114 file exists.
- [x] Relevant code and tests were traced on refreshed `origin/develop`.
- [x] Base branch and PR target identified as `develop` from explicit user direction and the Jira refinement note.
- [x] No material product or contract decision remains unresolved.
