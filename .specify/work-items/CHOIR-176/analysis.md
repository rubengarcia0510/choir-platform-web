# CHOIR-176 analysis

## Identity and sources

- Jira: [CHOIR-176](https://rubengarcia0510.atlassian.net/browse/CHOIR-176)
- Parent: CHOIR-168 — “Refactorizar frontend hacia arquitectura hexagonal y separar páginas y componentes”
- Jira status at analysis: Tareas por hacer; no comments or remote links.
- Local ticket spec: `docs/tickets/CHOIR-176.md` does not exist. Jira is the current scope source.
- Base and intended PR target: `feature/CHOIR-168-frontend-hexagonal`, explicitly requested for this work and consistent with PRs #62–#64; base commit `3b61337`.
- Work branch/worktree: `feature/CHOIR-176-architecture-audit`, isolated from the existing checkout's unrelated `angular.json` modification.

## Parent and dependency state

- Jira lists CHOIR-169 through CHOIR-173 and CHOIR-175 as Finalizada, CHOIR-174 as En curso, and CHOIR-176 as Tareas por hacer.
- CHOIR-174's PR #62 is already merged into the selected base, with its CI checks successful. Jira's CHOIR-174 state is stale relative to GitHub; do not modify it as part of CHOIR-176.
- The selected base also includes merged PR #63 (CHOIR-175) and PR #64 (Spec Kit).

## Requested outcome and current behavior

Jira objective: verify that the resulting architecture meets CHOIR-168 and that the refactor preserved existing behavior.

Current audit evidence on the base:

- The existing `node tools/check-auth-boundaries.mjs` passes and protects selected auth, feature-public-API, formations, concerts, and transitions boundaries.
- A read-only graph scan of 75 production TypeScript files resolved 170 relative dependency edges and found no cycles.
- No production page under `src/app/pages` imports or injects `HttpClient`.
- Production cross-feature imports of internal infrastructure were not found; `app.config.ts` imports adapters as the composition root. Several specs import adapters to configure tests; those are not runtime architecture dependencies.
- `src/app/auth/login.page.ts`, `register.page.ts`, and `verify-email.page.ts` still declare inline templates. Login and verification also declare inline styles. The three auth pages are files directly under `src/app/auth`, rather than having page-specific folders. Registration has a stylesheet, but it is not colocated in a page-specific folder.
- Inline `@Component` templates in spec-only test hosts are test fixtures and are outside the production-template criterion.
- The production pages/components otherwise use external template files; some have no component-specific styles and should not receive empty stylesheets merely to satisfy a file-count rule.
- The auth routes are lazy-loaded in `src/app/app.routes.ts`; moving the page files must preserve those routes and public behavior.

## Scope and acceptance-criteria coverage

| Jira criterion                                                      | Current evidence / gap                                                                                                                   |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Dependencies directed toward domain                                 | Existing targeted boundary script passes; broaden automated checks across production layer imports.                                      |
| No cycles or imports into another feature's internal infrastructure | One-time graph scan found zero cycles and no production cross-feature infrastructure imports; add regression checks.                     |
| Each page/component has its own folder and external files           | Auth pages are the known exception; move them into dedicated folders and externalize their templates/styles.                             |
| No inline templates/styles                                          | Three production auth pages violate this; test-only fixture templates remain allowed.                                                    |
| Build and full tests pass                                           | Must run after changes; dependencies are absent in the isolated worktree.                                                                |
| No backend contract or behavior changes                             | Frontend-only structural and static-check changes; preserve auth service calls, form behavior, route paths, providers, and API adapters. |
| Diff has no functional changes unrelated to CHOIR-168               | Limit edits to auth page file organization/templates/styles, architecture validation, and this work item's records.                      |

## Architecture and contracts

- The composition root `src/app/app.config.ts` is an intentional exception for binding application ports to concrete adapters.
- Presentation pages/components must not depend on HTTP infrastructure; feature integration should use existing public contracts.
- Domain/application layering and cycle checks should exclude spec files and test fixtures, while checking all production TypeScript modules.
- No backend source or endpoint/DTO changes are in scope.

## Discrepancies and open questions

| Question or conflict                                                                                                                                                                                            | Impact / decision                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Generic `docs/development-workflow.md` describes `origin/124-integradora` as the frontend feature base, while CHOIR-168 child PRs and the user's explicit direction use `feature/CHOIR-168-frontend-hexagonal`. | Use the explicitly assigned CHOIR-168 base and PR target for this child ticket; do not redirect this branch to `124-integradora`.   |
| Jira still marks CHOIR-174 En curso, but PR #62 is merged to the selected base.                                                                                                                                 | Treat GitHub/base contents as evidence the code dependency is present; report Jira discrepancy and do not update another Jira item. |

No product-scope question blocks implementation.
