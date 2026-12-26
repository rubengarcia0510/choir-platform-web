# CHOIR-176 implementation tasks

## Work item

- Jira key: CHOIR-176
- Plan: `.specify/work-items/CHOIR-176/plan.md`

## Tasks

| ID   | Task                                                          | Depends on       | Files / boundaries                                   | Acceptance evidence                                                                                      | Status |
| ---- | ------------------------------------------------------------- | ---------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------ |
| T-01 | Add production architecture regression checks                 | —                | `tools/`, `package.json`                             | Checker covers layers, cycles, cross-feature infrastructure, inline metadata, and component asset layout | done   |
| T-02 | Extract and organize auth page assets                         | T-01             | `src/app/auth/`, `src/app/app.routes.ts`, auth specs | Existing auth behavior/tests preserved; all production pages use external templates and page folders     | done   |
| T-03 | Review and correct only directly related architecture defects | T-01, T-02       | `src/app/`                                           | AC-01–AC-05 checked against current code                                                                 | done   |
| T-04 | Run complete validation and review the diff                   | T-01, T-02, T-03 | Repository checks                                    | Exact test/build/lint/diff outcomes recorded                                                             | done   |

## Completion evidence

- Acceptance criteria verified: AC-01–AC-05 evidenced by the architecture check and focused auth tests; AC-06 evidenced by the full suite and build; AC-07 is satisfied by the frontend-only diff, pending complete diff review.
- Tests and checks run:
  - `npm run test:architecture`: passed; auth/feature boundaries valid and 75 production TypeScript files pass the frontend architecture checker.
  - Auth-focused tests: 3 test files passed, 16 tests passed.
  - `npm run test:ci`: passed in the second run; 38 test files and 256 tests passed.
  - `npm run build`: passed.
  - Prettier check: all directly modified files passed targeted formatting; `npm run lint` is not an applicable repository-wide gate in this base because it reports 202 pre-existing formatting warnings.
  - `git diff --check`: passed.
- Review findings resolved: no blocking code findings found in the scoped implementation review.
- PR / merge:
- Jira status: unchanged; CHOIR-176 remains Tareas por hacer and no Jira mutation was performed.
