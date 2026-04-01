# FX Agent

FX Agent helps you manage your f(x) wallet.

It does 3 simple things:

1. shows what you have
2. tells you the best next move
3. shows a safe preview before anything happens

The main question it tries to answer is:

`What should I do with my portfolio right now?`

There is no website yet.

That is on purpose.

Right now this product lives in:

- MCP tools
- agent skills
- terminal output

First make the advice good. Then make a website.

## Start Here

If you are new, this is the shortest version:

- give FX Agent your wallet
- let it read your positions
- get one clear suggestion
- check the preview
- decide whether to act or wait

If you want the fastest setup, read:

- [QUICKSTART.md](/Users/taowang/workspace/skills/plugins/fx-agent/QUICKSTART.md)

## Who It Is For

This is for someone who:

- already uses f(x)
- holds `fxUSD`, `fxSAVE`, or both
- may also have ETH or BTC leverage
- does not want to open many dashboards
- wants one clear answer, not ten tabs

## What It Does Right Now

Today FX Agent can:

- read your wallet
- show your current positions
- split them into `yield` and `leverage`
- give you one main suggestion
- explain why
- show a preview before any action
- show simple risk alerts
- build one live-ready execution path: `deploy idle fxUSD into fxSAVE` via Bankr

## How To Try It

The easiest way is the demo command.

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm install
npm run demo -- --wallet 0xYOUR_WALLET
```

Optional:

```bash
npm run demo -- --wallet 0xYOUR_WALLET --profile balanced
```

You can also read more than one wallet at once:

```bash
npm run demo -- --wallets 0xWALLET_ONE,0xWALLET_TWO --profile balanced
```

And if you saved a named portfolio, you can query it by name:

```bash
npm run demo -- --portfolio my-book --profile balanced
```

## What You Will See

The output is simple.

It uses short sections and small tables, not big JSON blobs.

For leverage, it uses plain words first:

- `You borrowed`
- `You locked`
- `Risk level`
- `Risk line` once liquidation pricing is wired in

Example sections:

1. Portfolio Snapshot
2. Best Next Action
3. Yield Opportunities
4. Execution Preview
5. Risk Profile
6. Risk Alerts

## What Works Best Right Now

Right now, FX Agent is best at:

- reading a wallet
- reading multiple wallets as one portfolio
- showing `fxUSD`, `fxSAVE`, yield, and leverage positions
- comparing `fxSAVE`, the Morpho vault, and Morpho lending
- giving one clear suggestion with a reason
- showing a safe preview instead of jumping straight to execution

## Roadmap, Simple Version

| Step | What It Means | Status |
| --- | --- | --- |
| 1 | set up the base product | done |
| 2 | read the wallet well | in progress |
| 3 | give one good suggestion | in progress |
| 4 | show a safe preview | in progress |
| 5 | compare yield choices better | in progress |
| 6 | improve leverage advice | in progress |
| 7 | make risk warnings better | in progress |
| 8 | learn from user choices | planned |
| 9 | bring in more outside data | planned |

## What Works Today

### Yield

Current yield choices:

- `fxSAVE`
- Morpho `fxUSD Agentic Stablecoin` vault
- Morpho lending for `fxUSD`

### Leverage

Current leverage reads:

- ETH leverage on mainnet
- BTC leverage on mainnet
- profile-aware leverage scoring for `conservative`, `balanced`, and `aggressive`
- simple leverage calls: `reduce now`, `trim or watch`, or `hold`

### Output

Current output:

- simple tables
- short reasons
- one main suggestion
- one clear first move

## What Is Not Built Yet

Not built yet:

- a website
- full live execution for every route
- memory of past user choices
- a feedback loop that improves advice over time
- broad outside intelligence across many protocols and chains

Right now, the only live execution path is:

- `deploy idle fxUSD into fxSAVE` through Bankr on Base

Everything else stays preview-only.

For multi-wallet portfolio views, FX Agent will still show the best next move, but execution preview stays disabled until you pick one wallet.

## Useful Commands

Build:

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm run build
```

Smoke test:

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
FX_AGENT_TEST_WALLET=0xYOUR_WALLET npm run smoke
```

Demo:

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm run demo -- --wallet 0xYOUR_WALLET
```

## For Builders

If you want the deeper product thinking, read:

- [QUICKSTART.md](/Users/taowang/workspace/skills/plugins/fx-agent/QUICKSTART.md)
- [MVP_RELEASE.md](/Users/taowang/workspace/skills/plugins/fx-agent/MVP_RELEASE.md)
- [USER_GUIDE.md](/Users/taowang/workspace/skills/plugins/fx-agent/USER_GUIDE.md)
- [PRODUCT.md](/Users/taowang/workspace/skills/plugins/fx-agent/PRODUCT.md)
- [DESIGN.md](/Users/taowang/workspace/skills/plugins/fx-agent/DESIGN.md)
- [IMPLEMENTATION_PLAN.md](/Users/taowang/workspace/skills/plugins/fx-agent/IMPLEMENTATION_PLAN.md)
- [BEST_EXAMPLE.md](/Users/taowang/workspace/skills/plugins/fx-agent/BEST_EXAMPLE.md)
- [video-demo/README.md](/Users/taowang/workspace/skills/plugins/fx-agent/video-demo/README.md)

If you want the code, go to:

- [mcp-server](/Users/taowang/workspace/skills/plugins/fx-agent/mcp-server)
