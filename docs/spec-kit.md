# CHOIR Spec Kit

Reusable, repository-aware Copilot prompts for taking a Jira feature, task, or subtask from discovery through verified completion. The kit does not replace Jira, ticket specifications, repository instructions, code review, or CI.

## Full lifecycle skill

Use the `choir-ticket-lifecycle` skill when the request is to carry one work item through the complete sequence. Ask Copilot to use the skill with the Jira key, for example: “Use the CHOIR ticket lifecycle skill for CHOIR-175 through verified Done.” It runs the stages below in order and stops for material decisions or unmet completion gates.

The individual `/speckit.*` prompt files remain available when only one stage is needed.

## Workflow

Run the prompts in order, passing the Jira key when prompted:

1. `/speckit.analyze` — inspect Jira and code; record current behavior, evidence, dependencies, risks, and unknowns. No product code changes.
2. `/speckit.refine` — turn approved scope into testable acceptance criteria. Resolve material product questions before proceeding.
3. `/speckit.plan` — determine the assigned branch base and PR target; create ordered tasks and validations. No product code changes.
4. `/speckit.implement` — execute the approved tasks in order, testing each coherent change.
5. `/speckit.review` — independently inspect the complete diff; report findings without editing.
6. `/speckit.validate` — verify every criterion and run the repository-required checks.
7. `/speckit.done` — verify all gates and, only then, transition Jira to Done.

Each stage is independently invocable. If implementation exposes a scope or contract gap, return to analysis/refinement and update the artifacts instead of making an unsupported assumption.

## Artifacts

Ticket-specific records live under `.specify/work-items/<JIRA-KEY>/`:

- `analysis.md`
- `spec.md`
- `plan.md`
- `tasks.md`

Templates are in `.specify/templates/`. Existing `docs/tickets/CHOIR-<KEY>.md` files remain the local implementation snapshot: link to them rather than copying or overwriting them. Jira remains authoritative.

## Safety and completion

- Read `.specify/memory/constitution.md` and the repository instructions before acting.
- Use the ticket's assigned integration branch and target; do not assume `main`. If the assigned base is absent, stop and report it rather than silently changing the target.
- Preserve unrelated local edits and isolate work when necessary.
- Do not commit, push, open or merge a PR, or mutate Jira unless the user requested that action.
- Done requires evidenced acceptance criteria, passing required validation, no unresolved blocking review findings, and a merged PR when the repository workflow requires one. `/speckit.done` leaves Jira unchanged if any gate cannot be verified.

## Repo-specific references

- Branching and releases: [`development-workflow.md`](./development-workflow.md)
- Ticket source and local snapshots: [`tickets/README.md`](./tickets/README.md)
- Frontend architecture and test conventions: [`tickets/FRONTEND.md`](./tickets/FRONTEND.md)
