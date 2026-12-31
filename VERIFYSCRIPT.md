# VerifyScript contracts

This branch adds VerifyScript contracts to TradingAgents. Check them with VerifyScript 0.0.24:

```sh
npm ci --ignore-scripts
npm run verify
```

The check verifies 136 functions and ends with no diagnostics. It takes a few minutes.

The contracts cover calculations for returns, volatility, indicators and optimization, dates and fiscal years, the text that tools and the terminal show, messages, budgets of the agents, and the line editor. A `@requires` clause names the inputs that a proof covers. Nothing checks callers that have no contract.

`verifyscript.tsconfig.json` leaves out the files that import JSON, directly or through another file. Some functions were split or rewritten so that VerifyScript can check them. They behave as before.

The types `int` and `NonNegativeInteger` come from `@verifyscript/core`. They are aliases of `number` and leave no trace at run time.

`npm run build && node --test verifyscript.test.mjs` calls more functions with generated inputs. These samples prove nothing. A test named `known failure` marks a property that the code breaks.
