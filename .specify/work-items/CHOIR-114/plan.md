# Implementation plan

## Work item

- Jira key: CHOIR-114
- Spec: `.specify/work-items/CHOIR-114/spec.md`
- Base branch: `develop` (`origin/develop` at `3d3004598b1b94d68db88db8b1afe4aab4a7a890`)
- PR target: `develop`

## Current behavior and boundaries

`FormationsPage` passes selection IDs to the proximity component and the combined mobility/visibility component. Existing component tests cover server-confirmed CRUD results, validation/authorization/not-found/conflict/network errors, state transitions, and semantic alert feedback. Proximity list sequencing and physical restriction stale-response guards exist in production code, but only the physical component has a stale-response test. Neither restriction component has a 5xx test. The page spec checks one physical context but not proximity context or context after a formation switch.

Production ownership and contracts are already complete. This plan changes tests only in `src/app/pages/formations/formations.page.spec.ts`, `src/app/formations/proximity-constraints/proximity-constraints.component.spec.ts`, and `src/app/formations/physical-constraints/physical-constraints.component.spec.ts` unless review identifies a failing invariant.

## Chosen approach

Extend the existing Angular component/page fixtures at the precise uncovered boundaries. Test selected formation IDs through the real page template, deliver proximity requests out of order after switching formations, and extend error evidence to server failures while asserting accessible feedback and unchanged confirmed data. Exercise a mobility update through the real page fixture and assert it leaves formation selection and locked stage positions intact. Reuse existing CRUD and CHOIR-113 rejection evidence.

## Ordered implementation steps

| Step | Change and expected result                                                                                                                           | Verification                                    |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1    | Add page-level assertions that proximity, mobility, and visibility requests receive the selected formation context and update on a formation change. | Focused formations page spec.                   |
| 2    | Add a proximity component test proving a late response from the previous formation is ignored.                                                       | Focused proximity component spec.               |
| 3    | Add 5xx error cases for proximity and physical restrictions; assert accessible alert feedback and preserved confirmed state.                         | Focused proximity and physical component specs. |
| 4    | Review the complete test and artifact diff against every AC; fix only confirmed test or coverage issues.                                             | Read-only review and `git diff --check`.        |
| 5    | Run focused tests, full test suite, architecture, lint, and build checks; record outcomes.                                                           | Exact commands and results in `tasks.md`.       |

## Risks and mitigations

- Risk: duplicate existing success/error tests. Mitigation: add only the page context, stale proximity response, and 5xx gaps identified in analysis.
- Risk: confusing local checks with CI evidence. Mitigation: report local results as local; CI remains unverified until a PR run is available.
- Risk: test-only change can still require accessibility evidence. Mitigation: retain/extend assertions against semantic `role="alert"` and existing accessible control labels; the repository route audit script is not required because no product UI changes.

## Validation plan

1. `npm run test -- --watch=false --include=src/app/pages/formations/formations.page.spec.ts --include=src/app/formations/proximity-constraints/proximity-constraints.component.spec.ts --include=src/app/formations/physical-constraints/physical-constraints.component.spec.ts`
2. `npm run test:ci`
3. `npm run test:architecture`
4. `npm run lint`
5. `npm run build`
6. `git diff --check`
