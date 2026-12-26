---
name: speckit.plan
description: Plan a bounded implementation for an analyzed and refined CHOIR work item.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Plan `${input:ticket}` from `.specify/work-items/<KEY>/spec.md`.

1. Confirm the spec is based on current Jira and has no unresolved decision that changes implementation.
2. Read the repository branching workflow and determine the assigned base and PR target from the ticket and project instructions. Do not silently substitute another branch when the assigned base is unavailable.
3. Trace the smallest set of code boundaries, files, tests, and documentation needed. Respect public contracts and domain ownership.
4. Create an ordered plan with task-level verification, dependencies, and risks using `.specify/templates/plan-template.md`; create/update `tasks.md` from its template.
5. Do not edit product code, switch branches, or create a branch in this stage.
6. Stop if the target branch, product decision, contract, or required acceptance evidence is unknown; state exactly what is needed.
