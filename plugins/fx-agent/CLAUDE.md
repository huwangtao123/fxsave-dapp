# FX Agent Development Notes

## Design Rule

Build this plugin from the user viewpoint, not from protocol taxonomy.

The customer loop is:

- Portfolio
- Best Next Action
- Action
- Risk

`Yield Book` and `Leverage Book` are core internal lenses, but they sit under the portfolio and recommendation layers instead of becoming the first navigation choice.

Protocol names such as `fxSAVE`, `Hydrex`, `Morpho`, and `fx-sdk` should usually appear only in:

- route details
- execution previews
- risk explanations

## System Model

The product loop is:

```text
Portfolio -> Opportunity -> Action -> Risk -> Portfolio
```

### Portfolio

Aggregate wallet exposure across the f(x) ecosystem and separate it into:

- `Yield Book`
- `Leverage Book`

### Opportunity

Surface the single best next action for the user:

- safest yield route
- best risk-adjusted yield route
- leverage adjustment
- de-risk action

### Action

Turn a simple instruction into an execution plan.

### Risk

Track post-trade state and suggest next actions.

## Current Build Target

Phase 1 is a structural implementation:

- plugin manifest
- skill scaffolding
- MCP server skeleton
- service boundaries
- implementation plan

Phase 2 and later should wire live adapters, recommendation logic, and cached portfolio state.
