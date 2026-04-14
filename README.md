# Cryptocurrency Market Monitor

A minimal MCP server + embedded widget that displays real-time crypto data from CoinGecko.

---

## Project Structure

```
/server
  server.js       ← Express MCP server
  package.json
/widget
  index.html      ← Self-contained frontend widget
README.md
```

---

## 1. Run Locally

```bash
# Install dependencies
cd server
npm install

# Start the server
npm start
# → Running on http://localhost:3000
# → Endpoint: http://localhost:3000/crypto
```

Open `widget/index.html` directly in your browser (double-click or use Live Server).
The widget points to `http://localhost:3000/crypto` by default.

---

## 2. Expose with ngrok

ngrok creates a public HTTPS tunnel to your local server.

```bash
# Install ngrok: https://ngrok.com/download
# Then in a separate terminal:
ngrok http 3000
```

You'll get a URL like:
```
https://abc123.ngrok-free.app
```

### Update the widget URL

Open `widget/index.html` and replace line:
```js
const MCP_URL = "http://localhost:3000/crypto";
```
with:
```js
const MCP_URL = "https://abc123.ngrok-free.app/crypto";
```

---

## 3. API Endpoint

```
GET /crypto
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "bitcoin",
      "name": "Bitcoin",
      "symbol": "BTC",
      "image": "https://...",
      "current_price": 65000,
      "market_cap": 1280000000000,
      "total_volume": 28000000000,
      "price_change_percentage_24h": 2.34
    },
    ...
  ]
}
```

---

## 4. Athena Integration

### Connect MCP URL inside Athena Agent

In your Athena agent configuration, add the MCP server as a data source:

```
MCP Endpoint: https://abc123.ngrok-free.app/crypto
Method: GET
Response path: data
```

**Agent instruction text:**
```
You have access to a real-time cryptocurrency market tool at /crypto.
It returns the top 10 cryptocurrencies by market cap including name, symbol,
current price (USD), market cap, 24h volume, and 24h price change percentage.
Use this tool to answer questions about crypto prices, market trends,
top gainers, top losers, and market rankings.
```

### Embed the Widget in Athena

Use an iframe to embed the widget wherever Athena supports HTML embeds:

```html
<iframe
  src="https://your-hosted-widget-url/index.html"
  width="100%"
  height="520"
  frameborder="0"
  style="border-radius: 12px;"
></iframe>
```

Or host `widget/index.html` on any static host (GitHub Pages, Netlify, Vercel)
and point the iframe at that URL.

---

## Widget Features

| Feature | Description |
|---|---|
| Sorting | Sort by Price, Market Cap, Volume, or 24h Change |
| Filtering | Show All / Top Gainers (24h > 0%) / Top Losers (24h < 0%) |
| Auto-refresh | Data refreshes every 60 seconds automatically |
| Error handling | Shows a clear message if the MCP server is unreachable |

---

## Notes

- CoinGecko free tier has a rate limit of ~10–30 req/min. The widget auto-refreshes every 60s, well within limits.
- No API key required for the free CoinGecko endpoint used here.
- The server adds a 10-second timeout on upstream requests to avoid hanging.
