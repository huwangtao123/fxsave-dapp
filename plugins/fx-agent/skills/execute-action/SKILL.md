---
name: execute-action
description: Turn a customer instruction or recommended route into an execution plan, with preview-first behavior and explicit execution boundaries.
---

# Execute Action

Use this skill when the user asks:

- `Execute this plan`
- `Move my idle fxUSD`
- `Reduce my leverage risk now`

## Workflow

1. Build an execution plan first.
2. Default to preview when intent is ambiguous.
3. Surface approvals only when needed.
4. Execute only after the plan is explicit.
5. Return post-trade checks.

## Output Priorities

- plan summary
- approvals
- ordered transactions
- expected result
- verification steps
