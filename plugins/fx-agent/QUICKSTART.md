# FX Agent Quick Start

This is the fastest way to try FX Agent.

The product does 3 things:

1. reads your wallet
2. gives one main move
3. shows a safe preview

## 1. Go To The Server Folder

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm install
```

## 2. Check One Wallet

```bash
npm run demo -- --wallet 0xYOUR_WALLET --profile balanced
```

You will see:

- Portfolio Snapshot
- Best Next Action
- Yield Opportunities
- Execution Preview
- Risk Alerts

## 3. Save More Than One Wallet As One Portfolio

```bash
npm run portfolio -- save --name my-book --wallets 0xWALLET_ONE,0xWALLET_TWO --note "main book"
```

Then read it:

```bash
npm run demo -- --portfolio my-book --profile balanced
```

## 4. Read The Answer

The most important part looks like this:

```text
Quick read:
- Wallet: 0x88ca...381C
- Move: Reduce BTC long leverage now
- Why: Risk level is 75% (high).
```

That is the main answer.

## 5. Keep It Simple

Use this rule:

1. portfolio view for understanding
2. one wallet view for action

Portfolio mode tells you which wallet matters first.

Single-wallet mode is where execution preview happens.

## 6. Useful Commands

Build:

```bash
npm run build
```

List saved portfolios:

```bash
npm run portfolio -- list
```

Delete a saved portfolio:

```bash
npm run portfolio -- delete --name my-book
```

## 7. Need More Help?

Read:

- [README.md](/Users/taowang/workspace/skills/plugins/fx-agent/README.md)
- [USER_GUIDE.md](/Users/taowang/workspace/skills/plugins/fx-agent/USER_GUIDE.md)
- [BEST_EXAMPLE.md](/Users/taowang/workspace/skills/plugins/fx-agent/BEST_EXAMPLE.md)
- [video-demo/README.md](/Users/taowang/workspace/skills/plugins/fx-agent/video-demo/README.md)
