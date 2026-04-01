# FX Agent Implementation Plan

## Goal

Build one simple product for f(x) users that:

1. reads a user's portfolio
2. recommends one trusted next move
3. shows a safe preview before action
4. explains risk before and after action
5. gets better from real user choices

If you only want the simple version, read the next few sections.
The rest of this file is for builders.

## Start Here

If you are new, this is the product in one line:

`read my wallet -> tell me the best next move -> show me a safe preview`

That is the whole game.

## Roadmap Table, Simple Version

| Step | In Plain Words | Status | What The User Gets | What Still Needs Work |
| --- | --- | --- | --- | --- |
| 1 | set up the base product | completed | there is a real home for the product now | keep it stable |
| 2 | read the wallet well | in progress | user can ask `Show my portfolio` | improve coverage and save more user state |
| 3 | give one good suggestion | in progress | user can ask `What should I do right now` | improve ranking and memory |
| 4 | show a safe preview | in progress | user can preview before acting | add more route-specific previews |
| 5 | compare yield choices better | in progress | user can compare `fxSAVE`, Morpho vault, and Morpho lending | keep improving route quality |
| 6 | improve leverage advice | in progress | user gets better leverage help | build stronger leverage logic |
| 7 | make risk warnings better | in progress | user can ask `What should I worry about now` | tie warnings more tightly to suggested actions |
| 8 | learn from user choices | planned | advice gets better over time | add memory, evals, and acceptance tracking |
| 9 | bring in more outside data | planned | broader discovery without messy UX | expand inputs without turning into a feed |

## Now, Next, Later

### Now

- read the wallet well
- give one good suggestion
- show a safe preview
- explain risk in plain English

### Next

- improve yield advice
- improve leverage advice
- make warnings more useful
- learn from whether users take the advice

### Later

- bring in more outside signals
- support more routes
- keep the product simple while the data gets broader

## Rules

- one product, one plugin
- keep the surface simple
- keep execution centered on f(x)
- hide DeFi complexity unless the user asks for detail
- recommendation quality matters more than route count
- `do nothing` is a valid answer
- trust matters more than breadth in V1

## What V1 Must Handle

V1 only needs to handle these 4 user outcomes:

1. put idle `fxUSD` to work
2. move yield from one place to another
3. reduce leverage risk
4. hold current allocation

If a feature does not help one of those 4 things, it should wait.

## What Every Recommendation Must Show

Every recommendation must show:

- `action`
- `reason`
- `why_now`
- `expected_upside`
- `main_risk`
- `confidence`
- `evidence`
- `why_not_next_best`
- `preview_path`

If the product cannot explain those fields, it is not ready to recommend.

## Phase 1: Base Setup

Status: completed.

What this phase means:

- there is a real home for the product now
- the main skills exist
- the MCP server shape exists

Main work:

- create `fx-agent` plugin skeleton
- define top-level skills
- define MCP server boundaries
- write first product docs
- lay out the implementation phases

## Phase 2: Portfolio Basics

Status: in progress.

What this phase means:

- the product can read one wallet well
- the user can see what is in yield and what is in leverage
- the snapshot is good enough to support a recommendation

Main work:

- `get_portfolio_overview`
- `get_yield_book`
- `get_leverage_book`
- wallet exposure model
- simple state store

Done when:

- one wallet can be summarized into total exposure, idle `fxUSD`, Yield Book, and Leverage Book
- the skills can answer `Show my portfolio`
- the snapshot is useful for ranking, not just display

Done so far:

- live Base balance reads are working
- live Hydrex, Morpho, and leverage aggregation are wired
- `get_yield_book` and `get_leverage_book` exist
- one adapter failing no longer collapses the whole snapshot

## Phase 3: Recommendation

Status: in progress.

What this phase means:

- the user gets one main suggestion
- the product explains why
- the product can also say `do nothing`

Main work:

- `get_best_next_action`
- recommendation service contract
- ranking across Yield Book and Leverage Book
- support for the full recommendation fields
- explicit support for `hold current allocation`

Done when:

- the system can answer `What should I do with my portfolio right now`
- output includes one main recommendation
- output explains why it did not pick the next best option
- output can recommend `do nothing` when that is the right call

Done so far:

- `get_best_next_action` is implemented
- user profile overrides work for `conservative`, `balanced`, and `aggressive`
- every recommendation now includes a data-driven `reason` and `evidence`
- duplicate leverage reads were removed from the recommendation path

## Phase 4: Execution Preview

Status: in progress.

What this phase means:

- the user can preview before acting
- the product does not rush into execution
- the preview is tied to the recommendation

Main work:

- `build_execution_plan`
- `execute_plan`
- preview-first flow
- minimal adapters for the 4 V1 outcomes
- clear plan-only versus execute behavior

Done when:

- the user can say `Execute this action`
- a preview exists before execution
- `planOnly` stays the default
- at least one path exists for each V1 outcome

Done so far:

- execution is preview-first by default
- planner-backed previews are wired for `fxSAVE`, `Hydrex`, and `Morpho`
- confirmation is required before any execution step can continue
- `recommendationId` correctly wins when the user picks the chosen recommendation
- the first live execution path now exists for `deploy idle fxUSD into fxSAVE` through Bankr
- live execution skips `approve` when the current allowance already covers the amount

## Phase 5: Better Yield Choices

Status: in progress.

What this phase means:

- the product compares the current yield choices better
- the user can see why one route wins over another
- the ranking is based on real data, not just labels

Main work:

- `get_yield_opportunities`
- `compare_yield_routes`
- route adapters for `fxSAVE` and current lending or vault routes
- first risk-reward profile input model

Done when:

- the system can answer `Find the best yield opportunity for me`
- yield comparison improves recommendation quality
- output includes a route recommendation and a preview path

Done so far:

- `get_yield_opportunities` is implemented
- `compare_yield_routes` is implemented
- live Morpho vault APR, TVL, and liquidity reads are working
- `fxSAVE` and Morpho lending are still part of the comparison set
- Hydrex APR ranking is off for now because the APR is not reliable enough
- yield output now uses a simpler table-based presentation layer

## Phase 6: Better Leverage Help

Status: in progress.

What this phase means:

- the product gives better help for ETH and BTC leverage
- the user can see when to reduce risk, hold, or add
- leverage becomes as clear as yield

Main work:

- `get_leverage_positions`
- `get_leverage_opportunities`
- adapters for ETH and BTC leverage on Ethereum mainnet
- leverage-specific risk signals for reduce, hold, or resize decisions

Done when:

- the system can answer `Show my leverage risk`
- the system can recommend reduce, hold, or increase with a clear reason
- leverage comparison improves recommendation quality

Done so far:

- leverage scoring now uses leverage, visible liquidation buffer, and user risk profile
- leverage calls now resolve to `reduce now`, `trim or watch`, or `hold`
- `get_leverage_opportunities` now returns a simple user-facing view instead of raw JSON
- demo output now includes a dedicated leverage opportunities section

## Phase 7: Risk Warnings

Status: in progress.

What this phase means:

- the user can ask what matters right now
- warnings stay simple
- each warning points to a likely next move

Main work:

- `get_risk_profile`
- `get_position_alerts`
- risk levels across Yield Book and Leverage Book
- readable risk output for agent-first flows

Done when:

- the user can ask `What should I worry about now`
- the system returns `ok`, `warning`, or `critical` with a suggested next move
- the risk output ties back to portfolio actions, not just protocol numbers

Done so far:

- `get_risk_profile` is implemented
- `get_position_alerts` is implemented
- risk profile and alerts now use a human-readable format
- the demo wallet flow includes risk profile and risk alerts

## Phase 8: Learn From User Choices

Status: planned.

What this phase means:

- the product starts learning from real user decisions
- we can tell whether the advice is useful
- recommendations stop being guesswork

Main work:

- recommendation memory
- evals for portfolio, recommendation, and execution safety
- user decision logging
- recommendation acceptance tracking
- rejected recommendation analysis

Done when:

- the system can tell whether a recommendation was accepted or ignored
- the recommendation loop becomes measurable
- the team can track recommendation acceptance over time

Done so far:

- `mcp-server/scripts/smoke.mjs` makes portfolio, recommendation, and execution preview testing repeatable
- `mcp-server/scripts/demo-wallet.mjs` makes the current product easy to demo without a website

## Phase 9: More Outside Inputs

Status: planned.

What this phase means:

- the product can use more signals from outside f(x)
- those signals help ranking
- the user still sees one simple answer, not a noisy feed

Main work:

- cross-chain inputs
- signal ranking for wallet behavior and opportunity sourcing
- future protocol adapters

Done when:

- intelligence broadens beyond the f(x) surface
- action still routes back into the f(x) ecosystem when that is the right move
- more inputs improve ranking without turning the product into an information feed

## Main User Flow

This is the main flow the product should fully support:

1. `Show my portfolio`
2. `What should I do with my portfolio right now`
3. `Preview this action`
4. `Execute this plan`
5. `What changed and what should I watch now`

## Extra Flows

These are helpful side flows:

1. `Show my leverage risk`
2. `Find the best yield opportunity for me`
3. `Why this move`
4. `Should I do nothing right now`
