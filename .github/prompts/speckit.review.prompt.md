---
name: speckit.review
description: Review the complete work-item diff for correctness, regressions, and scope violations without editing it.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Review `${input:ticket}` as a read-only reviewer.

1. Read the approved spec and plan, identify the correct base, and inspect the complete diff (including untracked files that belong to the work).
2. Check each acceptance criterion, error/state behavior, authorization, public contracts, architecture boundaries, tests, and unintended scope changes.
3. Do not edit files or fix findings. Report only actionable findings, ordered by severity, with file and line references plus the violated criterion or concrete failure scenario.
4. If there are no findings, state that explicitly and list any areas that could not be verified. Do not claim test/build success; validation belongs to the validate stage.
