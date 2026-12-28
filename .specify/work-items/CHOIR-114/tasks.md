# Implementation tasks

## Work item

- Jira key: CHOIR-114
- Plan: `.specify/work-items/CHOIR-114/plan.md`

## Tasks

| ID   | Task                                                                              | Depends on       | Files / boundaries                                                                 | Acceptance evidence                                                             | Status |
| ---- | --------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------ |
| T-01 | Verify page-to-restriction context for the selected and newly selected formation. | —                | `src/app/pages/formations/formations.page.spec.ts`                                 | AC-01 exact API context assertions pass.                                        | done   |
| T-02 | Verify stale proximity list response cannot contaminate the current formation.    | T-01             | `src/app/formations/proximity-constraints/proximity-constraints.component.spec.ts` | AC-01 current formation data remains rendered.                                  | done   |
| T-03 | Cover 5xx feedback and confirmed-state preservation in restriction components.    | —                | Proximity and physical restriction component specs                                 | AC-04 accessible error alert appears and confirmed data stays unchanged.        | done   |
| T-04 | Review the complete diff and map existing/new evidence to the refined criteria.   | T-01, T-02, T-03 | Ticket artifacts and all changed tests                                             | No duplicate backend coverage or unrelated changes; no blocking review finding. | done   |
| T-05 | Run focused, full, architecture, lint, and build checks; record exact outcomes.   | T-04             | Frontend validation commands                                                       | AC-07 results recorded without claiming CI before it runs.                      | done   |

## Completion evidence

- Acceptance criteria verified: AC-01 through AC-06 pass by the new focused integration/error tests and existing proximity, physical constraints, stage, and CHOIR-113 tests. AC-07 local suite, architecture, and build pass; repository-wide lint fails as recorded below. Hosted CI is pending a PR run.
- Tests and checks run:
  - `npm run test -- --watch=false --runner-config=C:\Users\Bangho\AppData\Local\Temp\choir114-vitest-sequential.config.mts --include=src/app/pages/formations/formations.page.spec.ts --include=src/app/formations/proximity-constraints/proximity-constraints.component.spec.ts --include=src/app/formations/physical-constraints/physical-constraints.component.spec.ts` — PASS, 3 files / 47 tests.
  - `npm run test:ci -- --runner-config=C:\Users\Bangho\AppData\Local\Temp\choir114-vitest-sequential.config.mts` — PASS, 43 files / 299 tests.
  - `npm run test:architecture` — PASS.
  - `npm run lint` — FAIL, Prettier reports 249 repository files. The changed component specs and ticket artifacts pass scoped Prettier; `formations.page.spec.ts` is among the repository's formatting failures and was kept surgical to avoid rewriting its unrelated baseline.
  - `npm run build` — PASS.
  - `git diff --check` — PASS.
  - The repository accessibility route audit was not run: no product UI/template/style changed; the tests assert semantic alert feedback.
- Review findings resolved: read-only review found no blocking issues; no production code or backend contract changed.
- PR / merge: [#71](https://github.com/rubengarcia0510/choir-platform-web/pull/71) is open against `develop`; GitHub Actions is in progress. Not merged.
- Jira status: En curso; leave unchanged until all completion gates pass and a merged PR exists.
