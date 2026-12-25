# ohlc-js

TypeScript/JavaScript client for the [OHLC.io](https://ohlc.io) stock market data API (v2). ESM, typed, and built on native `fetch` (Node 18+). No runtime dependencies.

- Daily (end-of-day) bars, intraday bars, **15-minute delayed quotes** (not real-time SIP), trades, snapshots and top movers
- Dividends, splits and corporate actions
- Fundamentals: financial statements, financial metrics, earnings and insider transactions
- SEC filings, filing sections and exhibits
- News, reference data (tickers, instruments, companies), market status and calendar
- Screener, credit usage and data health

> **Data delay:** Exchange quotes are delayed at least 15 minutes. OHLC.io does not offer real-time or consolidated SIP data. Daily bars are end-of-day values, and intraday bars are delayed.

## Install

This repository provides `ohlc-js`. The examples below import `OHLC` from `ohlc-js` and call `api.dailyBars()`. If you installed the [JavaScript SDK from OHLC.io](https://ohlc.io/developers#sdks), use `@ohlc/io` and `api.daily()` instead.

From your Node.js project directory, clone the client into a sibling folder, build a package and install it.

```sh
git clone https://github.com/ohlc-io/ohlc-js.git ../ohlc-js
(cd ../ohlc-js && npm install && npm pack)
npm install ../ohlc-js/ohlc-js-0.1.0.tgz
```

`npm pack` runs the TypeScript build and includes `dist/index.js` in the archive. If the package version changes, use the filename printed by `npm pack`.

## Authentication

Create an API key in the [OHLC dashboard](https://ohlc.io/dashboard/keys) and set it as an environment variable. The client sends it as `Authorization: Bearer <OHLC_API_KEY>`. Keep keys on your server, never in browser code.

```sh
export OHLC_API_KEY=your_key
```

```ts
import { OHLC } from "ohlc-js";

const api = new OHLC();             // reads process.env.OHLC_API_KEY
const api2 = new OHLC("your_key");  // or pass the key explicitly
```

## Quickstart

```ts
import { OHLC } from "ohlc-js";

const api = new OHLC();

// Last 5 daily bars for Apple
const bars = await api.dailyBars({ symbols: "XNAS:AAPL", order: "desc", limit: 5 });
for (const bar of bars.data) console.log(bar.date, bar.close);

// Latest delayed quotes (at least 15 minutes delayed)
const quotes = await api.quotes({ symbols: ["XNAS:AAPL", "XNAS:MSFT"] });
console.log(quotes.data);

// Dividend history
const dividends = await api.dividends({ symbols: "XNYS:JNJ", order: "desc", limit: 10 });

// Annual income statements
const income = await api.financialStatements({ symbols: "XNAS:AAPL", statement: "income", period: "annual" });
```

Symbols are exchange-qualified as `MIC:TICKER` (for example `XNAS:AAPL`, `XNYS:BRK-B`). Bare tickers such as `AAPL` are also accepted and resolve to the exchange listing. See [Symbols & identifiers](https://ohlc.io/docs/symbols).

Prices and other numeric values are returned as decimal strings (or `null`), exactly as the API sends them.

## Pagination

List methods resolve to a `Page` with `data`, `meta`, `requestId`, `creditsCost` and `creditsRemaining`. `paginate()` follows `meta.next_cursor` until it is `null`. Cursors expire after one hour.

```ts
for await (const page of api.paginate((cursor) =>
  api.dailyBars({ symbols: "XNAS:AAPL", from: "2025-01-01", to: "2025-12-31", order: "asc", cursor }),
)) {
  if (page.meta.errors?.length) console.warn("Lookup warnings:", page.meta.errors);
  for (const bar of page.data) console.log(bar.date, bar.close);
}
```

## Methods

Every method maps to one documented endpoint in the [API reference](https://ohlc.io/docs/reference) and the [OpenAPI v2 contract](https://ohlc.io/specs/ohlc-v2-openapi.json). Options use camelCase names that map to the API's snake_case query parameters (`instrumentIds` → `instrument_ids`, `asOf` → `as_of`).

| Method | Endpoint | Notes |
| --- | --- | --- |
| `dailyBars(params)` | `GET /v2/eod` | `from`, `to`, `date`, `adjustment` (`raw`, `split`, `total_return`), `order`, `asOf`, `limit`, `cursor` |
| `bars(interval, params)` | `GET /v2/bars` | `interval` required: `1d`, `5m`, `1h`, `1m`. Intraday bars are on Pro and above; `1m` only for crypto and currency pairs |
| `quotes(params)` | `GET /v2/quotes` | Latest delayed quote per symbol (at least 15 minutes delayed) |
| `trades({ from, to, ... })` | `GET /v2/trades` | Trade prints for one UTC day |
| `snapshot(params)` | `GET /v2/snapshot` | Delayed quote, latest and previous session bars, change |
| `movers(params)` | `GET /v2/movers` | `gainers` or `losers`, `limit` 1 to 50 |
| `tickers(params)` | `GET /v2/tickers` | List or search tickers |
| `instruments(params)` | `GET /v2/instruments` | Look up by symbol, name, ISIN, CUSIP, FIGI, CIK or LEI |
| `instrument(id)` | `GET /v2/instruments/{id}` | Resolves to an `Item` |
| `companies(params)` | `GET /v2/companies` | Company profiles |
| `company(id)` | `GET /v2/companies/{id}` | Resolves to an `Item` |
| `marketStatus(params)` | `GET /v2/market-status` | Whether each exchange is open |
| `marketCalendar(params)` | `GET /v2/calendar` | Sessions and holidays |
| `dividends(params)` | `GET /v2/dividends` | By ex-date |
| `splits(params)` | `GET /v2/splits` | By execution date |
| `corporateActions(params)` | `GET /v2/corporate-actions` | Dividends, splits, spin-offs and more |
| `financialStatements(params)` | `GET /v2/financials/statements` | `statement`: `income`, `balance_sheet`, `cash_flow` |
| `financialMetrics(params)` | `GET /v2/financials/metrics` | Ratios, market cap, margins, growth |
| `earnings(params)` | `GET /v2/earnings` | Actuals, estimates, surprises |
| `insiderTransactions(params)` | `GET /v2/insider-transactions` | SEC Forms 4 and 5 |
| `filings(params)` | `GET /v2/filings` | SEC filings (U.S. companies) |
| `filingSections(filingId)` | `GET /v2/filings/{filing_id}/sections` | `filingId` is the SEC accession number |
| `filingExhibits(filingId)` | `GET /v2/filings/{filing_id}/exhibits` | Exhibits from the EDGAR index |
| `news(params)` | `GET /v2/news` | Pro and above |
| `newsArticle(id)` | `GET /v2/news/{id}` | Resolves to an `Item` |
| `screener(filters, options)` | `POST /v2/screener` | Pro and above |
| `usage()` | `GET /v2/usage` | Credit usage; costs no credits |
| `health()` | `GET /v2/health` | Dataset freshness |

For any other documented endpoint, use `api.request(method, path, { params, json })`.

Response row types (`EodBar`, `Quote`, `Dividend`, `Filing`, ...) are generated from the OpenAPI contract and exported from the package.

## Errors and retries

API errors are RFC 9457 problem documents and reject with `OHLCError`, which has `status`, `code`, `requestId`, `retryAfter` and the full `problem` body.

```ts
import { OHLC, OHLCError } from "ohlc-js";

try {
  await new OHLC().quotes({ symbols: "XNAS:AAPL" });
} catch (err) {
  if (err instanceof OHLCError) console.error(err.status, err.code, err.requestId, err.message);
}
```

- `401`: check your API key.
- `403`: your plan or key scope does not include the dataset.
- `422`: invalid parameters.
- `429`: rate limit or daily credits reached. The client retries up to `maxRetries` times (default 2), honoring `Retry-After` when it is 30 seconds or less.

See [Errors & retries](https://ohlc.io/docs/errors) and [Limits & access](https://ohlc.io/docs/limits).

## Plans

Dataset availability depends on your plan. See [pricing](https://ohlc.io/pricing). For AI assistants, OHLC.io also runs a hosted [MCP server](https://ohlc.io/docs/mcp).

## Examples

- [`examples/quickstart.mjs`](examples/quickstart.mjs)
- [`examples/quickstart.ts`](examples/quickstart.ts)
- [`examples/screener.mjs`](examples/screener.mjs)

## Development

```sh
npm install
npm run build   # tsc
npm test        # builds, then runs node --test against a local mock HTTP server
```

## License

[MIT](LICENSE) © OHLC.io
