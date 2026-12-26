---
name: speckit.implement
description: Execute the approved work-item plan one task at a time, preserving scope and local changes.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Implement `${input:ticket}` from its approved `.specify/work-items/<KEY>/spec.md`, `plan.md`, and `tasks.md`.

1. Verify the current branch, intended base/PR target, and complete working-tree status before editing. Preserve unrelated local changes; do not stage or revert them. If safe isolation is needed, use a dedicated worktree.
2. If the plan or spec is missing, stale, or materially ambiguous, stop and return to the corresponding Spec Kit stage.
3. Execute tasks in dependency order. Read the relevant implementation and tests before each coherent change; follow repository architecture and keep the patch surgical.
4. Add/adjust focused tests for changed behavior. Never weaken existing tests, alter backend contracts without approval, or introduce unrelated CHOIR work.
5. Run the smallest relevant check after each task and record the actual result in `tasks.md`. Surface failures; do not report success-shaped fallbacks.
6. Do not commit, push, open/merge a PR, or update Jira unless the user requested that operation.
