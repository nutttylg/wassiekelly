import { db, addTrade, getAllTrades, getTrade, updateTrade, deleteTrade, getTradeStats, type Trade } from "./database";
import { calculateKelly, fractionalKelly, calculatePositionSize } from "./kelly";

const PORT = 3000;

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    // CORS headers for all responses
    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (req.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    // API Routes
    if (url.pathname === "/api/trades") {
      if (req.method === "GET") {
        const trades = await getAllTrades();
        return new Response(JSON.stringify(trades), { headers });
      }

      if (req.method === "POST") {
        const body = await req.json();
        const result = await addTrade(body);
        return new Response(JSON.stringify({ success: true, id: result.lastInsertRowid }), { headers });
      }
    }

    if (url.pathname.startsWith("/api/trades/")) {
      const id = parseInt(url.pathname.split("/")[3]);

      if (req.method === "GET") {
        const trade = await getTrade(id);
        return new Response(JSON.stringify(trade), { headers });
      }

      if (req.method === "PUT") {
        const body = await req.json();
        await updateTrade(id, body);
        return new Response(JSON.stringify({ success: true }), { headers });
      }

      if (req.method === "DELETE") {
        await deleteTrade(id);
        return new Response(JSON.stringify({ success: true }), { headers });
      }
    }

    if (url.pathname === "/api/stats" && req.method === "GET") {
      const stats = await getTradeStats();
      return new Response(JSON.stringify(stats), { headers });
    }

    if (url.pathname === "/api/kelly" && req.method === "POST") {
      const body = await req.json();
      const { winRate, avgWinRatio, bankroll, fraction } = body;

      const kelly = calculateKelly({ winRate, avgWinRatio });
      const adjustedKelly = fraction ? fractionalKelly(kelly, fraction) : kelly;
      const positionSize = bankroll ? calculatePositionSize(bankroll, adjustedKelly) : null;

      return new Response(
        JSON.stringify({
          kellyPercentage: kelly,
          adjustedKellyPercentage: adjustedKelly,
          positionSize,
          fraction: fraction || 1,
        }),
        { headers }
      );
    }

    // Serve static HTML for root path
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const file = Bun.file("./public/index.html");
      return new Response(file, {
        headers: { "Content-Type": "text/html" },
      });
    }

    // Serve static files from public directory
    if (url.pathname.startsWith("/")) {
      const file = Bun.file(`./public${url.pathname}`);
      if (await file.exists()) {
        return new Response(file);
      }
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`🚀 Server running at http://localhost:${PORT}`);
