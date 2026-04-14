const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for all origins (widget can be hosted anywhere)
app.use(cors());
app.use(express.json());

// Bypass localtunnel's browser warning page for API requests
app.use((req, res, next) => {
  res.setHeader("bypass-tunnel-reminder", "true");
  next();
});

// CoinGecko public API — no key required
const COINGECKO_URL =
  "https://api.coingecko.com/api/v3/coins/markets";

// Simple in-memory cache to avoid rate limits
let cachedData = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 60000; // 60 seconds

// Fallback mock data for demo purposes when rate limited
const MOCK_DATA = [
  { id: "bitcoin", name: "Bitcoin", symbol: "BTC", image: "https://assets.coingecko.com/coins/images/1/large/bitcoin.png", current_price: 63450.20, market_cap: 1245000000000, total_volume: 28500000000, price_change_percentage_24h: 2.34 },
  { id: "ethereum", name: "Ethereum", symbol: "ETH", image: "https://assets.coingecko.com/coins/images/279/large/ethereum.png", current_price: 3125.50, market_cap: 375000000000, total_volume: 15200000000, price_change_percentage_24h: 1.87 },
  { id: "tether", name: "Tether", symbol: "USDT", image: "https://assets.coingecko.com/coins/images/325/large/Tether.png", current_price: 1.00, market_cap: 98000000000, total_volume: 45000000000, price_change_percentage_24h: -0.02 },
  { id: "binancecoin", name: "BNB", symbol: "BNB", image: "https://assets.coingecko.com/coins/images/825/large/bnb-icon2_2x.png", current_price: 412.30, market_cap: 63500000000, total_volume: 1850000000, price_change_percentage_24h: 3.12 },
  { id: "solana", name: "Solana", symbol: "SOL", image: "https://assets.coingecko.com/coins/images/4128/large/solana.png", current_price: 142.75, market_cap: 62000000000, total_volume: 2450000000, price_change_percentage_24h: 5.67 },
  { id: "usd-coin", name: "USDC", symbol: "USDC", image: "https://assets.coingecko.com/coins/images/6319/large/USD_Coin_icon.png", current_price: 1.00, market_cap: 34000000000, total_volume: 5200000000, price_change_percentage_24h: 0.01 },
  { id: "ripple", name: "XRP", symbol: "XRP", image: "https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png", current_price: 0.52, market_cap: 28000000000, total_volume: 1150000000, price_change_percentage_24h: -1.23 },
  { id: "cardano", name: "Cardano", symbol: "ADA", image: "https://assets.coingecko.com/coins/images/975/large/cardano.png", current_price: 0.45, market_cap: 15800000000, total_volume: 385000000, price_change_percentage_24h: 2.15 },
  { id: "dogecoin", name: "Dogecoin", symbol: "DOGE", image: "https://assets.coingecko.com/coins/images/5/large/dogecoin.png", current_price: 0.078, market_cap: 11200000000, total_volume: 625000000, price_change_percentage_24h: -2.45 },
  { id: "tron", name: "TRON", symbol: "TRX", image: "https://assets.coingecko.com/coins/images/1094/large/tron-logo.png", current_price: 0.11, market_cap: 9800000000, total_volume: 425000000, price_change_percentage_24h: 1.05 }
];

/**
 * GET /crypto
 * Returns top 10 cryptocurrencies by market cap with key metrics.
 */
app.get("/crypto", async (req, res) => {
  try {
    // Return cached data if still fresh
    const now = Date.now();
    if (cachedData && (now - cacheTimestamp) < CACHE_DURATION) {
      return res.json({ success: true, data: cachedData, cached: true });
    }

    const response = await axios.get(COINGECKO_URL, {
      params: {
        vs_currency: "usd",
        order: "market_cap_desc",
        per_page: 10,
        page: 1,
        sparkline: false,
      },
      // Respect CoinGecko rate limits — 10s timeout
      timeout: 10000,
    });

    // Shape the response to only expose what the widget needs
    const coins = response.data.map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol.toUpperCase(),
      image: coin.image,
      current_price: coin.current_price,
      market_cap: coin.market_cap,
      total_volume: coin.total_volume,
      price_change_percentage_24h: coin.price_change_percentage_24h,
    }));

    // Update cache
    cachedData = coins;
    cacheTimestamp = now;

    res.json({ success: true, data: coins });
  } catch (error) {
    // Distinguish between upstream API errors and internal failures
    if (error.response) {
      // CoinGecko returned an error status
      console.error("CoinGecko API error:", error.response.status, error.response.data);
      
      // If rate limited, return mock data for demo
      if (error.response.status === 429 && MOCK_DATA) {
        console.log("Rate limited - returning mock data for demo");
        return res.json({ success: true, data: MOCK_DATA, mock: true });
      }
      
      res.status(502).json({
        success: false,
        error: "Failed to fetch data from CoinGecko",
        details: error.response.data,
      });
    } else if (error.code === "ECONNABORTED") {
      // Request timed out
      console.error("CoinGecko request timed out");
      res.status(504).json({ success: false, error: "Request to CoinGecko timed out" });
    } else {
      // Unexpected internal error
      console.error("Internal server error:", error.message);
      res.status(500).json({ success: false, error: "Internal server error" });
    }
  }
});

// Serve the widget directly from the server
const path = require("path");
app.use("/widget", express.static(path.join(__dirname, "../widget")));

/**
 * GET /crypto/readable
 * Returns a human-readable HTML page of crypto data.
 * Use this URL as the knowledge base source in AthenaChat.
 */
app.get("/crypto/readable", async (req, res) => {
  try {
    // Return cached data if still fresh
    const now = Date.now();
    let coins;
    
    if (cachedData && (now - cacheTimestamp) < CACHE_DURATION) {
      coins = cachedData;
    } else {
      const response = await axios.get(COINGECKO_URL, {
        params: {
          vs_currency: "usd",
          order: "market_cap_desc",
          per_page: 10,
          page: 1,
          sparkline: false,
        },
        timeout: 10000,
      });

      coins = response.data;
      
      // Update cache
      cachedData = coins.map((coin) => ({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol.toUpperCase(),
        image: coin.image,
        current_price: coin.current_price,
        market_cap: coin.market_cap,
        total_volume: coin.total_volume,
        price_change_percentage_24h: coin.price_change_percentage_24h,
      }));
      cacheTimestamp = now;
    }

    const updated = new Date().toUTCString();

    // Build a plain, text-heavy HTML page that AI crawlers can easily parse
    const rows = coins.map((c, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${c.name} (${c.symbol.toUpperCase()})</td>
        <td>$${c.current_price.toLocaleString()}</td>
        <td>$${(c.market_cap / 1e9).toFixed(2)}B</td>
        <td>$${(c.total_volume / 1e9).toFixed(2)}B</td>
        <td>${c.price_change_percentage_24h >= 0 ? "+" : ""}${c.price_change_percentage_24h.toFixed(2)}%</td>
      </tr>`).join("");

    const gainers = coins
      .filter(c => c.price_change_percentage_24h > 0)
      .sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h)
      .map(c => `${c.name}: +${c.price_change_percentage_24h.toFixed(2)}%`)
      .join(", ");

    const losers = coins
      .filter(c => c.price_change_percentage_24h < 0)
      .sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h)
      .map(c => `${c.name}: ${c.price_change_percentage_24h.toFixed(2)}%`)
      .join(", ");

    res.send(`<!DOCTYPE html>
<html>
<head><title>Crypto Market Data</title></head>
<body>
  <h1>Top 10 Cryptocurrencies by Market Cap</h1>
  <p>Last updated: ${updated}</p>

  <h2>Summary</h2>
  <p>Top gainers (24h): ${gainers || "None"}</p>
  <p>Top losers (24h): ${losers || "None"}</p>

  <h2>Full Market Data</h2>
  <table>
    <thead>
      <tr>
        <th>Rank</th><th>Coin</th><th>Price (USD)</th>
        <th>Market Cap</th><th>Volume (24h)</th><th>24h Change</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <h2>Individual Coin Details</h2>
  ${coins.map(c => `
  <section>
    <h3>${c.name} (${c.symbol.toUpperCase()})</h3>
    <p>Current price: $${c.current_price.toLocaleString()}</p>
    <p>Market cap: $${(c.market_cap / 1e9).toFixed(2)} billion</p>
    <p>24h trading volume: $${(c.total_volume / 1e9).toFixed(2)} billion</p>
    <p>Price change in last 24 hours: ${c.price_change_percentage_24h >= 0 ? "+" : ""}${c.price_change_percentage_24h.toFixed(2)}%</p>
  </section>`).join("")}
</body>
</html>`);
  } catch (error) {
    // If rate limited, return mock data HTML
    if (error.response?.status === 429 && MOCK_DATA) {
      console.log("Rate limited - returning mock data HTML for demo");
      const updated = new Date().toUTCString();
      const rows = MOCK_DATA.map((c, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${c.name} (${c.symbol})</td>
        <td>$${c.current_price.toLocaleString()}</td>
        <td>$${(c.market_cap / 1e9).toFixed(2)}B</td>
        <td>$${(c.total_volume / 1e9).toFixed(2)}B</td>
        <td>${c.price_change_percentage_24h >= 0 ? "+" : ""}${c.price_change_percentage_24h.toFixed(2)}%</td>
      </tr>`).join("");
      
      return res.send(`<!DOCTYPE html><html><head><title>Crypto Market Data (Demo)</title></head><body><h1>Top 10 Cryptocurrencies (Demo Data)</h1><p>Last updated: ${updated}</p><table><thead><tr><th>Rank</th><th>Coin</th><th>Price</th><th>Market Cap</th><th>Volume</th><th>24h Change</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
    }
    res.status(502).send("<p>Failed to fetch cryptocurrency data. Please try again later.</p>");
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Crypto MCP server running on http://localhost:${PORT}`);
  console.log(`Endpoint: http://localhost:${PORT}/crypto`);
});
