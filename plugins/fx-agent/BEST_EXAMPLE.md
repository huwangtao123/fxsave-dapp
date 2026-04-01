# Best Example

This is the simplest good path for FX Agent right now.

Use it when:

- you have more than one wallet
- one wallet holds yield
- another wallet holds leverage
- you want one clear answer first

## Goal

Ask one question:

`What should I do with my portfolio right now?`

## Step 1: Check One Wallet

Start with one wallet first.

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm install
npm run demo -- --wallet 0xYOUR_WALLET --profile balanced
```

This shows:

- what is in the wallet
- the best next move
- why that move matters
- a safe preview

## Step 2: Save Two Or More Wallets As One Portfolio

If your book is split across wallets, save them once.

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm run portfolio -- save --name my-book --wallets 0xWALLET_ONE,0xWALLET_TWO --note "main book"
```

You can list saved portfolios any time:

```bash
npm run portfolio -- list
```

## Step 3: Read The Whole Portfolio

Now query the saved portfolio by name.

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm run demo -- --portfolio my-book --profile balanced
```

This gives you:

- one total portfolio view
- one table per wallet
- one best next move
- the exact wallet that needs attention first

## What Good Output Looks Like

The best output is short and clear.

Example:

```text
Quick read:
- Wallet: 0x88ca...381C
- Move: Reduce BTC long leverage now
- Why: Risk level is 75% (high).
```

That is the right shape.

The user should know in a few seconds:

1. which wallet matters first
2. what to do
3. why now

## Step 4: Only Then Go Back To One Wallet

Portfolio view is for understanding.

Execution is still wallet-by-wallet.

So after FX Agent tells you which wallet matters, go back to that wallet:

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent/mcp-server
npm run demo -- --wallet 0xTHE_WALLET_THAT_NEEDS_ACTION --profile balanced
```

Then use the single-wallet execution preview.

## Simple Rule

Use this order:

1. portfolio for understanding
2. single wallet for execution

That keeps the product simple and avoids sending the right action to the wrong wallet.
