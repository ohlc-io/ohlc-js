import assert from "node:assert/strict";
import http from "node:http";
import { after, before, test } from "node:test";

import { OHLC, OHLCError } from "../dist/index.js";

let server;
let baseUrl;
let requests = [];
let responses = [];

before(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const url = new URL(req.url, "http://localhost");
      requests.push({
        method: req.method,
        path: url.pathname,
        query: Object.fromEntries(url.searchParams),
        headers: req.headers,
        body: raw ? JSON.parse(raw) : null,
      });
      const next = responses.shift() ?? { status: 200, body: { data: [], meta: { next_cursor: null } }, headers: {} };
      res.writeHead(next.status, { "Content-Type": "application/json", ...next.headers });
      res.end(JSON.stringify(next.body));
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

function reset() {
  requests = [];
  responses = [];
}
const queue = (status, body, headers = {}) => responses.push({ status, body, headers });
const client = () => new OHLC("test-key", { baseUrl });

test("requires an API key", () => {
  const saved = process.env.OHLC_API_KEY;
  delete process.env.OHLC_API_KEY;
  assert.throws(() => new OHLC(), /API key/);
  if (saved !== undefined) process.env.OHLC_API_KEY = saved;
});

test("reads the key from OHLC_API_KEY", async () => {
  reset();
  process.env.OHLC_API_KEY = "env-key";
  await new OHLC(undefined, { baseUrl }).quotes({ symbols: "XNAS:AAPL" });
  assert.equal(requests[0].headers.authorization, "Bearer env-key");
  delete process.env.OHLC_API_KEY;
});

test("dailyBars sends documented query params and parses the page", async () => {
  reset();
  queue(200, {
    data: [{ symbol: "XNAS:AAPL", instrument_id: "i1", exchange_mic: "XNAS", date: "2026-12-16", currency: "USD",
      open: "1.10", high: "1.20", low: "1.00", close: "1.15", volume: "1000" }],
    meta: { next_cursor: "abc" },
  }, { "X-Request-ID": "req-1", "X-Credits-Cost": "5", "X-Credits-Remaining": "12495" });
  const page = await client().dailyBars({ symbols: ["XNAS:AAPL", "XNAS:MSFT"], from: "2026-01-01", to: "2026-12-16",
    adjustment: "split", order: "desc", limit: 5 });
  const r = requests[0];
  assert.equal(r.method, "GET");
  assert.equal(r.path, "/v2/eod");
  assert.deepEqual(r.query, { symbols: "XNAS:AAPL,XNAS:MSFT", from: "2026-01-01", to: "2026-12-16", adjustment: "split", order: "desc", limit: "5" });
  assert.equal(r.headers.authorization, "Bearer test-key");
  assert.equal(page.data[0].close, "1.15");
  assert.equal(page.meta.next_cursor, "abc");
  assert.equal(page.requestId, "req-1");
  assert.equal(page.creditsCost, 5);
  assert.equal(page.creditsRemaining, 12495);
});

const cases = [
  [(c) => c.dailyBars({ symbols: "XNAS:AAPL" }), "/v2/eod"],
  [(c) => c.bars("5m", { symbols: "XNAS:AAPL" }), "/v2/bars"],
  [(c) => c.quotes({ symbols: "XNAS:AAPL" }), "/v2/quotes"],
  [(c) => c.trades({ symbols: "XNAS:AAPL", from: "2026-12-16", to: "2026-12-16" }), "/v2/trades"],
  [(c) => c.snapshot({ symbols: "XNAS:AAPL" }), "/v2/snapshot"],
  [(c) => c.movers({ direction: "losers" }), "/v2/movers"],
  [(c) => c.tickers({ q: "AA" }), "/v2/tickers"],
  [(c) => c.instruments({ q: "apple" }), "/v2/instruments"],
  [(c) => c.instrument("inst 1"), "/v2/instruments/inst%201"],
  [(c) => c.companies({ q: "apple" }), "/v2/companies"],
  [(c) => c.company("c1"), "/v2/companies/c1"],
  [(c) => c.marketStatus(), "/v2/market-status"],
  [(c) => c.marketCalendar({ exchanges: "XNAS" }), "/v2/calendar"],
  [(c) => c.dividends({ symbols: "XNAS:AAPL" }), "/v2/dividends"],
  [(c) => c.splits({ symbols: "XNAS:AAPL" }), "/v2/splits"],
  [(c) => c.corporateActions({ symbols: "XNAS:AAPL" }), "/v2/corporate-actions"],
  [(c) => c.financialStatements({ symbols: "XNAS:AAPL", statement: "income", period: "annual" }), "/v2/financials/statements"],
  [(c) => c.financialMetrics({ symbols: "XNAS:AAPL", metrics: ["pe_ratio"] }), "/v2/financials/metrics"],
  [(c) => c.earnings({ symbols: "XNAS:AAPL" }), "/v2/earnings"],
  [(c) => c.insiderTransactions({ symbols: "XNAS:AAPL", side: "acquisition" }), "/v2/insider-transactions"],
  [(c) => c.filings({ symbols: "XNAS:AAPL", forms: "10-K" }), "/v2/filings"],
  [(c) => c.filingSections("0000320193-25-000079"), "/v2/filings/0000320193-25-000079/sections"],
  [(c) => c.filingExhibits("0000320193-25-000079"), "/v2/filings/0000320193-25-000079/exhibits"],
  [(c) => c.news({ symbols: "XNAS:AAPL" }), "/v2/news"],
  [(c) => c.health(), "/v2/health"],
];

for (const [call, path] of cases) {
  test(`hits documented path ${path}`, async () => {
    reset();
    queue(200, { data: [], meta: { next_cursor: null } });
    const page = await call(client());
    assert.equal(requests[0].path, path);
    assert.deepEqual(page.data, []);
  });
}

test("single-object endpoints", async () => {
  reset();
  queue(200, { data: { id: "n1", title: "Headline" }, meta: {} });
  const item = await client().newsArticle("n1");
  assert.equal(requests[0].path, "/v2/news/n1");
  assert.equal(item.data.title, "Headline");
  queue(200, { data: { plan: "developer", credits: {} }, meta: {} });
  const usage = await client().usage();
  assert.equal(requests[1].path, "/v2/usage");
  assert.equal(usage.data.plan, "developer");
});

test("bars validates and sends interval", async () => {
  reset();
  assert.throws(() => client().bars("1w", { symbols: "XNAS:AAPL" }), /interval/);
  await client().bars("1h", { symbols: "XNAS:AAPL", session: "regular" });
  assert.deepEqual(requests[0].query, { interval: "1h", symbols: "XNAS:AAPL", session: "regular" });
});

test("camelCase options map to snake_case query params", async () => {
  reset();
  await client().financialStatements({ symbols: "XNAS:AAPL", companyIds: ["c1"], instrumentIds: undefined, asOf: "2026-01-01" });
  assert.deepEqual(requests[0].query, { symbols: "XNAS:AAPL", company_ids: "c1", as_of: "2026-01-01" });
});

test("screener posts a JSON body", async () => {
  reset();
  await client().screener([
    { field: "market_capitalization", operator: "gte", value: "1000000000" },
    { field: "sector", operator: "in", values: ["Technology"] },
  ], { sort: { field: "market_capitalization", direction: "desc" }, limit: 10 });
  const r = requests[0];
  assert.equal(r.method, "POST");
  assert.equal(r.path, "/v2/screener");
  assert.match(r.headers["content-type"], /application\/json/);
  assert.deepEqual(r.body.filters[1].values, ["Technology"]);
  assert.equal(r.body.limit, 10);
  await assert.rejects(() => client().screener([]), /filter/);
});

test("paginate follows meta.next_cursor", async () => {
  reset();
  queue(200, { data: [1], meta: { next_cursor: "c2" } });
  queue(200, { data: [2], meta: { next_cursor: null } });
  const seen = [];
  for await (const page of client().paginate((cursor) => client().dailyBars({ symbols: "XNAS:AAPL", order: "asc", cursor }))) {
    seen.push(...page.data);
  }
  assert.deepEqual(seen, [1, 2]);
  assert.equal(requests[0].query.cursor, undefined);
  assert.equal(requests[1].query.cursor, "c2");
  assert.equal(requests[1].query.order, "asc");
});

test("retries 429 honoring Retry-After", async () => {
  reset();
  queue(429, { title: "Rate limited", status: 429, code: "rate-limited", detail: "Slow down" }, { "Retry-After": "0" });
  queue(200, { data: [], meta: {} });
  await client().quotes({ symbols: "XNAS:AAPL" });
  assert.equal(requests.length, 2);
});

test("API errors raise OHLCError with problem details", async () => {
  reset();
  queue(401, { title: "Unauthorized", status: 401, code: "unauthorized", detail: "Invalid API key", request_id: "req-9" });
  await assert.rejects(() => client().quotes({ symbols: "XNAS:AAPL" }), (err) => {
    assert.ok(err instanceof OHLCError);
    assert.equal(err.status, 401);
    assert.equal(err.code, "unauthorized");
    assert.equal(err.requestId, "req-9");
    assert.match(err.message, /Invalid API key/);
    return true;
  });
  assert.equal(requests.length, 1);
});

test("gives up after maxRetries", async () => {
  reset();
  for (let i = 0; i < 3; i++) queue(503, { title: "Unavailable", status: 503, code: "unavailable", detail: "Try later" }, { "Retry-After": "0" });
  await assert.rejects(() => client().quotes({ symbols: "XNAS:AAPL" }), (err) => err.status === 503);
  assert.equal(requests.length, 3);
});
