# FX Agent Product Brief

## One-Line Product

FX Agent is the best-next-action copilot for active f(x) portfolios.

It should answer one question better than anything else:

`What should I do with my portfolio right now?`

`Portfolio operating system` is the internal architecture, not the product promise.

## User

The first user is an active f(x) ecosystem participant who:

- holds fxUSD or related assets,
- may also run ETH or BTC leverage positions,
- already checks multiple protocol surfaces to understand exposure,
- does not want to think in protocol steps,
- wants a simpler way to manage and optimize exposure.

The first desperate user is not every holder. It is the user who already feels friction today because their book is split across yield routes, leverage positions, and wallet balances.

## Main Pain

Today the user has to mentally stitch together:

- wallet balances
- yield routes
- leverage positions
- protocol-specific dashboards
- transaction steps
- risk checks

This is fragmented and tiring. The problem is not lack of data. The problem is too many surfaces and too much protocol thinking.

## Status Quo

Today the user solves this with:

- protocol dashboards
- wallet apps
- manual notes
- memory

That is the real competitor. Not another AI agent.

## Product Wedge

The narrowest useful wedge is:

1. show my current portfolio,
2. tell me the best next move,
3. let me execute it,
4. tell me what changed after.

V1 should support only four recommendation types:

- deploy idle `fxUSD`
- rotate yield exposure
- reduce leverage risk
- do nothing, and explain why

## Core Product Loop

```text
Portfolio -> Best Next Action -> Execute -> Monitor -> Learn
```

## Books

The product has two internal books:

- `Yield Book`
- `Leverage Book`

These are not separate products. They are how the system organizes the user's exposure under one portfolio.

The customer should not have to choose between them before seeing the recommendation.

## What We Hide

The user should not need to start with:

- protocol names
- bridge steps
- approval logic
- SDK details
- vault mechanics

Those should appear only in previews, details, and debugging surfaces.

## What The User Sees

- their current exposure
- one recommended action
- why now
- expected upside
- main risk
- confidence
- why this move fits best right now
- a simple execution path

Use plain words before protocol words.

For leverage, prefer:

- `You borrowed`
- `You locked`
- `Risk level`
- `Risk line`

Keep labels like `LTV` or `Liquidation Brake` in details, not as the main surface.

## Trust Requirements

The product only works if the recommendation is trusted.

Every recommendation should include:

- one primary action
- one clear reason
- one-sentence rationale
- supporting evidence
- expected reward
- main risk
- confidence
- why this move fits the current book best

`Do nothing` must be a valid output. If the system always recommends activity, users will stop trusting it.

## North Star Metric

The first product metric is:

- percentage of sessions where the user accepts the primary recommendation

If recommendation acceptance is weak, adding more protocol surface is the wrong move.

## V1 Non-Goals

- being a general DeFi dashboard
- exposing every protocol route at the top level
- supporting every chain equally on day one
- maximizing protocol surface before recommendation quality exists
- turning intelligence into a user-facing feed before the recommendation engine earns trust

## 10-Star Version

The 10-star version feels like a real portfolio manager:

- it knows the user's current book
- it understands their risk style
- it recommends one next action with conviction
- it can execute cleanly
- it gets better based on prior decisions and results
