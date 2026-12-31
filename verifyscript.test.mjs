// Generated inputs for functions of TradingAgents, most of which VerifyScript cannot verify.
// Run with: npm run build && node --test verifyscript.test.mjs
// These inputs are samples and prove nothing. `breaks` marks a property that the code is known to break.
import assert from "node:assert/strict";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { findCounterexample } from "@verifyscript/core";
import { z } from "zod";

const dist = pathToFileURL(`${process.env.DIST ?? `${import.meta.dirname}/dist`}/`);
const load = (file) => import(new URL(file, dist).href);
const { indicatorsOf } = await load("compute/indicators.js");
const { evaluate } = await load("compute/expression.js");
const { projectCapped, ledoitWolf, meanVariance, riskParity } = await load("compute/optimize.js");
const { covariance, varianceShares } = await load("compute/portfolio.js");
const { riskOf, relativeOf } = await load("compute/risk.js");
const { correlate } = await load("compute/correlation.js");
const { dcfOf, waccOf } = await load("compute/valuation.js");
const { screenOf } = await load("compute/screen.js");
const dates = await load("contracts/dates.js");
const { citedIds, numberCitations } = await load("contracts/citations.js");
const { printable } = await load("contracts/printable.js");
const { message, formatBytes } = await load("contracts/messages.js");
const { agentHue, AGENT_HUES } = await load("contracts/agent-hues.js");
const { instrumentKey, parseInstrument } = await load("data/instrument-key.js");
const { odds } = await load("tools/prediction-markets.js");
const { prepare } = await load("tools/series.js");
const { shortened, oneLine } = await load("tools/tool-text.js");
const { ToolRegistry } = await load("tools/registry.js");
const { parseAgentFile } = await load("agents/agent-file.js");
const { decodeEntities } = await load("cli/entities.js");
const { openFence, stableSplit } = await load("cli/stream-split.js");
const { fenceAfter } = await load("cli/lex.js");
const { liveSource } = await load("cli/markdown.js");
const { openPicker, pickerKey } = await load("cli/form/picker-state.js");
const { insertText, moveLine } = await load("cli/line-editor.js");
const { fitted } = await load("cli/output.js");
const { matchText } = await load("cli/match.js");
const { fitFields, cut, tableCell } = await load("cli/rows.js");
const { default: stringWidth } = await import("string-width");

const find = (input, property, numRuns = 1500) => findCounterexample(input, property, { numRuns });
const holds = (name, input, property, numRuns) =>
  test(name, () => {
    const failure = find(input, property, numRuns);
    assert.equal(failure, undefined, failure && JSON.stringify(failure.input));
  });
const breaks = (name, input, property, numRuns) =>
  test(`known failure: ${name}`, (context) => {
    const failure = find(input, property, numRuns);
    assert.ok(failure, "no counterexample was found");
    context.diagnostic(JSON.stringify(failure.input));
  });

const pick = (integer, list) => list[integer(0, list.length - 1)];
const many = (integer, low, high, make) => Array.from({ length: integer(low, high) }, () => make(integer));
const text = (integer, parts, high) => many(integer, 0, high, (i) => pick(i, parts)).join("");
const day = (index) => new Date(Date.UTC(2025, 0, 1) + index * 864e5).toISOString().slice(0, 10);
const closes = (integer, count) => Array.from({ length: count }, () => integer(5_000, 15_000) / 100);
const priced = (label, values) => ({ label, dates: values.map((_, i) => day(i)), values, perYear: 252 });
const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
const bars = (values) => ({
  dates: values.map((_, i) => day(i)),
  highs: values.map((value) => value + 1),
  lows: values.map((value) => value - 1),
  closes: values,
});
const column = (values, request, name) => indicatorsOf(bars(values), [request], 0).columns[name];

// Indicators
const steady = (i) => ({ from: i(1_000, 20_000) / 100, step: i(1, 60) / 100 });
breaks("RSI stays between 0 and 100", steady, ({ from, step }) =>
  column(
    Array.from({ length: 30 }, (_, i) => Number((from + i * step).toFixed(2))),
    { name: "rsi" },
    "rsi_14",
  ).every((value) => value === null || (value >= 0 && value <= 100)),
);
const flat = (i) => ({ last: i(100, 20_000) / 100, step: i(1, 30) / 100 });
const leveled = ({ last, step }) => [
  ...Array.from({ length: 10 }, (_, i) => Number((last + i * step).toFixed(2))),
  ...Array(40).fill(last),
];
breaks(
  "the SMA of equal closes equals them",
  flat,
  (input) => column(leveled(input), { name: "sma", periods: [20] }, "sma_20").at(-1) === input.last,
);
breaks("Bollinger bands of equal closes have no %B", flat, (input) => {
  const { columns } = indicatorsOf(bars(leveled(input)), [{ name: "bollinger" }], 0);
  return Object.entries(columns).every(
    ([name, values]) => !/percent|_b$|pct_b/.test(name) || values.at(-1) === null,
  );
});
holds(
  "SMA lies within its window, but for rounding",
  (i) => ({ values: closes(i, 40) }),
  ({ values }) =>
    column(values, { name: "sma", periods: [20] }, "sma_20").every((value, at) => {
      const window = values.slice(Math.max(0, at - 19), at + 1);
      return value === null || (value >= Math.min(...window) - 1e-9 && value <= Math.max(...window) + 1e-9);
    }),
);

// The calculator
const names = [
  "1",
  "2.5",
  "x",
  "nope",
  "sum(x)",
  "mean(x)",
  "sqrt(4)",
  "nope(1)",
  "x[0]",
  "min(1,2)",
  "(1",
  ")",
  "",
];
const formula = (list) => (i) => ({
  source: many(i, 1, 4, (j) => pick(j, list)).join(pick(i, ["+", "-", "*", "/", "^", ","])),
});
const answers = ({ source }) => {
  const result = evaluate(source, { x: [1, 2, 3] });
  return "error" in result || typeof result.value === "number" || Array.isArray(result.value);
};
holds("evaluate returns a number, a list or an error", formula(names), answers);
breaks(
  "evaluate returns a number, a list or an error for inherited names",
  formula(["1", "valueOf(1)", "toString"]),
  (input) => {
    try {
      return answers(input);
    } catch {
      return false;
    }
  },
);

// Portfolios
const capped = (i) => ({ v: many(i, 2, 6, (j) => j(-200, 200) / 100), spare: i(0, 50) / 100 });
holds("projectCapped gives weights within the cap that sum to 1", capped, ({ v, spare }) => {
  const cap = Math.min(1, 1 / v.length + spare);
  const w = projectCapped(v, cap);
  return (
    near(
      w.reduce((a, b) => a + b, 0),
      1,
      1e-9,
    ) && w.every((x) => x >= 0 && x <= cap + 1e-12)
  );
});
const columns = (i) => {
  const rows = i(20, 40);
  return {
    columns: Array.from({ length: i(2, 4) }, () => Array.from({ length: rows }, () => i(-300, 300) / 10_000)),
  };
};
holds("covariance is symmetric with a diagonal of at least 0", columns, ({ columns }) => {
  const s = covariance(columns);
  return s.every((row, a) => row[a] >= 0 && row.every((x, b) => near(x, s[b][a], 1e-15)));
});
holds("ledoitWolf shrinks by 0 to 1", columns, ({ columns }) => {
  const { shrinkage } = ledoitWolf(columns);
  return shrinkage >= 0 && shrinkage <= 1;
});
holds("varianceShares sum to 1", columns, ({ columns }) => {
  const shares = varianceShares(
    covariance(columns),
    columns.map(() => 1 / columns.length),
  );
  return (
    !shares.length ||
    near(
      shares.reduce((a, b) => a + b, 0),
      1,
      1e-9,
    )
  );
});
const mix = (i) => ({ ...columns(i), method: pick(i, ["risk parity", "mean-variance"]) });
holds(
  "the optimizers give weights from 0 to 1 that sum to 1",
  mix,
  ({ columns, method }) => {
    const { sigma } = ledoitWolf(columns);
    const mu = columns.map((one) => one.reduce((a, b) => a + b, 0) / one.length);
    const w = method === "risk parity" ? riskParity(sigma) : meanVariance(sigma, mu, 0, 1);
    return (
      w === null ||
      (near(
        w.reduce((a, b) => a + b, 0),
        1,
        1e-9,
      ) &&
        w.every((x) => x >= 0 && x <= 1 + 1e-12))
    );
  },
  300,
);

// Risk
holds(
  "the maximum drawdown lies between -100 and 0",
  (i) => ({ values: closes(i, i(2, 60)) }),
  ({ values }) => {
    const risk = riskOf(priced("a", values));
    if ("error" in risk) return false;
    const depth = risk.max_drawdown === null ? 0 : risk.max_drawdown.depth_pct;
    return depth <= 0 && depth >= -100;
  },
);
holds(
  "a series has beta 1 and correlation 1 with itself",
  (i) => ({ values: closes(i, 70) }),
  ({ values }) => {
    const relative = relativeOf(priced("a", values), priced("b", values));
    return "error" in relative || (relative.beta === 1 && relative.correlation === 1);
  },
  300,
);
holds(
  "correlations lie between -1 and 1",
  (i) => ({ a: closes(i, 12), b: closes(i, 12) }),
  ({ a, b }) => {
    const result = correlate(
      [
        { label: "a", values: a },
        { label: "b", values: b },
      ],
      "returns",
    );
    return "error" in result || result.matrix.flat().every((x) => x === null || (x >= -1 && x <= 1));
  },
);

// Valuation
holds(
  "the WACC lies between the costs of debt and equity",
  (i) => ({
    risk_free_pct: i(0, 60) / 10,
    beta: i(0, 25) / 10,
    equity_risk_premium_pct: i(0, 80) / 10,
    cost_of_debt_pct: i(0, 120) / 10,
    tax_rate_pct: i(0, 40),
    equity_value: i(1, 1000),
    debt_value: i(0, 1000),
  }),
  (input) => {
    const result = waccOf(input);
    const costs = [result.cost_of_equity_pct, result.after_tax_cost_of_debt_pct];
    return result.wacc_pct >= Math.min(...costs) - 0.011 && result.wacc_pct <= Math.max(...costs) + 0.011;
  },
);
holds(
  "a DCF discounts later years more",
  (i) => ({
    flows: many(i, 1, 6, (j) => j(1, 1000)),
    discount_pct: i(5, 20),
    terminal_growth_pct: i(0, 4),
    net_debt: i(-100, 100),
  }),
  (input) => {
    const result = dcfOf(input);
    return (
      "error" in result ||
      result.flows.every((flow, i) => i === 0 || flow.discount_factor <= result.flows[i - 1].discount_factor)
    );
  },
);

// Dates
const dated = (i) => ({ date: day(i(-20_000, 20_000)), days: i(-800, 800) });
holds(
  "addDays and daysBetween agree",
  dated,
  ({ date, days }) => dates.daysBetween(date, dates.addDays(date, days)) === days,
);
holds("an added day is a calendar date", dated, ({ date, days }) =>
  dates.isCalendarDate(dates.addDays(date, days)),
);

// Texts and names
const count = (i) => ({
  count: pick(i, [i(0, 2_000), i(99_000, 101_000), i(999_000, 1_001_000), i(1e6, 2e9)]),
});
breaks(
  "a token count names each amount in the largest unit",
  count,
  ({ count }) => !/^\d{4,}(\.\d)?k/.test(message("app.tokens", { count })),
);
const bytes = (i) => ({ bytes: pick(i, [i(0, 2_000), 1_048_576 - i(0, 60), 1_073_741_824 - i(0, 60_000)]) });
breaks(
  "a size names each amount in the largest unit",
  bytes,
  ({ bytes }) => Number.parseFloat(formatBytes(bytes)) < 1024,
);
const counted = ["tool.markets", "tool.bars", "tool.rates", "tool.series", "tool.holders", "tool.plan"];
breaks(
  "a message about one thing uses the singular",
  (i) => ({ key: pick(i, [...counted, "tool.filings", "tool.statement"]), count: i(1, 3) }),
  ({ key, count }) =>
    /\b1 (\w+ )*\w+s\b/.test(message(key, { count, through: "?", latest: "?", quarter: "?" })) === false,
);
const share = (i) => ({ p: pick(i, [i(0, 1000) / 1000, i(0, 100) / 1e8, 1 - i(1, 100) / 1e8]) });
breaks("odds shows 100% only for a certain outcome", share, ({ p }) => p === 1 || odds(p) !== "100%");
breaks(
  "agentHue returns a hue or undefined",
  (i) => ({ name: pick(i, ["equity", "macro", "mine", "constructor", "x-1"]) }),
  ({ name }) => [undefined, ...Object.values(AGENT_HUES)].includes(agentHue(name)),
);
breaks(
  "decodeEntities leaves unknown names",
  (i) => ({ name: pick(i, ["foo", "bar", "constructor", "x1"]) }),
  ({ name }) => decodeEntities(`a &${name}; b`) === `a &${name}; b`,
);
holds(
  "citedIds returns existing ids once",
  (i) => ({ ids: many(i, 1, 4, (j) => `e${j(1, 9)}`) }),
  ({ ids }) => {
    const cited = citedIds(`x [${ids.join(", ")}]`, () => true);
    return cited.length === new Set(ids).size && ids.every((id) => cited.includes(id));
  },
);
breaks(
  "citedIds reads a range of one id",
  (i) => ({ from: i(1, 9), to: i(1, 9) }),
  ({ from, to }) => {
    let calls = 0;
    try {
      citedIds(`x [e${from}-e${to}]`, () => {
        if (++calls > 1_000) throw new Error("no end");
        return true;
      });
      return true;
    } catch {
      return false;
    }
  },
);
holds(
  "numberCitations leaves text without citations",
  (i) => ({ source: text(i, ["a", "[", "]", " ", "1", "e"], 8).replace(/\[e1+\]/g, "") }),
  ({ source }) => /\[[^\]]*e\d/.test(source) || numberCitations(source, []) === source,
);
const characters = ["a", "Z", " ", "\t", "\n", "\u0000", "\u009b", "\u200b", "é", "漢", "😀", "👩‍👩‍👧"];
holds(
  "printable changes nothing the second time",
  (i) => ({ source: text(i, characters, 12) }),
  ({ source }) => printable(printable(source)) === printable(source),
);
holds(
  "oneLine gives one trimmed line",
  (i) => ({ source: text(i, characters, 12) }),
  ({ source }) => {
    const line = oneLine(source);
    return !/[\n\t]/.test(line) && line === line.trim();
  },
);
holds(
  "shortened keeps the limit",
  (i) => ({ source: text(i, characters, 20), chars: i(1, 20) }),
  ({ source, chars }) => shortened(source, chars).length <= chars,
);
holds(
  "an instrument key is stable",
  (i) => ({ key: pick(i, ["AAPL", "fx:EURUSD", "crypto:BTC-USD", "7203.T", "future:ES", "brk.b"]) }),
  ({ key }) =>
    instrumentKey(parseInstrument(instrumentKey(key))) === instrumentKey(key) ||
    instrumentKey(instrumentKey(key)) === instrumentKey(key),
);

// The currency of an exchange rate
const pairs = ["EURUSD", "GBPUSD", "USDJPY", "AUDCAD"];
breaks(
  "prepare names the quote currency of a pair",
  (i) => ({ pair: pick(i, pairs), kind: pick(i, ["", "fx:"]) }),
  ({ pair, kind }) => {
    const input = {
      pair: `${kind}${pair}`,
      instrument: pair,
      basis: "ECB",
      from: day(0),
      through: day(1),
      complete: true,
      notes: [],
      dates: [day(0), day(1)],
      rates: [1, 2],
    };
    return prepare(input).currency === pair.slice(3);
  },
);

// The terminal
const rows = (i) => ({
  fence: pick(i, ["```", "````", "~~~"]),
  info: pick(i, ["", "ts", "npm i``` x"]),
  line: pick(i, ["", "a", "```", "~~~"]),
});
breaks("openFence follows the rule of fenceAfter", rows, ({ fence, info, line }) => {
  const lines = [`${fence}${info}`, line];
  const open = lines.reduce(fenceAfter, undefined);
  return (openFence(`${lines.join("\n")}\n`) === undefined) === (open === undefined);
});
holds(
  "stableSplit keeps the text",
  (i) => ({ source: many(i, 1, 6, (j) => pick(j, ["a", "", "- b", "  c", "# d"])).join("\n") }),
  ({ source }) => {
    const split = stableSplit(source);
    return (
      split === undefined || (split.head + split.rest).replace(/\s+/g, "") === source.replace(/\s+/g, "")
    );
  },
);
breaks(
  "liveSource reopens every kind of code block",
  (i) => ({ fence: pick(i, ["```", "~~~", "  ```"]) }),
  ({ fence }) =>
    /^ {0,3}(```|~~~)/.test(
      liveSource(`Intro\n\n${fence}py\n${"# load prices\nx = 1\n".repeat(300)}`).source,
    ),
);
breaks(
  "backspace removes the typed character from a search",
  (i) => ({ character: pick(i, ["a", "é", "漢", "😀"]) }),
  ({ character }) => {
    let state = openPicker([{ id: "a", label: "alpha" }], undefined, { filters: true });
    state = pickerKey(state, { input: character, key: {} }).state;
    return pickerKey(state, { input: "", key: { backspace: true } }).state.query === "";
  },
);
holds(
  "insertText keeps the cursor behind the text",
  (i) => ({ value: text(i, ["a", "b", "\n"], 6), added: text(i, ["x", "\r\n", "\t", "\u0000"], 4) }),
  ({ value, added }) => {
    const state = insertText({ value, cursor: value.length }, added);
    return state.cursor === state.value.length && state.value.startsWith(value);
  },
);
holds(
  "moveLine keeps the text and stays inside",
  (i) => ({ value: text(i, ["a", "b", "\n", "😀"], 8), down: i(0, 1) }),
  ({ value, down }) => {
    const state = moveLine({ value, cursor: value.length }, down ? "down" : "up");
    return (
      state === undefined || (state.value === value && state.cursor >= 0 && state.cursor <= value.length)
    );
  },
);
const words = (i) => ({
  source: pick(i, ["", "  "]) + many(i, 1, 6, (j) => pick(j, ["alpha", "beta", "c"])).join(" "),
  columns: i(8, 20),
  hang: i(0, 3),
});
breaks(
  "fitted keeps every character",
  words,
  ({ source, columns, hang }) =>
    fitted(source, columns, hang).replace(/\s+/g, "") === source.replace(/\s+/g, ""),
);
holds(
  "fitted without a hanging indent keeps every character",
  words,
  ({ source, columns }) => fitted(source, columns).replace(/\s+/g, "") === source.replace(/\s+/g, ""),
);
holds(
  "cut and tableCell keep their widths",
  (i) => ({ source: text(i, ["a", "漢", "é", "😀", " "], 12), cells: i(1, 12) }),
  ({ source, cells }) =>
    stringWidth(cut(source, cells)) <= cells &&
    stringWidth(tableCell(source, cells)) <= Math.max(cells, 1) + 1,
);
holds(
  "fitFields returns one text for each field",
  (i) => ({
    fields: many(i, 1, 5, (j) => ({ text: text(j, ["a", "bc", " "], 8), shrink: j(0, 3) })),
    width: i(1, 40),
  }),
  ({ fields, width }) => fitFields(fields, width).length === fields.length,
);
holds(
  "matchText finds a part of a text",
  (i) => ({ source: text(i, ["a", "b", "c", " "], 10), from: i(0, 4), size: i(1, 4) }),
  ({ source, from, size }) => {
    const query = source.slice(from, from + size).trim();
    return !query || matchText(query, source) !== undefined;
  },
);

// Tools and agents
test("known failure: a tool's text stays within the budget", async () => {
  const input = z.object({ n: z.number() });
  const registry = new ToolRegistry([
    { name: "t", description: "d", kind: "control", input, run: async ({ n }) => ({ text: "x".repeat(n) }) },
  ]);
  const output = async (n) =>
    (
      await registry.execute({ callId: "c", name: "t", args: { n } }, new Set(["t"]), {
        signal: new AbortController().signal,
        run: "r",
        step: 1,
      })
    ).output.length;
  assert.equal(await output(12_001), 12_001);
  assert.equal(await output(12_500), 12_000);
});
breaks(
  "a key that an agent file sets once is not set twice",
  (i) => ({ key: pick(i, ["colour", "size", "constructor"]) }),
  ({ key }) => {
    try {
      parseAgentFile("a.md", `---\nname: abc\ndescription: d\n${key}: x\n---\nbody`);
      return true;
    } catch (error) {
      return !error.message.includes("set twice");
    }
  },
);
holds(
  "a screen ranks at most the number asked for, in order",
  (i) => ({ rows: many(i, 1, 8, (j) => ({ value: j(0, 50) })), top: i(1, 5) }),
  ({ rows, top }) => {
    const current = rows.map(({ value }, i) => ({
      ciks: [`${i}`],
      name: `N${i}`,
      symbols: [`S${i}`],
      value,
      unit: "USD",
      unit_group: "USD",
      period_start: "2025-01-01",
      period_end: "2025-12-31",
      derivation: null,
      missing_because: null,
      accession: null,
    }));
    const { ranked } = screenOf({ current, rankBy: "value", order: "desc", top });
    return (
      ranked.length === Math.min(top, rows.length) &&
      ranked.every((row, i) => i === 0 || row.value <= ranked[i - 1].value)
    );
  },
);
