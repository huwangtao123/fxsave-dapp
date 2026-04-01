# FX Agent Design Brief

## Design Goal

Make the product feel like a portfolio operating system, not a DeFi control panel.

The UI should be simple at the top, dense when expanded, and always explain things in customer language first.

## Homepage Information Hierarchy

### 1. Portfolio Snapshot

Always first.

Show:

- total portfolio value
- Yield Book value
- Leverage Book equity
- idle fxUSD
- current risk level

### 2. Recommended Action

This is the center of gravity.

Show:

- one primary action
- why now
- expected upside
- main risk
- CTA: preview or execute

### 3. Yield Book

Condensed exposure rows:

- route name
- amount
- current yield
- pnl
- liquidity profile

### 4. Leverage Book

Condensed exposure rows:

- market
- side
- leverage
- pnl
- liquidation distance

### 5. Natural Language Input

Pinned input at the bottom or right rail:

- `What should I do with my portfolio right now?`
- `Put my idle fxUSD to work`
- `Reduce my BTC leverage risk`

## Language Rules

Default to customer wording:

- `Put idle fxUSD to work`
- `Reduce leverage risk`
- `Move from leverage to yield`

Expand to protocol wording only in:

- route detail drawers
- execution previews
- risk explanations

## Visual Rules

- Keep the top layer calm and simple.
- Keep the middle layer recommendation-heavy.
- Keep the bottom layer dense and inspectable.
- Use protocol badges as metadata, not primary labels.

## Warning States

- `ok`: neutral or muted
- `warning`: amber
- `critical`: red

Warnings should say what happens to the customer, not just what happens onchain.

## Anti-Patterns

- No protocol-first homepage.
- No dashboard full of equally weighted cards.
- No forcing the user to choose between Yield and Leverage before seeing the recommendation.
- No burying the best next action below portfolio tables.
