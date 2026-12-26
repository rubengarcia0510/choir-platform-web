---
name: speckit.analyze
description: Analyze a Jira feature, task, or subtask and its repository context without implementing it.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Analyze work item `${input:ticket}`. Do not edit application code.

1. Read the current Jira item, its parent/children, relevant dependencies and comments, then read any matching `docs/tickets/<KEY>.md`. Jira is authoritative; record differences and source dates.
2. Read `.specify/memory/constitution.md`, `.github/copilot-instructions.md`, `docs/development-workflow.md`, and `docs/tickets/FRONTEND.md`.
3. Trace the existing behavior, public contracts, affected modules, tests, and relevant backend boundaries. Use repository code as evidence; do not infer missing endpoints or behavior.
4. Identify acceptance-criterion gaps, dependencies, risks, affected files, and decisions that need the user's/product owner's input. Distinguish facts from assumptions.
5. Create or update `.specify/work-items/<KEY>/analysis.md` from `.specify/templates/analysis-template.md`. Link to existing ticket documentation instead of copying it.
6. Stop before refining requirements or implementing. If Jira cannot be read or scope conflicts are material, record the blocker and ask only the specific question needed to proceed.
