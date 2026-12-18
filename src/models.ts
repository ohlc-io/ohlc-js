// Generated from the OHLC API v2 OpenAPI contract (https://ohlc.io/specs/ohlc-v2-openapi.json).
// Prices and other numeric values are decimal strings (or null) and are returned verbatim.

/** Row returned by `/v2/eod`. */
export interface EodBar {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  date: string;
  currency: string;
  open: string | null;
  high: string | null;
  low: string | null;
  close: string | null;
  volume: string | null;
  quote_volume?: string | null;
  trade_count?: number;
  factor_set_version?: number;
  revision_id?: string;
  published_at?: string;
  [field: string]: unknown;
}

/** Row returned by `/v2/bars`. */
export interface Bar {
  symbol: string | null;
  instrument_id: string;
  exchange_mic: string | null;
  timestamp: string;
  window_end: string;
  currency: string | null;
  open: string | null;
  high: string | null;
  low: string | null;
  close: string | null;
  volume: string | null;
  quote_volume?: string | null;
  trade_count?: number;
  [field: string]: unknown;
}

/** Row returned by `/v2/quotes`. */
export interface Quote {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  currency: string;
  last_price: string | null;
  timestamp: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/trades`. */
export interface Trade {
  symbol: string | null;
  instrument_id: string;
  exchange_mic: string | null;
  timestamp: string;
  price: string;
  size: string;
  currency: string | null;
  conditions: string[];
  cancelled: boolean;
  [field: string]: unknown;
}

/** Row returned by `/v2/snapshot`. */
export interface Snapshot {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  currency: string | null;
  price: string | null;
  price_source: string | null;
  is_stale: boolean;
  previous_close: string | null;
  change: string | null;
  change_pct: string | null;
  updated_at: string | null;
  quote?: Record<string, unknown> | null;
  session?: Record<string, unknown> | null;
  previous_session?: Record<string, unknown> | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/movers`. */
export interface Mover {
  symbol: string | null;
  instrument_id: string;
  exchange_mic: string;
  currency: string;
  date: string;
  previous_date: string;
  close: string | null;
  previous_close: string | null;
  change: string | null;
  change_pct: string | null;
  volume: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/tickers`. */
export interface Ticker {
  symbol: string;
  ticker: string;
  name: string | null;
  instrument_id: string;
  company_id: string | null;
  exchange_mic: string;
  asset_type: string | null;
  type: string | null;
  active: boolean;
  currency: string | null;
  country_code: string | null;
  cik: string | null;
  composite_figi: string | null;
  share_class_figi: string | null;
  isin: string | null;
  listed_on: string | null;
  delisted_on: string | null;
  history_from: string | null;
  last_updated_at: string | null;
  logo_url: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/instruments`. */
export interface Instrument {
  id: string;
  symbol: string | null;
  name: string;
  asset_type: string;
  company_id: string | null;
  exchange_mic: string | null;
  currency: string | null;
  status: string;
  listed_on: string | null;
  delisted_on: string | null;
  logo_url: string | null;
  base_instrument_id?: string;
  bond?: Record<string, unknown> | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/companies`. */
export interface Company {
  id: string;
  primary_symbol: string | null;
  primary_instrument_id: string | null;
  name: string;
  description?: string | null;
  country_code: string;
  sector?: string | null;
  industry?: string | null;
  website_url?: string | null;
  logo_url?: string | null;
  employees?: number | null;
  address?: Record<string, unknown> | null;
  officers?: Record<string, unknown>[];
  instruments?: Record<string, unknown>[];
  [field: string]: unknown;
}

/** Row returned by `/v2/dividends`. */
export interface Dividend {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  ex_date: string | null;
  record_date: string | null;
  pay_date: string | null;
  declaration_date: string | null;
  amount: string | null;
  split_adjusted_amount: string | null;
  currency: string | null;
  frequency: string | null;
  frequency_per_year: number | null;
  distribution_type: string | null;
  is_cancelled: boolean;
  historical_adjustment_factor?: string | null;
  announcement?: Record<string, unknown> | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/splits`. */
export interface Split {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  execution_date: string;
  split_from: string;
  split_to: string;
  adjustment_type: string | null;
  is_cancelled: boolean;
  historical_adjustment_factor?: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/corporate-actions`. */
export interface CorporateAction {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  action_type: string;
  ex_date: string | null;
  record_date: string | null;
  pay_date: string | null;
  effective_at: string | null;
  declaration_date: string | null;
  frequency: string | null;
  is_cancelled: boolean;
  legs: Record<string, unknown>[];
  [field: string]: unknown;
}

/** Row returned by `/v2/financials/statements`. */
export interface FinancialStatement {
  symbol: string | null;
  instrument_id: string | null;
  company_id: string;
  statement: string;
  period: string;
  fiscal_year: number | null;
  fiscal_quarter?: number | null;
  period_start?: string | null;
  period_end: string;
  reported_period_end?: string | null;
  currency: string;
  restated: boolean;
  filing_ids: string[];
  lines: Record<string, unknown>;
  quality_issues?: Record<string, unknown>[];
  [field: string]: unknown;
}

/** Row returned by `/v2/financials/metrics`. */
export interface FinancialMetric {
  symbol: string | null;
  instrument_id: string | null;
  company_id: string | null;
  metric: string;
  observed_on: string;
  period_start: string | null;
  period_end: string | null;
  value: string | null;
  unit: string | null;
  currency: string | null;
  lower_bound?: boolean;
  [field: string]: unknown;
}

/** Row returned by `/v2/filings`. */
export interface Filing {
  symbol: string;
  instrument_id: string;
  exchange_mic: string;
  accession_number: string;
  form_type: string;
  filed_on: string;
  accepted_at: string | null;
  period_end: string | null;
  amendment_of: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/filings/{filing_id}/sections`. */
export interface FilingSection {
  filing_id: string;
  code: string;
  title: string;
  text: string;
  truncated: boolean;
  order: number;
  [field: string]: unknown;
}

/** Row returned by `/v2/filings/{filing_id}/exhibits`. */
export interface FilingExhibit {
  filing_id: string;
  number: string;
  description: string;
  url: string;
  media_type: string;
  [field: string]: unknown;
}

/** Row returned by `/v2/news`. */
export interface NewsArticle {
  id: string;
  title: string;
  summary: string | null;
  content: string | null;
  is_paywalled: boolean;
  url: string;
  publisher: Record<string, unknown>;
  published_at: string;
  language: string;
  topics: string[];
  instruments: Record<string, unknown>[];
  sentiment: Record<string, unknown>;
  [field: string]: unknown;
}

/** Row returned by `/v2/earnings`. */
export interface EarningsReport {
  symbol: string | null;
  instrument_id: string | null;
  company_id: string | null;
  report_date: string | null;
  timing: string;
  status: string;
  period: string | null;
  fiscal_year: number | null;
  fiscal_quarter: number | null;
  period_end: string;
  currency: string | null;
  eps_actual: string | null;
  eps_estimate: string | null;
  eps_surprise: string | null;
  eps_surprise_ratio: string | null;
  revenue_actual: string | null;
  revenue_estimate: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/insider-transactions`. */
export interface InsiderTransaction {
  symbol: string | null;
  instrument_id: string | null;
  company_id: string | null;
  security_title: string | null;
  owner_id: string;
  owner_name: string;
  relationship: string | null;
  transaction_date: string;
  filed_on: string | null;
  filed_at: string | null;
  transaction_code: string;
  side: string;
  shares: string;
  price: string | null;
  currency: string | null;
  shares_after: string | null;
  ownership_type: string;
  filing_id: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/market-status`. */
export interface MarketStatus {
  exchange_mic: string;
  timezone: string;
  date: string;
  status: string;
  session: Record<string, unknown> | null;
  next_open_at: string | null;
  next_close_at: string | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/calendar`. */
export interface CalendarDay {
  exchange_mic: string;
  timezone: string;
  date: string;
  status: string;
  sessions: Record<string, unknown>[];
  [field: string]: unknown;
}

/** Row returned by `/v2/screener`. */
export interface ScreenerRow {
  symbol: string | null;
  instrument_id: string | null;
  company_id: string | null;
  exchange_mic: string | null;
  currency: string;
  observed_at: string;
  values: Record<string, unknown>;
  classifications: Record<string, unknown>;
  [field: string]: unknown;
}

/** Row returned by `/v2/usage`. */
export interface Usage {
  plan: string | null;
  credits: Record<string, unknown>;
  requests_per_minute: number | null;
  concurrent_requests: number | null;
  [field: string]: unknown;
}

/** Row returned by `/v2/health`. */
export interface DataHealth {
  dataset: string;
  market: string;
  exchange_mic: string | null;
  status: string;
  freshness_status: string;
  last_success_at: string | null;
  latest_event_at: string | null;
  coverage: Record<string, unknown> | null;
  [field: string]: unknown;
}
