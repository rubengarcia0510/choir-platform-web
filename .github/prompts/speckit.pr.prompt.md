---
name: speckit.pr
description: Stage, commit, push, and open a pull request for a validated Jira work item against its agreed target branch.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Publish `${input:ticket}` by committing, pushing, and opening its pull request.

1. Read `.specify/work-items/<KEY>/plan.md`, `tasks.md`, `.github/copilot-instructions.md`, and `docs/development-workflow.md` to confirm the agreed PR target branch, passing validation evidence, and absence of unresolved blocking review findings. If review or validation is incomplete or failed, stop and report the blocker before committing.
2. Inspect the active branch/worktree, `git status`, and the complete diff (including untracked files). Never stage or commit unrelated edits, secrets, or ignored/generated artifacts (`node_modules`, `dist`, `package-lock.json` when untracked).
3. Stage only the files belonging to `${input:ticket}` and create a Conventional Commit (`<type>(${input:ticket}): <subject>`).
4. Push the branch to `origin` with `-u` (never force-push).
5. Check if a pull request already exists for the branch (`gh pr list --head <branch> --state all`). If no open PR exists, create one against the agreed target branch from `plan.md` (never assume `main`) with a concise summary, Jira reference, and recorded validation results.
6. Report the commit hash, pushed branch, and PR URL. Do not merge the PR or transition Jira to Done unless explicitly requested (`speckit.done` handles final verification and Jira transition).
