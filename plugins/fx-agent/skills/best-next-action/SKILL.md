---
name: best-next-action
description: Recommend the single best next action for the user's current f(x) portfolio by comparing Yield Book and Leverage Book states against the user's risk-reward profile.
---

# Best Next Action

Use this skill when the user asks:

- `What should I do with my portfolio right now`
- `What is my best next move`
- `What should I do with my idle fxUSD`
- `What should I change first`

## Workflow

1. Read the full portfolio first.
2. Compare current Yield Book and Leverage Book states.
3. Rank actions by customer value, not protocol novelty.
4. Return one primary recommendation.
5. Include rationale, expected upside, and main risk.

## Output Priorities

- one primary action
- one-line rationale
- expected reward
- main risk
- preview path
