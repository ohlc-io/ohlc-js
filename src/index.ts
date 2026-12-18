/**
 * TypeScript/JavaScript client for the OHLC.io stock market data API (v2).
 *
 * Exchange quotes are delayed at least 15 minutes; OHLC.io does not provide
 * real-time or consolidated SIP data. Prices are decimal strings and are
 * returned verbatim.
 *
 * Uses native `fetch` (Node 18+).
 */

import type {
  Bar,
  CalendarDay,
  Company,
  CorporateAction,
  DataHealth,
  Dividend,
  EarningsReport,
  EodBar,
  Filing,
  FilingExhibit,
  FilingSection,
  FinancialMetric,
  FinancialStatement,
  InsiderTransaction,
  Instrument,
  MarketStatus,
  Mover,
  NewsArticle,
  Quote,
  ScreenerRow,
  Snapshot,
  Split,
  Ticker,
  Trade,
  Usage,
} from "./models.js";

export type * from "./models.js";

export const DEFAULT_BASE_URL = "https://api.ohlc.io";
const USER_AGENT = "ohlc-js/0.1.0 (+https://github.com/ohlc-io/ohlc-js)";
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const MAX_RETRY_WAIT_SECONDS = 30;

export type Symbols = string | readonly string[];
export type Order = "asc" | "desc";
export type Adjustment = "raw" | "split" | "total_return";
export type Interval = "1d" | "5m" | "1h" | "1m";

export interface Meta {
  as_of?: string;
  next_cursor?: string | null;
  coverage?: unknown;
  errors?: unknown[];
  [field: string]: unknown;
}

export interface Page<T> {
  data: T[];
  meta: Meta;
  status: number;
  requestId: string | null;
  creditsCost: number | null;
  creditsRemaining: number | null;
  headers: Headers;
}

export interface Item<T> {
  data: T;
  meta: Meta;
  status: number;
  requestId: string | null;
  creditsCost: number | null;
  creditsRemaining: number | null;
  headers: Headers;
}

export interface OHLCOptions {
  /** API base URL. Defaults to https://api.ohlc.io. */
  baseUrl?: string;
  /** Per-request timeout in milliseconds. Defaults to 30000. */
  timeoutMs?: number;
  /** Retries for 429/500/502/503/504 responses. Defaults to 2. */
  maxRetries?: number;
  /** Custom fetch implementation (defaults to global fetch). */
  fetch?: typeof fetch;
}

export interface RequestOptions {
  params?: Record<string, unknown>;
  json?: unknown;
}

export class OHLCError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly requestId: string | null;
  readonly retryAfter: number | null;
  readonly problem: Record<string, unknown>;

  constructor(
    message: string,
    init: {
      status?: number;
      code?: string | null;
      requestId?: string | null;
      retryAfter?: number | null;
      problem?: Record<string, unknown>;
    } = {},
  ) {
    super(message);
    this.name = "OHLCError";
    this.status = init.status ?? 0;
    this.code = init.code ?? null;
    this.requestId = init.requestId ?? null;
    this.retryAfter = init.retryAfter ?? null;
    this.problem = init.problem ?? {};
  }
}

type Query = Record<string, unknown>;

function csv(value: Symbols | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string") return value;
  const items = value.map((v) => String(v).trim());
  if (!items.length || items.some((v) => !v)) throw new TypeError("Pass at least one non-empty value.");
  return items.join(",");
}

function intHeader(headers: Headers, name: string): number | null {
  const value = headers.get(name);
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function retryAfterSeconds(headers: Headers): number | null {
  const value = headers.get("Retry-After");
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function envApiKey(): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.OHLC_API_KEY;
}

// ---------------------------------------------------------------- param types

interface PageParams {
  limit?: number;
  cursor?: string;
}
interface SymbolParams {
  symbols?: Symbols;
  instrumentIds?: Symbols;
}
interface PointInTime {
  asOf?: string;
  symbolAt?: string;
}
interface Range {
  /** Maps to the `from` query parameter (YYYY-MM-DD). */
  from?: string;
  /** Maps to the `to` query parameter (YYYY-MM-DD). */
  to?: string;
}

export interface DailyBarsParams extends PageParams, SymbolParams, PointInTime, Range {
  date?: string;
  adjustment?: Adjustment;
  order?: Order;
  exchanges?: Symbols;
  types?: Symbols;
  revisions?: "latest" | "all";
}
export interface BarsParams extends PageParams, SymbolParams, PointInTime, Range {
  date?: string;
  session?: "regular" | "all";
  adjustment?: Adjustment;
  order?: Order;
}
export interface QuotesParams extends PageParams, SymbolParams, PointInTime {}
export interface TradesParams extends PageParams, SymbolParams, PointInTime {
  from: string;
  to: string;
  order?: Order;
}
export interface SnapshotParams extends SymbolParams, PointInTime {}
export interface MoversParams {
  direction?: "gainers" | "losers";
  limit?: number;
  exchanges?: Symbols;
  minPrice?: string | number;
  minVolume?: string | number;
  date?: string;
}
export interface TickersParams extends PageParams {
  q?: string;
  types?: Symbols;
  assetTypes?: Symbols;
  exchanges?: Symbols;
  countries?: Symbols;
  active?: "true" | "false" | "all";
  date?: string;
  cik?: string;
  figi?: string;
  order?: Order;
}
export interface InstrumentsParams extends PageParams, SymbolParams {
  q?: string;
  assetType?: "equity" | "etf" | "mutual_fund" | "crypto" | "forex" | "index" | "bond";
  status?: "active" | "delisted" | "expired" | "inactive" | "all";
  exchanges?: Symbols;
  countries?: Symbols;
  identifierType?: "isin" | "cusip" | "figi" | "cik" | "lei";
  identifier?: string;
  asOf?: string;
}
export interface ByIdParams {
  asOf?: string;
  effectiveDate?: string;
}
export interface CompaniesParams extends PageParams, SymbolParams {
  companyIds?: Symbols;
  q?: string;
  countries?: Symbols;
  asOf?: string;
}
export interface MarketStatusParams extends PageParams {
  exchanges?: Symbols;
}
export interface CalendarParams extends PageParams {
  exchanges?: Symbols;
  date?: string;
}
export interface CorporateActionParams extends PageParams, SymbolParams, Range {
  exchanges?: Symbols;
  order?: Order;
  asOf?: string;
  types?: Symbols;
}
export interface CompanyScoped {
  companyIds?: Symbols;
}
export interface StatementsParams extends PageParams, SymbolParams, CompanyScoped, Range {
  statement?: "income" | "balance_sheet" | "cash_flow";
  period?: "quarterly" | "semiannual" | "annual";
  order?: Order;
  asOf?: string;
}
export interface MetricsParams extends PageParams, SymbolParams, CompanyScoped, Range {
  metrics?: Symbols;
  order?: Order;
  asOf?: string;
}
export interface EarningsParams extends PageParams, SymbolParams, CompanyScoped, Range {
  status?: "estimated" | "confirmed" | "reported" | "cancelled";
  order?: Order;
  asOf?: string;
}
export interface InsiderParams extends PageParams, SymbolParams, CompanyScoped, Range {
  side?: "acquisition" | "disposition";
  order?: Order;
  asOf?: string;
}
export interface FilingsParams extends PageParams, SymbolParams, Range {
  forms?: Symbols;
  periodFrom?: string;
  periodTo?: string;
  order?: Order;
  asOf?: string;
}
export interface FilingPartParams extends PageParams {
  order?: Order;
  asOf?: string;
}
export interface NewsParams extends PageParams, SymbolParams, Range {
  q?: string;
  topics?: Symbols;
  languages?: Symbols;
  order?: Order;
  asOf?: string;
}
export type ScreenerFilter =
  | { field: string; operator: "gt" | "gte" | "lt" | "lte" | "eq"; value: string }
  | { field: "sector" | "industry" | "country" | "exchange" | "asset_type" | string; operator: "in" | "not_in"; values: string[] };
export interface ScreenerOptions {
  sort?: { field: string; direction?: Order };
  currency?: string;
  asOf?: string;
  limit?: number;
  cursor?: string;
}

export class OHLC {
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly maxRetries: number;
  readonly #key: string;
  readonly #fetch: typeof fetch;

  /**
   * Create a client. If `apiKey` is omitted, `OHLC_API_KEY` is read from the environment.
   * The key is sent as `Authorization: Bearer <OHLC_API_KEY>`.
   */
  constructor(apiKey?: string, options: OHLCOptions = {}) {
    const key = (apiKey ?? envApiKey() ?? "").trim();
    if (!key) throw new TypeError("An OHLC API key is required. Pass apiKey or set OHLC_API_KEY.");
    const maxRetries = options.maxRetries ?? 2;
    if (!Number.isInteger(maxRetries) || maxRetries < 0) throw new RangeError("maxRetries must be an integer >= 0.");
    const fetchImpl = options.fetch ?? globalThis.fetch;
    if (typeof fetchImpl !== "function") throw new Error("Global fetch is not available. Use Node 18+ or pass options.fetch.");
    this.#key = key;
    this.#fetch = fetchImpl;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.maxRetries = maxRetries;
  }

  /** Send a raw request to a `/v2` path. Use for documented endpoints without a typed method. */
  async request<T = unknown>(method: string, path: string, options: RequestOptions = {}): Promise<{ body: T; status: number; headers: Headers }> {
    const url = new URL(this.baseUrl + (path.startsWith("/") ? path : "/" + path));
    for (const [key, value] of Object.entries(options.params ?? {})) {
      if (value === undefined || value === null) continue;
      url.searchParams.set(key, Array.isArray(value) ? value.join(",") : String(value));
    }
    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: "Bearer " + this.#key,
      "User-Agent": USER_AGENT,
    };
    let body: string | undefined;
    if (options.json !== undefined) {
      body = JSON.stringify(options.json);
      headers["Content-Type"] = "application/json";
    }

    for (let attempt = 0; ; attempt++) {
      let response: Response;
      try {
        response = await this.#fetch(url, {
          method: method.toUpperCase(),
          headers,
          body,
          redirect: "error",
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (error) {
        throw new OHLCError(`Could not reach ${this.baseUrl}: ${error instanceof Error ? error.message : String(error)}`);
      }
      const text = await response.text();
      let parsed: unknown = null;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = null;
      }
      if (response.ok) return { body: parsed as T, status: response.status, headers: response.headers };

      const retryAfter = retryAfterSeconds(response.headers);
      if (attempt < this.maxRetries && RETRY_STATUSES.has(response.status)) {
        const wait = retryAfter ?? 2 ** attempt;
        if (wait <= MAX_RETRY_WAIT_SECONDS) {
          await sleep(wait * 1000);
          continue;
        }
      }
      const problem = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
      const message =
        (typeof problem.detail === "string" && problem.detail) ||
        (typeof problem.title === "string" && problem.title) ||
        `OHLC API request failed with HTTP ${response.status}`;
      throw new OHLCError(message, {
        status: response.status,
        code: typeof problem.code === "string" ? problem.code : null,
        requestId: response.headers.get("X-Request-ID") ?? (typeof problem.request_id === "string" ? problem.request_id : null),
        retryAfter,
        problem,
      });
    }
  }

  async #page<T>(path: string, params: Query): Promise<Page<T>> {
    const { body, status, headers } = await this.request<{ data?: unknown; meta?: Meta }>("GET", path, { params });
    if (!body || !Array.isArray(body.data)) {
      throw new OHLCError("Unexpected OHLC response: expected a list in 'data'.", { status, requestId: headers.get("X-Request-ID") });
    }
    return this.#wrapPage<T>(body.data as T[], body.meta, status, headers);
  }

  #wrapPage<T>(data: T[], meta: Meta | undefined, status: number, headers: Headers): Page<T> {
    return {
      data,
      meta: meta && typeof meta === "object" ? meta : {},
      status,
      requestId: headers.get("X-Request-ID"),
      creditsCost: intHeader(headers, "X-Credits-Cost"),
      creditsRemaining: intHeader(headers, "X-Credits-Remaining"),
      headers,
    };
  }

  async #item<T>(path: string, params: Query): Promise<Item<T>> {
    const { body, status, headers } = await this.request<{ data?: unknown; meta?: Meta }>("GET", path, { params });
    if (!body || typeof body !== "object" || !("data" in body)) {
      throw new OHLCError("Unexpected OHLC response: missing 'data'.", { status, requestId: headers.get("X-Request-ID") });
    }
    return {
      data: body.data as T,
      meta: body.meta && typeof body.meta === "object" ? body.meta : {},
      status,
      requestId: headers.get("X-Request-ID"),
      creditsCost: intHeader(headers, "X-Credits-Cost"),
      creditsRemaining: intHeader(headers, "X-Credits-Remaining"),
      headers,
    };
  }

  /**
   * Yield every page of a paginated list method by following `meta.next_cursor`.
   *
   * ```ts
   * for await (const page of api.paginate((cursor) => api.dailyBars({ symbols: "XNAS:AAPL", cursor }))) { ... }
   * ```
   */
  async *paginate<T>(fetchPage: (cursor: string | undefined) => Promise<Page<T>>): AsyncGenerator<Page<T>> {
    let cursor: string | undefined;
    for (;;) {
      const page = await fetchPage(cursor);
      yield page;
      const next = page.meta.next_cursor;
      if (typeof next !== "string" || !next) return;
      cursor = next;
    }
  }

  // ----------------------------------------------------------- prices & bars

  /** `GET /v2/eod`: end-of-day OHLCV bars. */
  dailyBars(params: DailyBarsParams = {}): Promise<Page<EodBar>> {
    return this.#page("/v2/eod", {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), date: params.date,
      from: params.from, to: params.to, adjustment: params.adjustment, order: params.order,
      as_of: params.asOf, symbol_at: params.symbolAt, exchanges: csv(params.exchanges),
      types: csv(params.types), revisions: params.revisions, limit: params.limit, cursor: params.cursor,
    });
  }

  /**
   * `GET /v2/bars`: cross-asset bars. `interval` is required: `1d`, `5m`, `1h` or `1m`.
   * Exchange listings have 5-minute intraday bars (`1h` rolled up); `1m` only for crypto and currency pairs.
   */
  bars(interval: Interval, params: BarsParams = {}): Promise<Page<Bar>> {
    if (!["1d", "5m", "1h", "1m"].includes(interval)) throw new RangeError("interval must be one of '1d', '5m', '1h', '1m'.");
    return this.#page("/v2/bars", {
      interval, symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), date: params.date,
      from: params.from, to: params.to, session: params.session, adjustment: params.adjustment,
      order: params.order, as_of: params.asOf, symbol_at: params.symbolAt, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/quotes`: latest delayed quote per symbol (at least 15 minutes delayed, never real-time). */
  quotes(params: QuotesParams = {}): Promise<Page<Quote>> {
    return this.#page("/v2/quotes", {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), as_of: params.asOf,
      symbol_at: params.symbolAt, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/trades`: trade prints for one UTC day (`from` and `to` are the same date). */
  trades(params: TradesParams): Promise<Page<Trade>> {
    return this.#page("/v2/trades", {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), from: params.from, to: params.to,
      order: params.order, as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/snapshot`: delayed quote, latest and previous session bars, and change. */
  snapshot(params: SnapshotParams = {}): Promise<Page<Snapshot>> {
    return this.#page("/v2/snapshot", {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), as_of: params.asOf, symbol_at: params.symbolAt,
    });
  }

  /** `GET /v2/movers`: top gainers (default) or losers; `limit` 1 to 50. */
  movers(params: MoversParams = {}): Promise<Page<Mover>> {
    return this.#page("/v2/movers", {
      direction: params.direction, limit: params.limit, exchanges: csv(params.exchanges),
      min_price: params.minPrice, min_volume: params.minVolume, date: params.date,
    });
  }

  // --------------------------------------------------------------- reference

  /** `GET /v2/tickers`: list or search tickers. */
  tickers(params: TickersParams = {}): Promise<Page<Ticker>> {
    return this.#page("/v2/tickers", {
      q: params.q, types: csv(params.types), asset_types: csv(params.assetTypes), exchanges: csv(params.exchanges),
      countries: csv(params.countries), active: params.active, date: params.date, cik: params.cik, figi: params.figi,
      order: params.order, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/instruments`: look up listings by symbol, name or identifier. */
  instruments(params: InstrumentsParams = {}): Promise<Page<Instrument>> {
    return this.#page("/v2/instruments", {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), q: params.q, asset_type: params.assetType,
      status: params.status, exchanges: csv(params.exchanges), countries: csv(params.countries),
      identifier_type: params.identifierType, identifier: params.identifier, as_of: params.asOf,
      limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/instruments/{id}`: one listing by stable instrument ID. */
  instrument(instrumentId: string, params: ByIdParams = {}): Promise<Item<Instrument>> {
    return this.#item("/v2/instruments/" + encodeURIComponent(instrumentId), { as_of: params.asOf, effective_date: params.effectiveDate });
  }

  /** `GET /v2/companies`: company profiles; `q` searches company names. */
  companies(params: CompaniesParams = {}): Promise<Page<Company>> {
    return this.#page("/v2/companies", {
      symbols: csv(params.symbols), company_ids: csv(params.companyIds), instrument_ids: csv(params.instrumentIds),
      q: params.q, countries: csv(params.countries), as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/companies/{id}`: one company by issuer ID. */
  company(companyId: string, params: ByIdParams = {}): Promise<Item<Company>> {
    return this.#item("/v2/companies/" + encodeURIComponent(companyId), { as_of: params.asOf, effective_date: params.effectiveDate });
  }

  /** `GET /v2/market-status`: whether each exchange is open now. */
  marketStatus(params: MarketStatusParams = {}): Promise<Page<MarketStatus>> {
    return this.#page("/v2/market-status", { exchanges: csv(params.exchanges), limit: params.limit, cursor: params.cursor });
  }

  /** `GET /v2/calendar`: exchange sessions and holidays for an exchange-local date. */
  marketCalendar(params: CalendarParams = {}): Promise<Page<CalendarDay>> {
    return this.#page("/v2/calendar", { exchanges: csv(params.exchanges), date: params.date, limit: params.limit, cursor: params.cursor });
  }

  // ------------------------------------------------------- corporate actions

  #actionQuery(params: CorporateActionParams): Query {
    return {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), from: params.from, to: params.to,
      exchanges: csv(params.exchanges), order: params.order, as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    };
  }

  /** `GET /v2/dividends`: dividend history by ex-date. */
  dividends(params: CorporateActionParams = {}): Promise<Page<Dividend>> {
    return this.#page("/v2/dividends", this.#actionQuery(params));
  }

  /** `GET /v2/splits`: splits by execution date. */
  splits(params: CorporateActionParams = {}): Promise<Page<Split>> {
    return this.#page("/v2/splits", this.#actionQuery(params));
  }

  /** `GET /v2/corporate-actions`: dividends, splits, spin-offs and other actions. */
  corporateActions(params: CorporateActionParams = {}): Promise<Page<CorporateAction>> {
    return this.#page("/v2/corporate-actions", { ...this.#actionQuery(params), types: csv(params.types) });
  }

  // ------------------------------------------------------------ fundamentals

  /** `GET /v2/financials/statements`: income statements, balance sheets and cash flow statements. */
  financialStatements(params: StatementsParams = {}): Promise<Page<FinancialStatement>> {
    return this.#page("/v2/financials/statements", {
      symbols: csv(params.symbols), statement: params.statement, period: params.period, company_ids: csv(params.companyIds),
      instrument_ids: csv(params.instrumentIds), from: params.from, to: params.to, order: params.order,
      as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/financials/metrics`: valuation ratios, market cap, margins, growth and dividend metrics. */
  financialMetrics(params: MetricsParams = {}): Promise<Page<FinancialMetric>> {
    return this.#page("/v2/financials/metrics", {
      symbols: csv(params.symbols), metrics: csv(params.metrics), company_ids: csv(params.companyIds),
      instrument_ids: csv(params.instrumentIds), from: params.from, to: params.to, order: params.order,
      as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/earnings`: upcoming and historical earnings announcements. */
  earnings(params: EarningsParams = {}): Promise<Page<EarningsReport>> {
    return this.#page("/v2/earnings", {
      symbols: csv(params.symbols), status: params.status, company_ids: csv(params.companyIds),
      instrument_ids: csv(params.instrumentIds), from: params.from, to: params.to, order: params.order,
      as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/insider-transactions`: SEC Form 4/5 insider transactions. */
  insiderTransactions(params: InsiderParams = {}): Promise<Page<InsiderTransaction>> {
    return this.#page("/v2/insider-transactions", {
      symbols: csv(params.symbols), side: params.side, company_ids: csv(params.companyIds),
      instrument_ids: csv(params.instrumentIds), from: params.from, to: params.to, order: params.order,
      as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  // ----------------------------------------------------------------- filings

  /** `GET /v2/filings`: SEC filings by filed date. */
  filings(params: FilingsParams = {}): Promise<Page<Filing>> {
    return this.#page("/v2/filings", {
      symbols: csv(params.symbols), forms: csv(params.forms), instrument_ids: csv(params.instrumentIds),
      from: params.from, to: params.to, period_from: params.periodFrom, period_to: params.periodTo,
      order: params.order, as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/filings/{filing_id}/sections`: narrative sections; `filingId` is the SEC accession number. */
  filingSections(filingId: string, params: FilingPartParams = {}): Promise<Page<FilingSection>> {
    return this.#page("/v2/filings/" + encodeURIComponent(filingId) + "/sections", {
      order: params.order, as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/filings/{filing_id}/exhibits`: exhibits listed in the filing's EDGAR index. */
  filingExhibits(filingId: string, params: FilingPartParams = {}): Promise<Page<FilingExhibit>> {
    return this.#page("/v2/filings/" + encodeURIComponent(filingId) + "/exhibits", {
      order: params.order, as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  // -------------------------------------------------------------------- news

  /** `GET /v2/news`: financial news articles (Pro and above). */
  news(params: NewsParams = {}): Promise<Page<NewsArticle>> {
    return this.#page("/v2/news", {
      symbols: csv(params.symbols), instrument_ids: csv(params.instrumentIds), q: params.q, topics: csv(params.topics),
      languages: csv(params.languages), from: params.from, to: params.to, order: params.order,
      as_of: params.asOf, limit: params.limit, cursor: params.cursor,
    });
  }

  /** `GET /v2/news/{id}`: one article by ID. */
  newsArticle(newsId: string, params: { asOf?: string } = {}): Promise<Item<NewsArticle>> {
    return this.#item("/v2/news/" + encodeURIComponent(newsId), { as_of: params.asOf });
  }

  // ---------------------------------------------------------------- screener

  /** `POST /v2/screener`: screen instruments with 1 to 20 filters (Pro and above). */
  async screener(filters: readonly ScreenerFilter[], options: ScreenerOptions = {}): Promise<Page<ScreenerRow>> {
    if (!filters.length) throw new TypeError("Pass at least one screener filter.");
    const json: Record<string, unknown> = { filters };
    if (options.sort) json.sort = options.sort;
    if (options.currency) json.currency = options.currency;
    if (options.asOf) json.as_of = options.asOf;
    if (options.limit !== undefined) json.limit = options.limit;
    if (options.cursor) json.cursor = options.cursor;
    const { body, status, headers } = await this.request<{ data?: unknown; meta?: Meta }>("POST", "/v2/screener", { json });
    if (!body || !Array.isArray(body.data)) {
      throw new OHLCError("Unexpected OHLC response: expected a list in 'data'.", { status, requestId: headers.get("X-Request-ID") });
    }
    return this.#wrapPage<ScreenerRow>(body.data as ScreenerRow[], body.meta, status, headers);
  }

  // ----------------------------------------------------------------- account

  /** `GET /v2/usage`: daily credit allowance, credits used and remaining. Costs no credits. */
  usage(): Promise<Item<Usage>> {
    return this.#item("/v2/usage", {});
  }

  /** `GET /v2/health`: dataset freshness and status. */
  health(): Promise<Page<DataHealth>> {
    return this.#page("/v2/health", {});
  }
}

export default OHLC;
