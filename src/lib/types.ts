export interface Workspace {
  id: string;
  email: string;
  name: string;
}

export interface Broker {
  id: string;
  name: string; // 'Zerodha' | 'Groww' | 'Dhan' | 'Upstox' | 'Angel One'
  initialCapital: number;
  currentCapital: number;
  totalPnL: number;
  winRate: number;
  tradesCount: number;
  drawdown: number;
}

export interface BankAccount {
  id: string;
  bankName: string; // 'HDFC' | 'ICICI' | 'SBI' | 'Trading Wallet' | 'Family Account'
  accountNickname: string;
  purpose: string;
  currentBalance: number;
}

export interface CapitalLedgerEntry {
  id: string;
  fromAccountName: string; // 'HDFC' etc or 'External'
  toAccountName: string;
  amount: number;
  date: string;
  notes: string;
}

export interface Trade {
  id: string;
  date: string;
  symbol: string;
  setup: string; // e.g. 'Momentum Breakout'
  side: 'BUY' | 'SELL';
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  rr: number; // Risk-to-Reward ratio
  brokerId: string;
  status: 'OPEN' | 'CLOSED';
  tags: string[];
  notes?: string;
  emotion?: string; // 'Disciplined', 'Greedy', 'Fearful', 'Impulsive'
  mistakes?: string[]; // 'FOMO', 'Chasing Price', 'None', etc.
  lessonsLearned?: string;
  screenshots?: string[]; // Local / cloud image URLs
  
  // Custom V3 fields
  returnPercentage?: number;
  holdingPeriod?: string;
  analysis?: string;
  chartLink?: string;
  stoplossValue?: number;
  importBatchId?: string;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  uploadDate: string;
  brokerName: string;
  tradesCount: number;
  failedRows: number;
  status: 'Success' | 'Partial' | 'Failed';
  tradeIds: string[];
}

export interface Playbook {
  id: string;
  name: string;
  rules: string[];
  checklist: string[];
  risk: string;
  entryConditions: string;
  exitConditions: string;
}

export interface Goal {
  id: string;
  title: string;
  type: 'PROFIT' | 'DRAWDOWN' | 'TRADES_LIMIT' | 'GROWTH';
  targetValue: number;
  currentValue: number;
  timeframe: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  startDate: string;
  endDate: string;
  isAchieved: boolean;
}

export interface NetWorthItem {
  id: string;
  category: 'Bank Accounts' | 'Trading Accounts' | 'Stocks' | 'Mutual Funds' | 'Gold' | 'Crypto' | 'Cash';
  name: string;
  value: number;
  updatedAt: string;
}

export interface AICoachInsight {
  id: string;
  title: string;
  description: string;
  type: 'WARNING' | 'OPPORTUNITY' | 'STRENGTH';
  category: 'Overtrading' | 'Revenge Trading' | 'Risk Management' | 'Habits' | 'Psychology';
  timestamp: string;
}

export interface FileVaultItem {
  id: string;
  name: string;
  size: string;
  type: string; // 'CSV' | 'Excel' | 'PDF'
  uploadedAt: string;
  url: string;
}

export interface DayReviewScoreBreakdown {
  discipline: number;
  riskManagement: number;
  execution: number;
  strategyAdherence: number;
  psychology: number;
  pnlQuality: number;
  summary: string;
}

export interface AIReviewEngineOutput {
  whatWorked: string;
  whatFailed: string;
  bestSetup: string;
  worstSetup: string;
  psychologicalMistakes: string;
  improvementSuggestions: string;
  riskSuggestions: string;
  capitalSuggestions: string;
}

export interface TreasuryIntegrationInfo {
  capitalUsed: number;
  brokerUsed: string;
  bankSource: string;
  accountSource: string;
  capitalEfficiency: number;
  returnOnCapital: number;
}

export interface AnalyticsSnapshot {
  id: string; // Period key
  periodType: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  date: string;
  tradeCount: number;
  winningTrades: number;
  losingTrades: number;
  netPnL: number;
  grossProfit: number;
  grossLoss: number;
  winRate: number;
  profitFactor: number;
  averageRR: number;
  largestWinner: number;
  largestLoser: number;
  capitalUsed: number;
  returnPercentage: number;
  bestStrategy: string;
  worstStrategy: string;
  bestSymbol: string;
  worstSymbol: string;
  dayReviewScore: number;
  scoreBreakdown: DayReviewScoreBreakdown;
  aiReview: AIReviewEngineOutput;
  treasury: TreasuryIntegrationInfo;
}

export interface PortfolioTrade {
  tradeId: string;
  orderId?: string;
  exchangeOrderId?: string;
  symbol: string;
  isin?: string;
  exchange?: string;
  segment: 'EQUITY_DELIVERY' | 'EQUITY_INTRADAY' | 'FUTURES' | 'OPTIONS' | 'CURRENCY' | 'COMMODITY';
  product?: string;
  buySell: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  tradeDate: string; // YYYY-MM-DD
  tradeTime?: string; // HH:MM:SS
  brokerage: number;
  stt: number;
  gst: number;
  exchangeCharges: number;
  sebiCharges: number;
  stampDuty: number;
  netAmount: number;
  settlementNumber?: string;
  sourceBroker: string;
  importBatchId?: string;
  notes?: string;
  emotion?: string;
  mistakes?: string[];
  lessonsLearned?: string;
}

export interface FIFOLot {
  id: string;
  symbol: string;
  quantity: number;
  price: number;
  date: string;
  time?: string;
  segment: string;
  sourceTradeId: string;
}

export interface PortfolioHolding {
  symbol: string;
  remainingQuantity: number;
  fifoCost: number;
  averageCost: number;
  investedAmount: number;
  currentPrice: number;
  currentValue: number;
  unrealizedProfit: number;
  unrealizedPct: number;
  lastUpdated: string;
}

export interface RealizedTrade {
  tradeId: string;
  matchedBuyTradeIds: string[];
  fifoCost: number;
  sellValue: number;
  grossProfit: number;
  charges: number;
  netProfit: number;
  holdingPeriod: number; // in days
  taxCategory: 'STCG' | 'LTCG' | 'INTRADAY' | 'BUSINESS_FO' | 'OTHER';
}

export interface DailyPortfolioSnapshot {
  date: string; // YYYY-MM-DD
  portfolioValue: number;
  investedValue: number;
  cash: number;
  realizedPnL: number;
  unrealizedPnL: number;
  totalPnL: number;
  dailyReturn: number;
  cumulativeReturn: number;
}

export interface CorporateAction {
  id: string;
  date: string;
  symbol: string;
  type: 'SPLIT' | 'BONUS' | 'MERGER' | 'DIVIDEND';
  ratio?: number; // split ratio e.g. 5 for 5-for-1 split, bonus ratio e.g. 1 for 1-for-1 bonus
  cashAmount?: number; // for dividends
  notes?: string;
}

export interface ValidationWarning {
  type: 'DUPLICATE' | 'MISSING' | 'NEGATIVE_QTY' | 'TIMESTAMP' | 'OUT_OF_ORDER' | 'ACTION_MISMATCH' | 'QTY_MISMATCH' | 'UNKNOWN_SYMBOL';
  symbol: string;
  description: string;
  date: string;
  severity: 'WARNING' | 'ERROR';
}


