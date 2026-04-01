# FX Agent User Guide

This guide shows the simplest way to use FX Agent.

The main idea is:

1. read the portfolio
2. get one main move
3. preview before acting

## 1. Install And Open The MCP Server Folder

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm install
```

## 2. Quick Start With One Wallet

If you only want to check one wallet, use:

```bash
npm run demo -- --wallet 0xYOUR_WALLET --profile balanced
```

Good for:

- checking one wallet fast
- getting one recommendation
- seeing a safe execution preview

## 3. Save More Than One Wallet As One Portfolio

If your book is split across wallets, save them once.

```bash
npm run portfolio -- save --name my-book --wallets 0xWALLET_ONE,0xWALLET_TWO --note "main book"
```

You can list saved portfolios:

```bash
npm run portfolio -- list
```

You can delete one later:

```bash
npm run portfolio -- delete --name my-book
```

## 4. Read A Saved Portfolio

Once the portfolio is saved, use:

```bash
npm run demo -- --portfolio my-book --profile balanced
```

This is the best mode when:

- one wallet holds yield
- another wallet holds leverage
- you want one clear answer for the full book

## 5. How To Read The Output

### Portfolio Snapshot

This tells you:

- total value
- idle `fxUSD`
- total yield exposure
- total leverage exposure

### Wallets

In multi-wallet mode, this tells you:

- which wallet holds cash
- which wallet holds yield
- which wallet holds leverage
- which wallet has the highest risk

### Best Next Action

This is the most important part.

In multi-wallet mode, it starts with:

```text
Quick read:
- Wallet: 0x88ca...381C
- Move: Reduce BTC long leverage now
- Why: Risk level is 75% (high).
```

That is the main answer.

### Execution Preview

This stays simple:

- single-wallet view: can build a real preview
- multi-wallet view: tells you to go back to one wallet before execution

## 6. Best Way To Use FX Agent

Use this order:

### A. If You Have One Wallet

```bash
npm run demo -- --wallet 0xYOUR_WALLET --profile balanced
```

### B. If You Have More Than One Wallet

```bash
npm run portfolio -- save --name my-book --wallets 0xWALLET_ONE,0xWALLET_TWO
npm run demo -- --portfolio my-book --profile balanced
```

### C. When You Are Ready To Act

Go back to the one wallet that needs action.

```bash
npm run demo -- --wallet 0xTHE_WALLET_THAT_NEEDS_ACTION --profile balanced
```

This keeps execution clear and safe.

## 7. Real Example

Example portfolio shape:

- wallet A holds a small `fxSAVE` balance and idle `fxUSD`
- wallet B holds a BTC leverage position

Good result:

```text
Portfolio
- wallet A: small yield balance, low risk
- wallet B: BTC leverage, high risk

Best next action
- wallet B
- reduce BTC long leverage now
- because risk level is high
```

That is the correct behavior.

The system should not try to show many competing actions.

## 8. Simple Terms

For leverage, FX Agent uses plain words first:

- `You borrowed`
- `You locked`
- `Risk level`
- `Risk line` once live liquidation pricing is wired

It avoids pushing raw protocol words to the first screen.

## 9. Current Limits

Right now:

- portfolio execution is disabled
- only single-wallet execution preview is supported
- only one live execution path exists today
- there is no website yet

That is intentional for this MVP.
