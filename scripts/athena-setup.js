/**
 * Athena Integration Setup Script
 * 
 * FILL IN your Athena credentials below, then run:
 *   node scripts/athena-setup.js
 * 
 * This script will:
 *  1. Register the MCP tool (crypto_tool) in your Athena agent
 *  2. Set the agent instruction text
 *  3. Output the iframe embed code ready to paste
 */

const axios = require("axios");

// ─── CONFIGURE THESE ────────────────────────────────────────────────────────
const ATHENA_BASE_URL = "https://YOUR_ATHENA_URL";   // e.g. https://athena.yourcompany.com
const ATHENA_API_KEY  = "YOUR_ATHENA_API_KEY";        // your Athena API key or Bearer token
const AGENT_ID        = "YOUR_AGENT_ID";              // the agent you want to update

const MCP_URL = "https://oven-anybody-cycling.ngrok-free.dev/crypto";
const WIDGET_URL = "https://oven-anybody-cycling.ngrok-free.dev/widget";
// ────────────────────────────────────────────────────────────────────────────

const TOOL_PAYLOAD = {
  name: "crypto_tool",
  description: "Fetches real-time top 10 cryptocurrency data (price, market cap, volume, 24h change) from CoinGecko via MCP.",
  url: MCP_URL,
  method: "GET",
};

const AGENT_INSTRUCTION = `You have access to real-time cryptocurrency market data via the crypto_tool.
It returns the top 10 coins by market cap with current price, market cap, 24h volume, and 24h price change.
Use it to answer questions about crypto prices, rankings, top gainers, and losers.`;

async function setup() {
  console.log("🚀 Starting Athena integration setup...\n");

  try {
    // Step 1: Register MCP tool
    console.log("📡 Registering crypto_tool...");
    await axios.post(
      `${ATHENA_BASE_URL}/api/agents/${AGENT_ID}/tools`,
      TOOL_PAYLOAD,
      { headers: { Authorization: `Bearer ${ATHENA_API_KEY}`, "Content-Type": "application/json" } }
    );
    console.log("✅ Tool registered successfully\n");

    // Step 2: Update agent instruction
    console.log("📝 Updating agent instructions...");
    await axios.patch(
      `${ATHENA_BASE_URL}/api/agents/${AGENT_ID}`,
      { instruction: AGENT_INSTRUCTION },
      { headers: { Authorization: `Bearer ${ATHENA_API_KEY}`, "Content-Type": "application/json" } }
    );
    console.log("✅ Agent instruction updated\n");

  } catch (err) {
    console.error("❌ API call failed:", err.response?.status, err.response?.data || err.message);
    console.log("\n⚠️  The API endpoints above are placeholders.");
    console.log("    Share your Athena platform name so the correct endpoints can be used.\n");
  }

  // Step 3: Always print the embed code regardless
  console.log("─────────────────────────────────────────────");
  console.log("📋 WIDGET EMBED CODE (paste into Athena HTML block):\n");
  console.log(`<iframe\n  src="${WIDGET_URL}"\n  width="100%"\n  height="520"\n  frameborder="0"\n  style="border-radius:12px;">\n</iframe>`);
  console.log("─────────────────────────────────────────────");
}

setup();
