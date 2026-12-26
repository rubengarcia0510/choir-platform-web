---
name: speckit.validate
description: Validate a work item against its acceptance criteria and the repository's required checks.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Validate `${input:ticket}` against `.specify/work-items/<KEY>/spec.md`, `plan.md`, and `tasks.md`.

1. Map every acceptance criterion to a focused test or other direct evidence; do not use a proxy for required behavior.
2. Read repository instructions and run the smallest relevant tests first, followed by required architecture, format/lint, and build checks.
3. Inspect `git diff --check` and the complete diff for unrelated changes. Do not modify tests merely to obtain a passing result.
4. Record each exact command and outcome in `tasks.md`, including failures, skipped checks, environmental limits, and evidence gaps.
5. Report `PASS`, `FAIL`, or `BLOCKED` per criterion and check. A successful build does not imply that acceptance criteria passed.
6. Do not transition Jira or claim the work is Done in this stage.
