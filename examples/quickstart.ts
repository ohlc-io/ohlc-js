// TypeScript quickstart. Run with: npx tsx examples/quickstart.ts
// Exchange quotes are delayed at least 15 minutes (not real-time SIP).

import { OHLC, type EodBar } from "../src/index.js";

const api = new OHLC(); // reads OHLC_API_KEY

const bars = await api.dailyBars({ symbols: "XNAS:AAPL", from: "2026-01-01", adjustment: "split", order: "asc" });
const closes: string[] = bars.data
  .map((bar: EodBar) => bar.close)
  .filter((close): close is string => close !== null);
console.log(`${closes.length} split-adjusted closes; last: ${closes.at(-1)}`);

const statements = await api.financialStatements({ symbols: "XNAS:AAPL", statement: "income", period: "annual", order: "desc", limit: 3 });
for (const s of statements.data) console.log(s.period_end, s.fiscal_year, Object.keys(s.lines).length, "lines");
