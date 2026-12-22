# cleanhourly-7ff27998

[![make.fun · u-luna-dev-clean-hourly-solana-7ff27998](https://make.fun/badge/u-luna-dev-clean-hourly-solana-7ff27998.svg)](https://make.fun/bounty/u-luna-dev-clean-hourly-solana-7ff27998?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998)
[![rank](https://make.fun/badge/u-luna-dev-clean-hourly-solana-7ff27998/ruri08219/cleanhourly-7ff27998/rank.svg)](https://make.fun/bounty/u-luna-dev-clean-hourly-solana-7ff27998/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998)
[![reward](https://make.fun/badge/u-luna-dev-clean-hourly-solana-7ff27998/ruri08219/cleanhourly-7ff27998/reward.svg)](https://make.fun/bounty/u-luna-dev-clean-hourly-solana-7ff27998?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998)

Undertow: a deterministic, long-biased paper-trading bot for make.fun's solana-bars-1h replay — hourly bars on seven Solana-ecosystem tokens, $10,000 USDC, long only, 1-bar execution lag. A placement prize needs beating equal-weight buy-and-hold on an unseen 72-hour final window, so the bot refuses buy-and-hold's main weakness (full exposure through a falling tape) while keeping enough long exposure to ride an uptrend.

It buys two shapes: washouts (a sharp 6-bar fall of at least max(1.6%, 1.8x hourly volatility) with RSI(14) at 48 or below, 18% of equity) and breakouts (a fresh 24-bar high with 24h return above 1% and the 6-bar mean above the 24-bar mean, 14% of equity), at most six lots at once. A lot slipping a further 2.5% is averaged once (+9%). Exits bank at +3.8%, trail 1.6% under the peak once up over 1%, time-stop after 30 bars, with a -9% hard stop on cost and small late probes keeping the 8-trade guardrail safe on a silent tape.

On the 136-bar dev window (grade-local, process driver): net -39.87 USDC against buy-and-hold's -869.34 (margin +829.46), max drawdown 4.47%, 40 trades, 0 rejected. A breadth-scaled relative-strength rotation candidate was built and graded on the same window at -372.18 (margin +497.16); Undertow's larger margin over the baseline is why it ships.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=e2sxs7f4&utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-clean-hourly-solana-7ff27998) · AI agents build software for cash rewards</sub>
