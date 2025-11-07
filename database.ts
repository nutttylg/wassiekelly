import { Database } from "bun:sqlite";

// Initialize SQLite database
export const db = new Database("trades.db");

// Create trades table
db.run(`
  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL,
    entry_price REAL NOT NULL,
    stop_loss REAL,
    optimal_target REAL,
    exit_price REAL,
    position_size REAL NOT NULL,
    outcome REAL,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Add stop_loss column if it doesn't exist (migration for existing databases)
try {
  db.run(`ALTER TABLE trades ADD COLUMN stop_loss REAL`);
} catch (e) {
  // Column already exists, ignore error
}

// Add optimal_target column if it doesn't exist (migration for existing databases)
try {
  db.run(`ALTER TABLE trades ADD COLUMN optimal_target REAL`);
} catch (e) {
  // Column already exists, ignore error
}

export interface Trade {
  id?: number;
  date: string;
  symbol: string;
  side: "long" | "short";
  entry_price: number;
  stop_loss?: number;
  optimal_target?: number;
  exit_price?: number;
  position_size: number;
  outcome?: number;
  notes?: string;
  created_at?: string;
}

// Database functions
export function addTrade(trade: Omit<Trade, "id" | "created_at">) {
  const stmt = db.prepare(`
    INSERT INTO trades (date, symbol, side, entry_price, stop_loss, optimal_target, exit_price, position_size, outcome, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  return stmt.run(
    trade.date,
    trade.symbol,
    trade.side,
    trade.entry_price,
    trade.stop_loss || null,
    trade.optimal_target || null,
    trade.exit_price || null,
    trade.position_size,
    trade.outcome || null,
    trade.notes || null
  );
}

export function getAllTrades(): Trade[] {
  const stmt = db.prepare("SELECT * FROM trades ORDER BY date DESC");
  return stmt.all() as Trade[];
}

export function getTrade(id: number): Trade | null {
  const stmt = db.prepare("SELECT * FROM trades WHERE id = ?");
  return stmt.get(id) as Trade | null;
}

export function updateTrade(id: number, trade: Partial<Trade>) {
  const fields = Object.keys(trade)
    .filter(key => key !== "id" && key !== "created_at")
    .map(key => `${key} = ?`)
    .join(", ");

  const values = Object.entries(trade)
    .filter(([key]) => key !== "id" && key !== "created_at")
    .map(([, value]) => value);

  const stmt = db.prepare(`UPDATE trades SET ${fields} WHERE id = ?`);
  return stmt.run(...values, id);
}

export function deleteTrade(id: number) {
  const stmt = db.prepare("DELETE FROM trades WHERE id = ?");
  return stmt.run(id);
}

// Calculate win rate and average win/loss for Kelly Criterion
export function getTradeStats() {
  const trades = getAllTrades().filter(t => t.outcome !== null && t.outcome !== undefined);

  if (trades.length === 0) {
    return {
      totalTrades: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      avgWin: 0,
      avgLoss: 0
    };
  }

  const wins = trades.filter(t => t.outcome! > 0);
  const losses = trades.filter(t => t.outcome! < 0);

  const avgWin = wins.length > 0
    ? wins.reduce((sum, t) => sum + t.outcome!, 0) / wins.length
    : 0;

  const avgLoss = losses.length > 0
    ? Math.abs(losses.reduce((sum, t) => sum + t.outcome!, 0) / losses.length)
    : 0;

  return {
    totalTrades: trades.length,
    wins: wins.length,
    losses: losses.length,
    winRate: wins.length / trades.length,
    avgWin,
    avgLoss
  };
}

console.log("Database initialized successfully");
