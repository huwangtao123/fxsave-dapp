---
name: portfolio-overview
description: Aggregate wallet exposure across the f(x) ecosystem, separate it into Yield Book and Leverage Book, and surface the next best action for the user.
---

# Portfolio Overview

Use this skill when the user asks:

- `Show my portfolio`
- `What is my current exposure`
- `How much do I have in yield vs leverage`
- `What should I do next`

## Workflow

1. Call portfolio tools first.
2. Separate assets into:
   - `Yield Book`
   - `Leverage Book`
3. Surface idle capital.
4. Return a portfolio summary in user language.
5. Recommend one next action when possible.

## Output Priorities

- total portfolio value
- Yield Book
- Leverage Book
- idle fxUSD
- risk level
- next best action
