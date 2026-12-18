// Screen large technology companies by market capitalization (screener is on Pro and above).
import { OHLC } from "../dist/index.js";

const api = new OHLC();
const page = await api.screener(
  [
    { field: "market_capitalization", operator: "gte", value: "10000000000" },
    { field: "sector", operator: "in", values: ["Technology"] },
  ],
  { sort: { field: "market_capitalization", direction: "desc" }, limit: 20 },
);
for (const row of page.data) console.log(row.symbol, row.values);
