import { Broker, BankAccount, CapitalLedgerEntry, Trade, Playbook, Goal, NetWorthItem, AICoachInsight, FileVaultItem } from './types';

export const mockBrokers: Broker[] = [
  {
    id: 'b1',
    name: 'Zerodha',
    initialCapital: 0,
    currentCapital: 0,
    totalPnL: 0,
    winRate: 0,
    tradesCount: 0,
    drawdown: 0,
  },
  {
    id: 'b2',
    name: 'Dhan',
    initialCapital: 0,
    currentCapital: 0,
    totalPnL: 0,
    winRate: 0,
    tradesCount: 0,
    drawdown: 0,
  },
  {
    id: 'b3',
    name: 'Groww',
    initialCapital: 0,
    currentCapital: 0,
    totalPnL: 0,
    winRate: 0,
    tradesCount: 0,
    drawdown: 0,
  },
  {
    id: 'b4',
    name: 'Upstox',
    initialCapital: 0,
    currentCapital: 0,
    totalPnL: 0,
    winRate: 0,
    tradesCount: 0,
    drawdown: 0,
  },
  {
    id: 'b5',
    name: 'Angel One',
    initialCapital: 0,
    currentCapital: 0,
    totalPnL: 0,
    winRate: 0,
    tradesCount: 0,
    drawdown: 0,
  }
];

export const mockBankAccounts: BankAccount[] = [
  {
    id: 'ba1',
    bankName: 'Kotak',
    accountNickname: 'Kotak Bank',
    purpose: 'Core Wealth Reserve',
    currentBalance: 300000,
  },
  {
    id: 'ba2',
    bankName: 'SBI',
    accountNickname: 'SBI Wife account',
    purpose: 'Secondary Savings',
    currentBalance: 200000,
  },
  {
    id: 'ba3',
    bankName: 'HDFC',
    accountNickname: 'HDFC Savings Account',
    purpose: 'Personal Spending',
    currentBalance: 0,
  },
  {
    id: 'ba4',
    bankName: 'Trading Wallet',
    accountNickname: 'Central Trading Reserve',
    purpose: 'Capital Allocation Pool',
    currentBalance: 0,
  }
];

export const mockLedger: CapitalLedgerEntry[] = [];

export const mockTrades: Trade[] = [];

export const mockPlaybooks: Playbook[] = [
  {
    id: 'p1',
    name: 'Momentum Breakout',
    rules: [
      'Trade only Nifty50 or liquid midcaps.',
      'Identify 15-minute consolidation or range breakout.',
      'Volume must be at least 1.5x the 10-day moving average.',
      'Exit immediately if price closes back inside the breakout range.'
    ],
    checklist: [
      'Is volume expanding on the breakout candle?',
      'Is the sector index also bullish?',
      'Have you placed your stop loss order in the system?',
      'Is the Risk-to-Reward ratio at least 1:2?'
    ],
    risk: 'Maximum 1% of total capital per trade.',
    entryConditions: 'Price breaks above daily high or key consolidation resistance with volume spike.',
    exitConditions: '1:2.5 Risk-to-Reward target hit or 8 EMA break on the 5-minute chart.'
  },
  {
    id: 'p2',
    name: 'Mean Reversion',
    rules: [
      'RSI must be above 75 (overbought) or below 25 (oversold) on the 15-minute chart.',
      'Look for key daily support or resistance touches.',
      'Check for bearish/bullish engulfing candle patterns.',
      'Keep tight stops above/below the reversal pivot.'
    ],
    checklist: [
      'Is there an RSI divergence?',
      'Are we hitting a major historical support/resistance line?',
      'Did a reversal candlestick form?'
    ],
    risk: 'Maximum 0.5% of total capital due to counter-trend nature.',
    entryConditions: 'Reversal candle confirmation at key level with divergence.',
    exitConditions: 'EMA 20 touch on the 5-minute chart or stop hit.'
  },
  {
    id: 'p3',
    name: 'Gap Fill',
    rules: [
      'Stock must gap up or gap down by more than 1.5% at open.',
      'No major news catalyst driving the gap (sentiment gaps work best).',
      'Look for a rejection of the opening candle.',
      'Target is the previous day close.'
    ],
    checklist: [
      'Did the opening 5-minute candle show exhaust/rejection?',
      'Is the gap size within a tradeable range?',
      'Is there a clean path to the previous day close with no major EMAs in the way?'
    ],
    risk: 'Maximum 1% of total capital.',
    entryConditions: 'Rejection of the open price on high volume in the first 10 minutes.',
    exitConditions: 'Previous day close hit or stop level broken.'
  }
];

export const mockGoals: Goal[] = [];

export const mockNetWorth: NetWorthItem[] = [
  { id: 'nw1', category: 'Bank Accounts', name: 'Kotak Bank', value: 300000, updatedAt: '2026-06-20' },
  { id: 'nw2', category: 'Bank Accounts', name: 'SBI Wife account', value: 200000, updatedAt: '2026-06-20' },
  { id: 'nw3', category: 'Bank Accounts', name: 'HDFC Savings Account', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw4', category: 'Trading Accounts', name: 'Central Trading Reserve', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw5', category: 'Trading Accounts', name: 'Zerodha Account', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw6', category: 'Trading Accounts', name: 'Dhan Account', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw7', category: 'Trading Accounts', name: 'Groww Account', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw8', category: 'Stocks', name: 'Long Term Portfolio (Demat)', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw9', category: 'Mutual Funds', name: 'Index & Debt Funds', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw10', category: 'Gold', name: 'Sovereign Gold Bonds', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw11', category: 'Crypto', name: 'BTC & ETH Cold Wallet', value: 0, updatedAt: '2026-06-20' },
  { id: 'nw12', category: 'Cash', name: 'Physical Reserves', value: 0, updatedAt: '2026-06-20' },
];

export const mockAIInsights: AICoachInsight[] = [];

export const mockVault: FileVaultItem[] = [];
