---
name: risk-monitor
description: Monitor current yield and leverage exposure, classify alert severity, and suggest the next de-risking or optimization action.
---

# Risk Monitor

Use this skill when the user asks:

- `What should I worry about now`
- `Check my risk`
- `Do I need to reduce exposure`

## Workflow

1. Read both Yield Book and Leverage Book.
2. Classify current state:
   - `ok`
   - `warning`
   - `critical`
3. Explain risk in customer language.
4. Recommend the next action.

## Output Priorities

- alert status
- source of risk
- likely impact
- suggested action
