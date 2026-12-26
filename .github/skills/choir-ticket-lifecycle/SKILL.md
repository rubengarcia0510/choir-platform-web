---
name: choir-ticket-lifecycle
description: Use when asked to take a CHOIR Jira feature, task, or subtask through analysis, refinement, planning, implementation, review, validation, and verified Done.
---

# CHOIR ticket lifecycle

Run the repository Spec Kit as one ordered workflow for the supplied Jira key. Do not merely describe the phases: execute each phase and carry its findings into the next. Continue without asking for confirmation between phases unless a material product decision, missing permission, or safety gate requires the user's input.

## Required context

Before acting:

1. Read `.specify/memory/constitution.md`, `.github/copilot-instructions.md`, `docs/development-workflow.md`, `docs/tickets/README.md`, and `docs/tickets/FRONTEND.md`.
2. Read the current Jira work item and its relevant parent, children, dependencies, and comments. Jira is authoritative for current scope and acceptance criteria.
3. Read the matching `docs/tickets/<KEY>.md`, if present. Treat it as a dated snapshot; record discrepancies instead of silently resolving them.
4. Inspect the active branch, complete working-tree status, and relevant worktrees. Preserve unrelated local changes. If a safe branch/worktree cannot be established, stop before editing.
5. If Jira or another required source is unavailable, state what could not be verified and do not invent facts.

## Chained phases

For each phase, read and apply its canonical prompt under `.github/prompts/`. Keep its artifacts in `.specify/work-items/<KEY>/`.

### 1. Analyze

Apply `speckit.analyze.prompt.md`. Trace current behavior, code ownership, public contracts, tests, dependencies, risks, and unknowns. Write/update `analysis.md`. Do not change product code.

### 2. Refine

Apply `speckit.refine.prompt.md`. Produce observable, testable acceptance criteria in `spec.md`, distinguish in/out of scope, and resolve material ambiguities before planning. Do not silently expand Jira scope or mutate Jira.

### 3. Plan

Apply `speckit.plan.prompt.md`. Determine the base and PR target from explicit ticket/project workflow instructions; never assume `main` or substitute an unavailable target without reporting it. Write/update `plan.md` and `tasks.md`. Do not change product code in this phase.

### 4. Implement

Apply `speckit.implement.prompt.md`. Execute tasks in dependency order on an isolated ticket branch/worktree based on the approved base. Preserve unrelated edits, make surgical changes, add focused tests, and record actual results. Do not weaken tests or change external contracts without approval.

If implementation reveals a material scope, contract, or domain-boundary conflict, stop implementation and return to analysis/refinement. Update affected artifacts before resuming.

### 5. Review

Apply `speckit.review.prompt.md` as a read-only review of the complete diff. Fix confirmed findings in the implementation phase, then repeat review on the updated diff. Do not declare review complete while blocking findings remain.

### 6. Validate

Apply `speckit.validate.prompt.md`. Map every acceptance criterion to direct evidence and run the focused tests followed by repository-required architecture, formatting/lint, and build checks. Record exact commands and outcomes. Report failures, skips, and environment limitations explicitly.

### 7. Done

Apply `speckit.done.prompt.md`. Require evidence for every criterion, passing required checks, no unresolved blocking review findings, and a merged PR to the agreed target when required by repository workflow.

Read Jira's current status and available transitions before any status change. Because this lifecycle was explicitly invoked through completion, update Jira to Done only when all gates pass and the Done transition is unambiguous. Never guess transition IDs or required field values. If any gate, permission, or required input is missing, leave Jira unchanged and report the blocker.

## Cross-phase rules

- Canonical stage prompts define each phase's detailed output requirements; follow them rather than creating duplicate or conflicting procedures.
- Persist and update `analysis.md`, `spec.md`, `plan.md`, and `tasks.md`; link to existing ticket docs instead of copying them.
- Keep each stage distinct and evidence-based. A build passing does not prove all acceptance criteria, and an approved/open PR is not a merged PR.
- Do not commit, push, create a PR, merge, or alter Jira fields other than the final status unless the user requested those operations.
- At completion, report the Jira key and URL, PR/merge state, acceptance-criterion evidence, validation results, and remaining blockers or caveats.
