---
name: full-stop
description: Same as full-send, but stops with the PR ready for the user to merge. Use when the user says "full stop" (even a closing "Full stop." that reads like emphasis), or when an autopilot or coordinator brief says to use it.
---

# Full Stop

Adapted from [tstack](https://github.com/t3dotgg/tstack) (MIT, Theo Browne).

Do the work of `full-send` and stop with the PR ready for the user to merge. Read
[full-send](../full-send/SKILL.md) and follow its steps, proof rules, review, babysitting,
"Deciding" and "Context", including its testing permission. Its merge permission does not
apply. The overrides below take precedence.

## No merging

You may commit, push, rebase, fix conflicts and use `--force-with-lease` on this task's
branch. Merging, auto-merge, a merge queue, pushing to the default branch and bypassing
branch protection stay with the user, and so does delegating any of those.

Disable existing auto-merge and take the PR out of any merge queue before work begins; check
again before each push. Report these changes. If you cannot prevent an automatic merge,
report that before going on.

## WIP on pushback

If the PR is open and the user pushes back in any way (disagrees with the approach, asks for
changes, flags an issue, or questions the diff), mark the PR as WIP immediately before you
investigate, edit code, or reply:

1. Convert the PR to a draft (`gh pr ready --undo` or your PR tool's draft action) if it is
   not already a draft, and add a `WIP:` prefix to the title if it does not already have one.
2. Confirm auto-merge is off and the PR is not in a merge queue.
3. If the PR is already merged or closed, stop and report that immediately.
4. If you cannot convert the PR to a draft, still add the `WIP:` prefix, disable auto-merge,
   and warn the user that the PR is still mergeable.

Report when you mark the PR as WIP or ready again. Keep the PR in draft with the `WIP:`
prefix while you discuss or iterate. When the pushback is resolved and the updated commits
are pushed, remove the `WIP:` prefix and mark the PR ready for review (`gh pr ready` or your
PR tool's ready action) so CI and review bots run on the new head before you stop at the
gate. If you hand back with an open question or unresolved pushback, leave the PR as a draft
with the `WIP:` prefix.

## Stop at the gate

full-send's merge gate is the readiness check; its merge step becomes this handoff. Proof
and review cover the final diff; recheck behaviour changes and meaningful conflict fixes
before handing off.

Fetch the target branch and check the live PR's head, base, checks, reviews and
mergeability. Confirm it is open, not a draft, and not set to merge without the user. If
someone else merged it, report that instead.

- **Ready to merge:** the merge gate passes, and the PR is not a draft or marked `WIP:`.
  Leave the PR open and unmerged.
- **Waiting for required approval:** only human approval remains, and the PR is not a draft
  or marked `WIP:`. Report it as `ready`.
- **Blocked:** what prevents readiness, what you tried, what is needed (full-send,
  "Deciding"). Keep the PR in draft with `WIP:` if pushback is unresolved.

Unwatch the PR before the handoff or a question. Report the PR link, final head, verdict,
proof, review outcome and remaining risks, and state whether the PR is still open, unmerged,
and in draft/WIP. A coordinator's builder sends its one line back as in full-send's "Report",
with `ready`.
