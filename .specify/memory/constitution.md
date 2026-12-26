# CHOIR Spec Kit — Constitution

This constitution governs the repository prompts under `.github/prompts/speckit.*.prompt.md`.

## Source of truth

1. The current Jira work item is authoritative for scope, acceptance criteria, dependencies, and status.
2. A local ticket specification is an implementation snapshot. Record differences from Jira; do not silently choose between conflicting requirements.
3. Repository instructions, architecture, and existing behavior constrain implementation. At minimum, read `.github/copilot-instructions.md`, `docs/development-workflow.md`, and `docs/tickets/FRONTEND.md`.
4. If Jira or a required source cannot be read, state the limitation and do not invent missing requirements.

## Delivery principles

- Work on one explicitly identified feature, task, or subtask at a time.
- Keep scope surgical; preserve public contracts and behavior unless an approved criterion requires a change.
- Trace the existing implementation and tests before editing. Follow current architecture and avoid speculative abstractions.
- Preserve unrelated working-tree changes. Never reset, discard, or stage unrelated files.
- Do not weaken or remove tests to make a change pass. Report actual validation results.
- Keep analysis, plan, implementation, review, and validation as distinct gates. A later gate cannot claim an earlier one passed without its evidence.
- Do not commit, push, create a pull request, merge, or mutate Jira status unless the user requested that action.

## Artifacts

Store durable work-item artifacts in `.specify/work-items/<JIRA-KEY>/`:

- `analysis.md`: sources, current behavior, dependencies, risks, and unknowns.
- `spec.md`: refined, testable requirements and acceptance criteria.
- `plan.md`: chosen implementation approach and ordered validation plan.
- `tasks.md`: executable task list and completion evidence.

Link to an existing `docs/tickets/<JIRA-KEY>.md`; do not duplicate or overwrite it. Keep generated artifacts scoped to the ticket and update them when an approved requirement changes.

## Branch and completion gates

- Read the repository workflow and identify the ticket's assigned base and PR target. Do not assume `main`, `develop`, or another integration branch.
- Before changing branches or files, inspect the current branch and worktree. If unrelated local changes would be at risk, use a separate worktree or stop without disturbing them.
- A work item is eligible for Jira Done only when every acceptance criterion has evidence, required validation passes, blocking review findings are resolved, and the PR is merged into its agreed target when the repository workflow requires a PR.
- Before a Jira transition, read the current status and available transitions. Do not guess a transition ID or required field value. If a gate, required value, or permission is missing, leave Jira unchanged and report the blocker.
