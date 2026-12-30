export type OperationOutcome = "tp" | "sl" | "dayEnd" | "be" | "trail";
export type Direction = "bullish" | "bearish";
export type EntryName = "quick";
export type Time = number;
export type LineWidth = 1 | 2 | 3 | 4;
export type Timeframe = "1m" | "5m" | "15m" | "30m" | "1h" | "4h" | "1d" | "1w";
export type OperationExitStrategy = "tp" | "atr" | "chandelier";
export type GapPosition = "top" | "mid" | "bottom";
export type EntryRetracementLevel = "candle1Open" | "candle2Open" | "candle3Open" | "candle3Close";

export interface StrategyParams {
  symbol: string;
  timeframe: Timeframe;
  from: string;
  to: string;
  tp: number;
  sl: number
  atr: ATR
  // This param represents the percentage of tp coverage that triggers the begin of the breakeven hit check.
  breakevenTrigger: number;
  breakevenMargin: number
  /** Exit mode: fixed percentage TP/SL or ATR-based TP/SL. */
  exitStrategy: OperationExitStrategy;
  /** Take profit multiplier applied to ATR(14) in the ATR TP/SL mode. */
  tpMultiplier?: number;
  /** Stop loss multiplier applied to ATR(14) in the ATR TP/SL mode. */
  slMultiplier?: number;
  /** ATR(14) multiplier for the chandelier trailing stop distance. */
  chandelierMultiplier?: number;
  /** Percentage of the day range used for each outer zone (top and bottom); mid is the remainder. */
  zoneOuterPercent?: number;
  /** Entry level for gap setups: third-candle close or a structural candle-open retracement level. */
  entryLevel?: EntryRetracementLevel;
  /** Maximum number of bars a pending retracement entry stays active. */
  entryExpiryBars?: number;
  /** Gap-size filter: minimum gapSize / ATR. */
  minGapRatio?: number;
  /** Thrust filter: minimum third-candle body / ATR. */
  minBodyRatio?: number;
}

export interface ATR {
  period: number,
}

export interface StrategyResult {
  candles: StrategyCandle[]
  records: OperationRecord[];
  stats?: OperationStats;
}

export interface Gap {
  startTime: number;
  endTime: number;
  topPrice: number;
  bottomPrice: number;
  direction: Direction
}

// - - CANDLES SCHEMAS - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - 

export interface RawCandle {
  v: number,
  vw: number,
  o: number,
  c: number,
  h: number,
  l: number,
  t: number,
  n: number,
}

export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StrategyCandle extends Candle {
  dayHigh: number
  dayLow: number
  /** Upper boundary of the middle 50% day-range zone (top/mid separator). */
  midZoneHigh: number
  /** Lower boundary of the middle 50% day-range zone (mid/bottom separator). */
  midZoneLow: number
  gap: Gap | null
  currentOperation: Operation | null
  /** True when the detected gap passed every filter and opened an operation. */
  gapAccepted?: boolean;
  /** Why a detected gap was rejected. Absent when accepted. */
  gapRejectReason?: string;
}

// - - OPERATION SCHEMAS - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - 

export interface Operation {
  currentlyOpen: boolean;
  completed: boolean;
  entry: OperationEntry
  tp?: number;
  sl?: number;
  /** Chandelier trailing stop distance in price (multiplier × entry ATR). */
  trailDistance?: number;
  direction: Direction;
  outcome?: OperationOutcome;
  // Running most-favorable price reached while the op was open
  bestPrice?: number;
  // Running most-adverse price reached while the op was open
  worstPrice?: number;
  /** Gap context of the setup that produced this operation. */
  gapSize?: number;
  gapAtr?: number;
  gapBodyRatio?: number;
  /** Day-range section where the setup gap occurred. */
  position?: GapPosition;
  /** How the operation was entered. */
  entryMode?: "quick";
}

export interface OperationEntry {
  entryTime: number;
  exitTime?: number;
  exitPrice?: number;
  entryIndex: number;
  entryPrice?: number;
  entryName: EntryName;
}

export interface OperationRecord {
  id: string;
  dayKey: string;
  direction: Direction;
  entry: OperationEntry;
  outcome: OperationOutcome;
  profitAndLossPercentage: number;
  tpPrice?: number;
  slPrice?: number;
  // Best excursion while open (highest high for bullish, lowest low for bearish).
  bestPrice?: number;
  // Worst excursion while open (lowest low for bullish, highest high for bearish).
  worstPrice?: number;
  slCoverage?: number;
  tpCoverage?: number;
  /** Gap context of the setup that produced this trade. */
  gapSize?: number;
  gapAtr?: number;
  gapBodyRatio?: number;
  /** Day-range section where the setup gap occurred. */
  position: GapPosition;
  /** How the trade was entered. */
  entryMode?: "quick";
}

export interface PositionDirectionStats {
  operations: number;
  /** Mean net profit per trade in dollars. */
  meanNetPnl: number;
  /** Wins / (wins + losses), breakeven excluded. */
  winRate: number;
}

export interface OperationStats {

  // Total number of operations (trades) executed.
  total: number;
  // Number of trades closed by hitting the standard Take Profit.
  tp: number;
  // Number of trades closed by hitting the standard Stop Loss.
  sl: number;
  // Number of trades closed by hitting a chandelier trailing stop.
  trail: number;
  // Number of trades closed exactly at the breakeven entry price.
  be: number;
  // Number of trades force-closed at the end of the trading day.
  dayEnd: number;
  // Total number of profitable trades.
  wins: number;
  // Total number of losing trades.
  losses: number;
  // Win rate as a decimal (0.0 to 1.0). Calculated as: wins / (wins + losses). Breakeven trades are excluded.
  winRate: number;
  // Mean net PnL, operation count, and win rate by position and direction.
  positionDirectionStats: Record<GapPosition, Record<Direction, PositionDirectionStats>>;
  // Sum of all trades' raw percentage returns (e.g., +4.5 means +4.5% total).
  totalprofitAndLossPercentage: number;
  // The average percentage return per trade.
  avgprofitAndLossPercentage: number;
  // The sum of percentages from winning trades only.
  grossWinPct: number;
  // The sum of percentages from losing trades only (stored as a negative number).
  grossLossPct: number;
  // Total absolute dollars earned from winning trades (net of commissions).
  grossProfit: number;
  // Total absolute dollars lost on losing trades (net of commissions, stored as a negative number).
  grossLoss: number;
  // The actual bottom-line profit in dollars. Calculated as: grossProfit + grossLoss. 
  netProfit: number;
  // Capital efficiency ratio based on dollar amounts: grossProfit / |grossLoss|. A value > 1.0 means the strategy is profitable. Infinity means zero losses.
  profitFactor: number;
  // Percentage of total "movement" (wins + losses) that came from wins (0.0 to 1.0).
  winShare: number;
  // Percentage of total "movement" (wins + losses) that came from losses (0.0 to 1.0).
  lossShare: number;
  // The largest peak-to-trough drop in cumulative percentage PnL. Stored as a positive magnitude (e.g., 5.5 means a 5.5% max drawdown).
  maxDrawdownPct: number;
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - 