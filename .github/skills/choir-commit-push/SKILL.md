---
name: choir-commit-push
description: Use when asked to stage, commit, and push changes on a CHOIR repository branch using Conventional Commits and safe Git boundaries.
---

# CHOIR commit and push

Safely stage, commit, and push scoped changes without creating or modifying pull requests or mutating Jira unless explicitly requested.

## Preconditions

1. Inspect the active branch (`git branch --show-current`), `git status`, and `git diff --check`.
2. Do not commit directly to protected branches (`main`, `develop`, `124-integradora`) unless explicitly instructed by the user.
3. Preserve unrelated local edits. Never stage or commit secrets, `.env` files, `node_modules/`, `dist/`, or untracked `package-lock.json` files unless intentional.

## Steps

1. Review `git status` and `git diff --stat` to confirm only the intended files are included.
2. Stage only the scoped files (`git add <paths>`).
3. Create a Conventional Commit message (`<type>(<scope>): <subject>`, e.g. `feat(CHOIR-111): ...`, `fix(CHOIR-111): ...`, `docs(CHOIR-111): ...`, `refactor(CHOIR-111): ...`, `test(CHOIR-111): ...`).
4. Push to `origin`:
   - If the branch already tracks an upstream, run `git push`.
   - Otherwise, run `git push -u origin <branch>`.
   - Never force-push (`--force` or `--force-with-lease`) without explicit user confirmation.
5. Report the commit hash, branch name, pushed remote ref, and any files intentionally left unstaged. Do not open/merge a PR or change Jira status unless requested.
