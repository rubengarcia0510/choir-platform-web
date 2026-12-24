---
name: speckit.refine
description: Refine a work-item request into scoped, testable acceptance criteria.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Refine `${input:ticket}` using `.specify/work-items/<KEY>/analysis.md`, the current Jira item, and the repository evidence.

1. Preserve the requested outcome; do not add adjacent work or implementation details without evidence.
2. Resolve wording into observable acceptance criteria with stable IDs (`AC-01`, ...), including relevant error, authorization, state, and accessibility behavior.
3. Separate in-scope, out-of-scope, dependencies, constraints, and unresolved decisions.
4. Do not edit Jira unless the user explicitly asks. If a Jira change is needed to make scope authoritative, present the exact proposed change and stop for that decision.
5. Write `.specify/work-items/<KEY>/spec.md` from `.specify/templates/spec-template.md`, linking rather than duplicating `docs/tickets/<KEY>.md`.
6. Do not plan or implement while material acceptance questions remain unanswered. Report the refined criteria and any remaining blocker.
