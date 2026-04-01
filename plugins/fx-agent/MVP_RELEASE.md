# FX Agent MVP Release

Version: `0.2.0`

## What This Release Is

This is the first publishable MVP for FX Agent.

The product promise is simple:

`read my portfolio -> tell me one clear next move -> show a safe preview`

## Who This MVP Is For

This MVP is for a user who:

- already uses f(x)
- may have more than one wallet
- may hold yield in one wallet and leverage in another
- wants one clear answer instead of many dashboards

## What This MVP Does Well

- reads one wallet clearly
- reads more than one wallet as one portfolio
- saves a named portfolio for reuse
- shows `Yield Book` and `Leverage Book`
- gives one main recommendation
- explains the reason in plain English
- keeps execution preview simple and safe

## What This MVP Deliberately Does Not Do

- it does not try to manage every DeFi route
- it does not give many competing actions at once
- it does not execute from a multi-wallet portfolio view
- it does not learn from user behavior yet
- it does not have a website yet

## One-Sentence Product Rule

One portfolio view, one main move.

## Release Checklist

### Product

- [x] one simple product story
- [x] one main recommendation
- [x] plain-English leverage language
- [x] multi-wallet portfolio support
- [x] single-wallet execution preview

### Docs

- [x] main README
- [x] quick start
- [x] best example
- [x] detailed user guide
- [x] release notes

### Tooling

- [x] demo command
- [x] portfolio CLI
- [x] build script
- [x] smoke test
- [x] release bundle script

### Validation

- [x] single-wallet demo run
- [x] multi-wallet demo run
- [x] saved portfolio read
- [x] saved portfolio delete

## Known Gaps

- multi-wallet views still stop at recommendation and preview-only guidance
- only one live execution path exists today: `deploy idle fxUSD into fxSAVE`
- `Risk line` is not yet wired from live liquidation pricing
- there is still no memory layer for past user choices

## Recommended Publish Positioning

Use this positioning:

`FX Agent is the best-next-action copilot for f(x) portfolios.`

Do not lead with:

- portfolio operating system
- protocol router
- DeFi dashboard

Lead with:

- one clear next move
- plain-English risk
- multi-wallet clarity

## Release Artifact

You can build a simple release bundle with:

```bash
cd /Users/taowang/workspace/skills/plugins/fx-agent
node scripts/package-release.mjs
```

Expected output:

- `/Users/taowang/workspace/skills/plugins/fx-agent/release/fx-agent-v0.2.0/`
- `/Users/taowang/workspace/skills/plugins/fx-agent/release/fx-agent-v0.2.0.tar.gz`
