# Changelog

## 0.2.0

- Shipped the first real MVP shape for `fx-agent`.
- Added live portfolio reads across Base balances, `fxSAVE`, Morpho, and mainnet leverage.
- Added one trusted `best next action` flow with plain-English reasons and evidence.
- Added simpler leverage language: `You borrowed`, `You locked`, `Risk level`, and one main move.
- Added multi-wallet portfolio support with saved portfolio names.
- Added a portfolio CLI for `save`, `list`, and `delete`.
- Added a practical best-example guide for single-wallet and multi-wallet use.
- Kept execution simple: portfolio views are read-only, and execution preview stays single-wallet.

## 0.1.0

- Created the initial `fx-agent` plugin scaffold.
- Added a customer-facing product model centered on Portfolio, Yield, Leverage, Execution, and Risk.
- Added five task-oriented skill stubs.
- Added the initial MCP server skeleton with tool and service groupings.
- Added the first implementation plan for phased delivery.
- Refocused the top-level customer loop around `best-next-action`.
- Added `PRODUCT.md` and `DESIGN.md` to capture product and UI intent before implementation expands.
