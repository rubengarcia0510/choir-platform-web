---
name: speckit.done
description: Verify completion gates and move a fully integrated Jira work item to Done when authorized.
argument-hint: Jira key, for example CHOIR-175
agent: agent
---

Finalize `${input:ticket}`. This command may update Jira status only after verifying every gate below.

1. Read the current Jira status and acceptance criteria, the refined spec, recorded validation evidence, review findings, and the PR state.
2. Require all criteria to have evidence, required checks to pass, no unresolved blocking review findings, and the PR to be merged into the agreed target when repository workflow requires it.
3. If a gate is missing, failed, or unverifiable, leave Jira unchanged and report the exact blocker. Never equate an open/approved PR with a merged PR.
4. If all gates pass, inspect the currently available Jira transitions and their required fields. Select a transition to Done only when its meaning is unambiguous; never guess IDs or required values.
5. Apply the status change only because this command was explicitly invoked. If transition permissions, required user input, or Jira access are missing, stop without changing status.
6. Re-read Jira to verify the resulting status and report the Jira URL, merged PR, criteria evidence, checks, and any remaining non-blocking caveat.
