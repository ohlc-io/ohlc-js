// Quickstart: daily bars, delayed quotes, dividends and SEC filings.
//
//   export OHLC_API_KEY=your_key
//   npm run build && node examples/quickstart.mjs
//
// Exchange quotes are delayed at least 15 minutes (not real-time SIP).

import { OHLC, OHLCError } from "../dist/index.js";

const api = new OHLC(); // reads OHLC_API_KEY

try {
  const bars = await api.dailyBars({ symbols: "XNAS:AAPL", order: "desc", limit: 5 });
  console.log("Last 5 daily bars for XNAS:AAPL");
  for (const bar of bars.data) console.log(bar.date, "close", bar.close);

  const quotes = await api.quotes({ symbols: ["XNAS:AAPL", "XNAS:MSFT"] });
  console.log("\nLatest delayed quotes");
  for (const q of quotes.data) console.log(q.symbol, q.last_price, q.timestamp);

  const dividends = await api.dividends({ symbols: "XNAS:JNJ", order: "desc", limit: 5 });
  console.log("\nRecent JNJ dividends");
  for (const d of dividends.data) console.log(d.ex_date, d.amount, d.currency);

  const filings = await api.filings({ symbols: "XNAS:AAPL", forms: "10-K", order: "desc", limit: 3 });
  console.log("\nLatest AAPL 10-K filings");
  for (const f of filings.data) console.log(f.filed_on, f.form_type, f.accession_number);
  if (filings.data.length) {
    const sections = await api.filingSections(filings.data[0].accession_number);
    console.log("Sections:", sections.data.map((s) => s.code));
  }

  let total = 0;
  let count = 0;
  for await (const page of api.paginate((cursor) =>
    api.dailyBars({ symbols: "XNAS:AAPL", from: "2026-01-01", to: "2026-12-16", order: "asc", cursor }),
  )) {
    for (const bar of page.data) {
      if (bar.close !== null) {
        total += Number(bar.close);
        count++;
      }
    }
  }
  if (count) console.log(`\nAverage 2026 close over ${count} sessions: ${(total / count).toFixed(2)}`);
} catch (err) {
  if (err instanceof OHLCError) {
    console.error(`OHLC error ${err.status} (${err.code}), request ${err.requestId}: ${err.message}`);
  } else {
    throw err;
  }
}
