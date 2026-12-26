# CHOIR-176 implementation plan

## Work item

- Jira key: CHOIR-176
- Spec: `.specify/work-items/CHOIR-176/spec.md`
- Base branch: `origin/feature/CHOIR-168-frontend-hexagonal` at `3b61337`
- PR target: `feature/CHOIR-168-frontend-hexagonal`
- Work branch: `feature/CHOIR-176-architecture-audit`

## Current behavior and boundaries

The existing architecture checker protects several prior ticket boundaries and passes. A production-only static scan found no current import cycles, no page HTTP usage, and no cross-feature private-infrastructure imports outside the composition root. The audit did find three authentication page classes with inline templates, two with inline styles, and no dedicated folders for those pages.

The current branch is based on the merged CHOIR-168 line. Keep `app.config.ts` as the adapter composition root. Exclude test files from runtime architecture graph and template checks.

## Chosen approach

Extend the repository's existing architecture validation with a focused production-source checker for dependency direction, cycles, cross-feature private infrastructure, and component file conventions. Move only login, registration, and email-verification pages into dedicated folders; extract their current templates/styles without changing behavior. Keep the existing auth boundary checker and avoid new dependencies.

## Ordered implementation steps

| Step | Change and expected result                                                                                                                                                                                       | Verification                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1    | Add production architecture assertions that fail on forbidden layer direction, import cycles, cross-feature infrastructure imports, inline component metadata, and missing external component templates/folders. | Run checker against baseline to confirm it identifies current auth-page violations while existing auth-boundary check passes. |
| 2    | Move auth pages, their tests, and registration stylesheet into `auth/login`, `auth/register`, and `auth/verify-email`; extract external HTML and SCSS, and update lazy imports.                                  | Focused auth page tests and checker.                                                                                          |
| 3    | Resolve any additional CHOIR-168 architecture defect surfaced by the checker, only if directly in scope.                                                                                                         | Relevant focused check/test and diff inspection.                                                                              |
| 4    | Run full tests, architecture checks, formatting/lint, build, and diff review.                                                                                                                                    | Record exact outcomes in `tasks.md`; no claim of completion when checks fail.                                                 |

## Risks and mitigations

- File moves can break lazy route imports or spec-relative imports; update all direct references and run focused page tests.
- Architecture checks must ignore test-only inline component fixtures and permit `app.config.ts` as a composition root to avoid false positives.
- Avoid changing auth submission, error, loading, route, or HTTP behavior while extracting templates/styles.
- Do not touch the user's modified `angular.json` in the main worktree.

## Validation plan

1. `node tools/check-auth-boundaries.mjs`
2. Focused auth page tests through the existing Vitest/Angular test runner.
3. `npm run test:architecture`
4. `npm run test:ci`
5. `npm run build`
6. `npm run lint` if available and applicable.
7. `git diff --check` and complete diff review against `origin/feature/CHOIR-168-frontend-hexagonal`.

## Exit gates

- [ ] Every AC in `spec.md` has direct evidence.
- [ ] Review has no unresolved blocking findings.
- [ ] Required validation passes.
- [ ] PR is merged into `feature/CHOIR-168-frontend-hexagonal` before CHOIR-176 is moved to Done.
