import { create } from 'zustand';
import { Broker, BankAccount, CapitalLedgerEntry, Trade, Playbook, Goal, NetWorthItem, AICoachInsight, FileVaultItem, ImportBatch, AnalyticsSnapshot, DayReviewScoreBreakdown, AIReviewEngineOutput, TreasuryIntegrationInfo, PortfolioTrade, FIFOLot, PortfolioHolding, RealizedTrade, DailyPortfolioSnapshot, CorporateAction, ValidationWarning } from './types';
import { mockBrokers, mockBankAccounts, mockLedger, mockTrades, mockPlaybooks, mockGoals, mockNetWorth, mockAIInsights, mockVault } from './mockData';
import { runPortfolioAccounting } from './portfolioEngine';

function getWeekKey(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function recalculateAnalyticsSnapshots(
  trades: Trade[],
  brokers: Broker[],
  bankAccounts: BankAccount[],
  ledger: CapitalLedgerEntry[]
) {
  const closedTrades = trades.filter(t => t.status === 'CLOSED');

  const createBaseSnapshot = (id: string, periodType: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly', dateStr: string): AnalyticsSnapshot => {
    return {
      id,
      periodType,
      date: dateStr,
      tradeCount: 0,
      winningTrades: 0,
      losingTrades: 0,
      netPnL: 0,
      grossProfit: 0,
      grossLoss: 0,
      winRate: 0,
      profitFactor: 0,
      averageRR: 0,
      largestWinner: 0,
      largestLoser: 0,
      capitalUsed: 0,
      returnPercentage: 0,
      bestStrategy: 'N/A',
      worstStrategy: 'N/A',
      bestSymbol: 'N/A',
      worstSymbol: 'N/A',
      dayReviewScore: 100,
      scoreBreakdown: {
        discipline: 100,
        riskManagement: 100,
        execution: 100,
        strategyAdherence: 100,
        psychology: 100,
        pnlQuality: 100,
        summary: 'No trades executed in this period.'
      },
      aiReview: {
        whatWorked: 'No trades to analyze.',
        whatFailed: 'No trades to analyze.',
        bestSetup: 'N/A',
        worstSetup: 'N/A',
        psychologicalMistakes: 'None detected.',
        improvementSuggestions: 'Trade liquid instruments with structural setups.',
        riskSuggestions: 'Maintain a 1:2 risk-to-reward ratio minimum.',
        capitalSuggestions: 'Keep capital allocations optimized across accounts.'
      },
      treasury: {
        capitalUsed: 0,
        brokerUsed: 'None',
        bankSource: 'None',
        accountSource: 'None',
        capitalEfficiency: 0,
        returnOnCapital: 0
      }
    };
  };

  const aggregateSnapshot = (
    baseSnap: AnalyticsSnapshot,
    periodTrades: Trade[],
    periodLedger: CapitalLedgerEntry[],
    periodBrokers: Broker[]
  ): AnalyticsSnapshot => {
    if (periodTrades.length === 0) return baseSnap;

    const count = periodTrades.length;
    const wins = periodTrades.filter(t => (t.pnl || 0) > 0);
    const losses = periodTrades.filter(t => (t.pnl || 0) < 0);
    const netPnL = periodTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const grossProfit = wins.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const grossLoss = losses.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0);
    const winRate = count > 0 ? (wins.length / count) * 100 : 0;
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;
    
    const rrs = periodTrades.filter(t => t.rr !== undefined).map(t => t.rr);
    const averageRR = rrs.length > 0 ? rrs.reduce((sum, r) => sum + r, 0) / rrs.length : 2.0;

    let largestWinner = 0;
    let largestLoser = 0;
    periodTrades.forEach(t => {
      if (t.pnl !== null) {
        if (t.pnl > largestWinner) largestWinner = t.pnl;
        if (t.pnl < largestLoser) largestLoser = t.pnl;
      }
    });

    const capitalUsed = periodTrades.reduce((sum, t) => sum + (t.quantity * t.entryPrice), 0);

    const strategyPnL: Record<string, number> = {};
    const symbolPnL: Record<string, number> = {};
    periodTrades.forEach(t => {
      const setup = t.setup || 'Unplanned Trade';
      strategyPnL[setup] = (strategyPnL[setup] || 0) + (t.pnl || 0);
      symbolPnL[t.symbol] = (symbolPnL[t.symbol] || 0) + (t.pnl || 0);
    });

    let bestStrategy = 'N/A';
    let worstStrategy = 'N/A';
    let bestSymbol = 'N/A';
    let worstSymbol = 'N/A';

    let maxStratPnL = -Infinity;
    let minStratPnL = Infinity;
    Object.entries(strategyPnL).forEach(([strat, pnl]) => {
      if (pnl > maxStratPnL) { maxStratPnL = pnl; bestStrategy = strat; }
      if (pnl < minStratPnL) { minStratPnL = pnl; worstStrategy = strat; }
    });

    let maxSymPnL = -Infinity;
    let minSymPnL = Infinity;
    Object.entries(symbolPnL).forEach(([sym, pnl]) => {
      if (pnl > maxSymPnL) { maxSymPnL = pnl; bestSymbol = sym; }
      if (pnl < minSymPnL) { minSymPnL = pnl; worstSymbol = sym; }
    });

    let disciplineScore = 100;
    let psychologyScore = 100;
    let impulsiveCount = 0;
    let revengeCount = 0;
    let greedyCount = 0;
    let fearfulCount = 0;
    let mistakesCount = 0;

    periodTrades.forEach(t => {
      if (t.emotion === 'Impulsive') { disciplineScore -= 20; impulsiveCount++; }
      if (t.emotion === 'Revenge Trading') { disciplineScore -= 25; revengeCount++; }
      if (t.emotion === 'Greedy') { psychologyScore -= 15; greedyCount++; }
      if (t.emotion === 'Fearful') { psychologyScore -= 10; fearfulCount++; }
      if (t.mistakes && t.mistakes.length > 0) {
        mistakesCount += t.mistakes.length;
        disciplineScore -= (t.mistakes.length * 10);
      }
    });
    disciplineScore = Math.max(0, Math.min(100, disciplineScore));
    psychologyScore = Math.max(0, Math.min(100, psychologyScore));

    const tradesWithStops = periodTrades.filter(t => t.stoplossValue !== undefined && t.stoplossValue > 0);
    const riskManagementScore = Math.round(count > 0 ? (tradesWithStops.length / count) * 100 : 100);

    const executionScore = Math.max(0, Math.min(100, Math.round(averageRR >= 2 ? 100 : (averageRR / 2) * 100)));

    const unplannedTrades = periodTrades.filter(t => t.setup === 'Unplanned Trade' || !t.setup);
    const strategyAdherenceScore = Math.max(0, Math.min(100, Math.round(count > 0 ? ((count - unplannedTrades.length) / count) * 100 : 100)));

    const pnlQualityScore = Math.max(0, Math.min(100, Math.round((winRate * 0.6) + (Math.min(profitFactor, 3) / 3 * 40))));

    const dayReviewScore = Math.round(
      (disciplineScore * 0.25) +
      (riskManagementScore * 0.20) +
      (executionScore * 0.15) +
      (strategyAdherenceScore * 0.15) +
      (psychologyScore * 0.10) +
      (pnlQualityScore * 0.15)
    );

    let summaryText = 'Excellent trading session. Highly disciplined execution.';
    if (dayReviewScore < 50) {
      summaryText = 'Difficult trading session. High impulsive mistakes and poor risk controls.';
    } else if (dayReviewScore < 75) {
      summaryText = 'Decent execution, but room for improvement in exits and strategy adherence.';
    } else if (disciplineScore < 80) {
      summaryText = 'Good overall results, but emotion-based trades affected discipline.';
    } else if (riskManagementScore < 80) {
      summaryText = 'Strong PnL, but lack of set stop losses is exposing capital to high risk.';
    }

    const whatWorkedList: string[] = [];
    const whatFailedList: string[] = [];
    const mistakesList: string[] = [];

    if (wins.length > 0) {
      whatWorkedList.push(`Profited ₹${grossProfit.toLocaleString('en-IN')} on setup "${bestStrategy}" across ${wins.length} trades.`);
    }
    if (losses.length > 0) {
      whatFailedList.push(`Lost ₹${grossLoss.toLocaleString('en-IN')} on setup "${worstStrategy}" across ${losses.length} trades.`);
    }
    if (impulsiveCount > 0) mistakesList.push(`Revenge/Impulsive trading occurred on ${impulsiveCount + revengeCount} positions.`);
    if (mistakesCount > 0) mistakesList.push(`Identified mistakes like FOMO and chasing price.`);

    const aiReview: AIReviewEngineOutput = {
      whatWorked: whatWorkedList.join(' ') || 'Maintained flat positions. No significant winners.',
      whatFailed: whatFailedList.join(' ') || 'No significant losses logged.',
      bestSetup: bestStrategy,
      worstSetup: worstStrategy,
      psychologicalMistakes: mistakesList.join(' ') || 'None detected. Strong emotional control.',
      improvementSuggestions: unplannedTrades.length > 0
        ? `Avoid unplanned trades. You took ${unplannedTrades.length} discretionary trades outside your playbooks.`
        : `Continue trading "${bestStrategy}". Excellent setup alignment.`,
      riskSuggestions: tradesWithStops.length < count
        ? `Ensure strict stop loss orders are set before entering positions. ${count - tradesWithStops.length} trades entered without active stops.`
        : 'Good risk hygiene. Capital protected with system stops.',
      capitalSuggestions: `Capital deployment was ₹${capitalUsed.toLocaleString('en-IN')}. Return on capital is ${(capitalUsed > 0 ? (netPnL / capitalUsed) * 100 : 0).toFixed(1)}%.`
    };

    const brokersUsed = Array.from(new Set(periodTrades.map(t => {
      const broker = periodBrokers.find(b => b.id === t.brokerId);
      return broker ? broker.name : 'Unknown';
    }))).join(', ');

    const bankSources = Array.from(new Set(periodLedger
      .filter(l => l.toAccountName.toLowerCase().includes('reserve') || periodBrokers.some(b => l.toAccountName.toLowerCase().includes(b.name.toLowerCase())))
      .map(l => l.fromAccountName)
    )).join(', ') || 'Central Trading Reserve';

    const returnOnCapital = capitalUsed > 0 ? (netPnL / capitalUsed) * 100 : 0;
    const capitalEfficiency = Math.round(capitalUsed > 0 ? Math.min((netPnL / capitalUsed) * 100 * 2, 100) : 0);

    const treasury: TreasuryIntegrationInfo = {
      capitalUsed,
      brokerUsed: brokersUsed || 'N/A',
      bankSource: bankSources,
      accountSource: brokersUsed || 'Unknown Broker',
      capitalEfficiency,
      returnOnCapital: Math.round(returnOnCapital * 100) / 100
    };

    const returnPercentage = capitalUsed > 0 ? (netPnL / capitalUsed) * 100 : 0;

    return {
      ...baseSnap,
      tradeCount: count,
      winningTrades: wins.length,
      losingTrades: losses.length,
      netPnL,
      grossProfit,
      grossLoss,
      winRate: Math.round(winRate * 10) / 10,
      profitFactor: Math.round(profitFactor * 100) / 100,
      averageRR: Math.round(averageRR * 100) / 100,
      largestWinner,
      largestLoser,
      capitalUsed,
      returnPercentage: Math.round(returnPercentage * 100) / 100,
      bestStrategy,
      worstStrategy,
      bestSymbol,
      worstSymbol,
      dayReviewScore,
      scoreBreakdown: {
        discipline: disciplineScore,
        riskManagement: riskManagementScore,
        execution: executionScore,
        strategyAdherence: strategyAdherenceScore,
        psychology: psychologyScore,
        pnlQuality: pnlQualityScore,
        summary: summaryText
      },
      aiReview,
      treasury
    };
  };

  const dailyMap: Record<string, Trade[]> = {};
  const weeklyMap: Record<string, Trade[]> = {};
  const monthlyMap: Record<string, Trade[]> = {};
  const quarterlyMap: Record<string, Trade[]> = {};
  const yearlyMap: Record<string, Trade[]> = {};

  closedTrades.forEach(t => {
    if (!t.date) return;
    const dateObj = new Date(t.date);
    const dailyKey = t.date.split('T')[0];
    if (!dailyMap[dailyKey]) dailyMap[dailyKey] = [];
    dailyMap[dailyKey].push(t);

    const weeklyKey = getWeekKey(dateObj);
    if (!weeklyMap[weeklyKey]) weeklyMap[weeklyKey] = [];
    weeklyMap[weeklyKey].push(t);

    const monthlyKey = dailyKey.substring(0, 7);
    if (!monthlyMap[monthlyKey]) monthlyMap[monthlyKey] = [];
    monthlyMap[monthlyKey].push(t);

    const quarter = Math.floor(dateObj.getMonth() / 3) + 1;
    const quarterlyKey = `${dateObj.getFullYear()}-Q${quarter}`;
    if (!quarterlyMap[quarterlyKey]) quarterlyMap[quarterlyKey] = [];
    quarterlyMap[quarterlyKey].push(t);

    const yearlyKey = String(dateObj.getFullYear());
    if (!yearlyMap[yearlyKey]) yearlyMap[yearlyKey] = [];
    yearlyMap[yearlyKey].push(t);
  });

  const dailyAnalytics: AnalyticsSnapshot[] = Object.entries(dailyMap).map(([key, list]) => {
    return aggregateSnapshot(createBaseSnapshot(key, 'daily', key), list, ledger, brokers);
  });

  const weeklyAnalytics: AnalyticsSnapshot[] = Object.entries(weeklyMap).map(([key, list]) => {
    return aggregateSnapshot(createBaseSnapshot(key, 'weekly', key), list, ledger, brokers);
  });

  const monthlyAnalytics: AnalyticsSnapshot[] = Object.entries(monthlyMap).map(([key, list]) => {
    return aggregateSnapshot(createBaseSnapshot(key, 'monthly', key), list, ledger, brokers);
  });

  const quarterlyAnalytics: AnalyticsSnapshot[] = Object.entries(quarterlyMap).map(([key, list]) => {
    return aggregateSnapshot(createBaseSnapshot(key, 'quarterly', key), list, ledger, brokers);
  });

  const yearlyAnalytics: AnalyticsSnapshot[] = Object.entries(yearlyMap).map(([key, list]) => {
    return aggregateSnapshot(createBaseSnapshot(key, 'yearly', key), list, ledger, brokers);
  });

  return {
    dailyAnalytics,
    weeklyAnalytics,
    monthlyAnalytics,
    quarterlyAnalytics,
    yearlyAnalytics
  };
}

// DB Auto-Sync Helpers
let lastSyncedDataStr = '';

const syncState = async (state: any) => {
  try {
    await fetch('/api/db/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brokers: state.brokers,
        bankAccounts: state.bankAccounts,
        ledger: state.ledger,
        trades: state.trades,
        playbooks: state.playbooks,
        goals: state.goals,
        netWorth: state.netWorth,
        aiInsights: state.aiInsights,
        vault: state.vault,
        importBatches: state.importBatches,
        dailyAnalytics: state.dailyAnalytics,
        weeklyAnalytics: state.weeklyAnalytics,
        monthlyAnalytics: state.monthlyAnalytics,
        quarterlyAnalytics: state.quarterlyAnalytics,
        yearlyAnalytics: state.yearlyAnalytics,
        portfolioTrades: state.portfolioTrades,
        fifoLots: state.fifoLots,
        portfolioHoldings: state.portfolioHoldings,
        realizedTrades: state.realizedTrades,
        dailySnapshots: state.dailySnapshots,
        corporateActions: state.corporateActions,
        validationWarnings: state.validationWarnings
      })
    });
  } catch (err) {
    console.error('Failed to sync state to database:', err);
  }
};

const triggerSync = () => {
  setTimeout(() => {
    syncState(useStore.getState());
  }, 10);
};

const syncMiddleware = (config: any) => (set: any, get: any, api: any) =>
  config(
    (args: any) => {
      set(args);
      const state = get();
      if (state.isHydrated) {
        const currentData = {
          brokers: state.brokers,
          bankAccounts: state.bankAccounts,
          ledger: state.ledger,
          trades: state.trades,
          playbooks: state.playbooks,
          goals: state.goals,
          netWorth: state.netWorth,
          aiInsights: state.aiInsights,
          vault: state.vault,
          importBatches: state.importBatches,
          dailyAnalytics: state.dailyAnalytics,
          weeklyAnalytics: state.weeklyAnalytics,
          monthlyAnalytics: state.monthlyAnalytics,
          quarterlyAnalytics: state.quarterlyAnalytics,
          yearlyAnalytics: state.yearlyAnalytics,
          portfolioTrades: state.portfolioTrades,
          fifoLots: state.fifoLots,
          portfolioHoldings: state.portfolioHoldings,
          realizedTrades: state.realizedTrades,
          dailySnapshots: state.dailySnapshots,
          corporateActions: state.corporateActions,
          validationWarnings: state.validationWarnings
        };
        const currentDataStr = JSON.stringify(currentData);
        if (currentDataStr !== lastSyncedDataStr) {
          lastSyncedDataStr = currentDataStr;
          triggerSync();
        }
      }
    },
    get,
    api
  );

interface ZellaState {
  brokers: Broker[];
  bankAccounts: BankAccount[];
  ledger: CapitalLedgerEntry[];
  trades: Trade[];
  playbooks: Playbook[];
  goals: Goal[];
  netWorth: NetWorthItem[];
  aiInsights: AICoachInsight[];
  vault: FileVaultItem[];
  importBatches: ImportBatch[];
  
  dailyAnalytics: AnalyticsSnapshot[];
  weeklyAnalytics: AnalyticsSnapshot[];
  monthlyAnalytics: AnalyticsSnapshot[];
  quarterlyAnalytics: AnalyticsSnapshot[];
  yearlyAnalytics: AnalyticsSnapshot[];

  portfolioTrades: PortfolioTrade[];
  fifoLots: FIFOLot[];
  portfolioHoldings: PortfolioHolding[];
  realizedTrades: RealizedTrade[];
  dailySnapshots: DailyPortfolioSnapshot[];
  corporateActions: CorporateAction[];
  validationWarnings: ValidationWarning[];
  
  // Filters and active states
  selectedBrokerId: string; // 'all' or specific broker ID
  timeframe: '7d' | '30d' | 'all';
  commandCenterOpen: boolean;
  selectedTradeId: string | null;
  
  // Actions
  setSelectedBrokerId: (id: string) => void;
  setTimeframe: (tf: '7d' | '30d' | 'all') => void;
  setCommandCenterOpen: (open: boolean) => void;
  setSelectedTradeId: (id: string | null) => void;
  
  // Mutators
  addTrade: (trade: Omit<Trade, 'id'>) => void;
  updateTrade: (id: string, updates: Partial<Trade>) => void;
  importTrades: (newTrades: Omit<Trade, 'id'>[]) => void;
  addImportBatch: (batch: ImportBatch, trades: Trade[], portfolioTrades?: PortfolioTrade[]) => void;
  deleteImportBatch: (id: string) => void;
  deleteTrade: (id: string) => void;
  
  addPortfolioTrade: (trade: PortfolioTrade) => void;
  addCorporateAction: (action: CorporateAction) => void;
  processPortfolioFIFO: () => void;
  
  addBroker: (broker: Omit<Broker, 'id' | 'currentCapital' | 'totalPnL' | 'winRate' | 'tradesCount' | 'drawdown'>) => void;
  addBankAccount: (account: Omit<BankAccount, 'id' | 'currentBalance'> & { initialBalance: number }) => void;
  
  transferCapital: (fromAccount: string, toAccount: string, amount: number, date: string, notes: string) => boolean;
  addGoal: (goal: Omit<Goal, 'id' | 'currentValue' | 'isAchieved'>) => void;
  addPlaybook: (playbook: Omit<Playbook, 'id'>) => void;
  
  isLoggedIn: boolean;
  currentUser?: { id: string; email: string; username: string; role: string; status: string; };
  subscription?: any;
  login: (userId: string, pass: string) => boolean;
  logout: () => void;
  resetAllData: () => void;
  resetSelectiveData: (options: { trades?: boolean; treasury?: boolean; brokers?: boolean; goals?: boolean; playbooks?: boolean; }) => void;
  adjustBankAccountBalance: (id: string, newBalance: number, notes?: string) => void;
  
  currency: string;
  setCurrency: (c: string) => void;
  formatMoney: (val: number) => string;

  // V2 Filtering & Sync System
  dateRangeMode: string;
  customStartDate: string | null;
  customEndDate: string | null;
  setDateRangeFilter: (mode: string, start?: string | null, end?: string | null) => void;
  isHydrated: boolean;
  hydrateStore: () => Promise<void>;
}

export const useStore = create<ZellaState>(
  syncMiddleware((set: any, get: any) => ({
    // Filter and Hydration states
    dateRangeMode: 'all',
    customStartDate: null,
    customEndDate: null,
    setDateRangeFilter: (mode: string, start: string | null = null, end: string | null = null) => set({
      dateRangeMode: mode,
      customStartDate: start,
      customEndDate: end
    }),
    isHydrated: false,
    hydrateStore: async () => {
      try {
        // 0. Verify active session with backend
        const sessionRes = await fetch('/api/auth/session');
        const sessionJson = await sessionRes.json();
        if (!sessionJson.success) {
          set({ isLoggedIn: false, isHydrated: false, currentUser: undefined, subscription: undefined });
          return;
        }

        set({
          isLoggedIn: true,
          currentUser: sessionJson.user,
          subscription: sessionJson.subscription
        });

        // 1. Fetch dashboard cache for instant load
        try {
          const dashRes = await fetch('/api/dashboard');
          const dashJson = await dashRes.json();
          if (dashJson.success && dashJson.data) {
            const d = dashJson.data;
            set({
              portfolioHoldings: d.holdings || [],
              fifoLots: d.fifoLots || [],
              realizedTrades: d.recentTrades || []
            });
          }
        } catch (e) {
          console.warn('Failed to pre-hydrate from dashboard API:', e);
        }

        // 2. Connect to WebSocket update stream
        try {
          const { io } = await import('socket.io-client');
          const socket = io('http://localhost:3001');
          socket.on('connect', () => {
            console.log('Zustand Store: Connected to WebSocket Gateway.');
            socket.emit('subscribe_broker', 'all');
            const state = get();
            if (state.brokers) {
              state.brokers.forEach((b: any) => socket.emit('subscribe_broker', b.id));
            }
          });
          socket.on('dashboard_updated', (data: any) => {
            console.log('Zustand Store: Received dashboard push update:', data);
            set({
              portfolioHoldings: data.holdings || [],
              fifoLots: data.fifoLots || [],
              realizedTrades: data.recentTrades || []
            });
          });
        } catch (e) {
          console.warn('Failed to initialize WebSocket client connection:', e);
        }

        // 3. Fetch full DB state
        const res = await fetch('/api/db/sync');
        const json = await res.json();
        if (json.success && json.data) {
          const snaps = (json.data.dailyAnalytics && json.data.dailyAnalytics.length > 0)
            ? {
                dailyAnalytics: json.data.dailyAnalytics,
                weeklyAnalytics: json.data.weeklyAnalytics,
                monthlyAnalytics: json.data.monthlyAnalytics,
                quarterlyAnalytics: json.data.quarterlyAnalytics,
                yearlyAnalytics: json.data.yearlyAnalytics
              }
            : recalculateAnalyticsSnapshots(
                json.data.trades !== undefined && json.data.trades !== null ? json.data.trades : mockTrades,
                json.data.brokers !== undefined && json.data.brokers !== null ? json.data.brokers : mockBrokers,
                json.data.bankAccounts !== undefined && json.data.bankAccounts !== null ? json.data.bankAccounts : mockBankAccounts,
                json.data.ledger !== undefined && json.data.ledger !== null ? json.data.ledger : mockLedger
              );

          const currentData = {
            brokers: json.data.brokers !== undefined && json.data.brokers !== null ? json.data.brokers : mockBrokers,
            bankAccounts: json.data.bankAccounts !== undefined && json.data.bankAccounts !== null ? json.data.bankAccounts : mockBankAccounts,
            ledger: json.data.ledger !== undefined && json.data.ledger !== null ? json.data.ledger : mockLedger,
            trades: json.data.trades !== undefined && json.data.trades !== null ? json.data.trades : mockTrades,
            playbooks: json.data.playbooks !== undefined && json.data.playbooks !== null ? json.data.playbooks : mockPlaybooks,
            goals: json.data.goals !== undefined && json.data.goals !== null ? json.data.goals : mockGoals,
            netWorth: json.data.netWorth !== undefined && json.data.netWorth !== null ? json.data.netWorth : mockNetWorth,
            aiInsights: json.data.aiInsights !== undefined && json.data.aiInsights !== null ? json.data.aiInsights : mockAIInsights,
            vault: json.data.vault !== undefined && json.data.vault !== null ? json.data.vault : mockVault,
            importBatches: json.data.importBatches || [],
            portfolioTrades: json.data.portfolioTrades || [],
            fifoLots: json.data.fifoLots || [],
            portfolioHoldings: json.data.portfolioHoldings || [],
            realizedTrades: json.data.realizedTrades || [],
            dailySnapshots: json.data.dailySnapshots || [],
            corporateActions: json.data.corporateActions || [],
            validationWarnings: json.data.validationWarnings || [],
            ...snaps
          };
          lastSyncedDataStr = JSON.stringify(currentData);
          set({
            ...currentData,
            isHydrated: true
          });
        } else {
          set({ isHydrated: true });
          const state = get();
          const snaps = recalculateAnalyticsSnapshots(state.trades, state.brokers, state.bankAccounts, state.ledger);
          const currentData = {
            brokers: state.brokers,
            bankAccounts: state.bankAccounts,
            ledger: state.ledger,
            trades: state.trades,
            playbooks: state.playbooks,
            goals: state.goals,
            netWorth: state.netWorth,
            aiInsights: state.aiInsights,
            vault: state.vault,
            importBatches: state.importBatches,
            portfolioTrades: state.portfolioTrades || [],
            fifoLots: state.fifoLots || [],
            portfolioHoldings: state.portfolioHoldings || [],
            realizedTrades: state.realizedTrades || [],
            dailySnapshots: state.dailySnapshots || [],
            corporateActions: state.corporateActions || [],
            validationWarnings: state.validationWarnings || [],
            dailyAnalytics: snaps.dailyAnalytics,
            weeklyAnalytics: snaps.weeklyAnalytics,
            monthlyAnalytics: snaps.monthlyAnalytics,
            quarterlyAnalytics: snaps.quarterlyAnalytics,
            yearlyAnalytics: snaps.yearlyAnalytics
          };
          lastSyncedDataStr = JSON.stringify(currentData);
          set(currentData);
          triggerSync();
        }
      } catch (err) {
        console.error('Failed to hydrate store:', err);
        set({ isHydrated: true });
      }
    },

  brokers: mockBrokers,
  bankAccounts: mockBankAccounts,
  ledger: mockLedger,
  trades: mockTrades,
  playbooks: mockPlaybooks,
  goals: mockGoals,
  netWorth: mockNetWorth,
  aiInsights: mockAIInsights,
  vault: mockVault,
  importBatches: [],
  dailyAnalytics: [],
  weeklyAnalytics: [],
  monthlyAnalytics: [],
  quarterlyAnalytics: [],
  yearlyAnalytics: [],
  
  portfolioTrades: [],
  fifoLots: [],
  portfolioHoldings: [],
  realizedTrades: [],
  dailySnapshots: [],
  corporateActions: [],
  validationWarnings: [],
  
  isLoggedIn: false,
  currentUser: undefined,
  subscription: undefined,
  currency: 'INR',
  login: (userId: string, pass: string) => {
    // Legacy client-side check, backend auth API is preferred
    const isCorrect = (userId === 'inamul' || userId === 'inamannkk@gmail.com') && pass === 'zella2026';
    if (isCorrect) {
      set({ isLoggedIn: true });
    }
    return isCorrect;
  },
  logout: () => {
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    set({ isLoggedIn: false, isHydrated: false, currentUser: undefined, subscription: undefined });
  },
  
  selectedBrokerId: 'all',
  timeframe: 'all',
  commandCenterOpen: false,
  selectedTradeId: null,
  
  setSelectedBrokerId: (id: string) => set({ selectedBrokerId: id }),
  setTimeframe: (tf: '7d' | '30d' | 'all') => set({ timeframe: tf }),
  setCommandCenterOpen: (open: boolean) => set({ commandCenterOpen: open }),
  setSelectedTradeId: (id: string | null) => set({ selectedTradeId: id }),
  
  addTrade: (tradeData: Omit<Trade, 'id'>) => {
    set((state: ZellaState) => {
      const tradeId = `t_${Date.now()}`;
      const newPortfolioTrades: PortfolioTrade[] = [];

      const segmentMap: Record<string, 'EQUITY_DELIVERY' | 'EQUITY_INTRADAY' | 'FUTURES' | 'OPTIONS' | 'CURRENCY' | 'COMMODITY'> = {
        'Delivery': 'EQUITY_DELIVERY',
        'Intraday': 'EQUITY_INTRADAY',
        'F&O': 'OPTIONS',
        'Commodity': 'COMMODITY',
        'Currency': 'CURRENCY'
      };

      let segmentVal: 'EQUITY_DELIVERY' | 'EQUITY_INTRADAY' | 'FUTURES' | 'OPTIONS' | 'CURRENCY' | 'COMMODITY' = 'EQUITY_DELIVERY';
      if (tradeData.tags) {
        if (tradeData.tags.includes('Intraday')) segmentVal = 'EQUITY_INTRADAY';
        else if (tradeData.tags.includes('F&O')) segmentVal = 'OPTIONS';
        else if (tradeData.tags.includes('Futures')) segmentVal = 'FUTURES';
        else if (tradeData.tags.includes('Currency')) segmentVal = 'CURRENCY';
        else if (tradeData.tags.includes('Commodity')) segmentVal = 'COMMODITY';
      }

      const brokerName = state.brokers.find(b => b.id === tradeData.brokerId)?.name || 'Zerodha';

      // 1. BUY execution
      const buyTrade: PortfolioTrade = {
        tradeId: `${tradeId}_buy`,
        symbol: tradeData.symbol,
        segment: segmentVal,
        buySell: 'BUY',
        quantity: tradeData.quantity,
        price: tradeData.entryPrice,
        tradeDate: tradeData.date.split('T')[0],
        tradeTime: '09:15:00',
        brokerage: 0,
        stt: 0,
        gst: 0,
        exchangeCharges: 0,
        sebiCharges: 0,
        stampDuty: 0,
        netAmount: tradeData.quantity * tradeData.entryPrice,
        sourceBroker: brokerName,
        notes: tradeData.notes,
        emotion: tradeData.emotion,
        mistakes: tradeData.mistakes,
        lessonsLearned: tradeData.lessonsLearned
      };
      newPortfolioTrades.push(buyTrade);

      // 2. SELL execution (manual closed trade)
      if (tradeData.status === 'CLOSED' && tradeData.exitPrice > 0) {
        const sellTrade: PortfolioTrade = {
          tradeId: `${tradeId}_sell`,
          symbol: tradeData.symbol,
          segment: segmentVal,
          buySell: 'SELL',
          quantity: tradeData.quantity,
          price: tradeData.exitPrice,
          tradeDate: tradeData.date.split('T')[0],
          tradeTime: '15:15:00',
          brokerage: 0,
          stt: 0,
          gst: 0,
          exchangeCharges: 0,
          sebiCharges: 0,
          stampDuty: 0,
          netAmount: tradeData.quantity * tradeData.exitPrice,
          sourceBroker: brokerName,
          notes: tradeData.notes,
          emotion: tradeData.emotion,
          mistakes: tradeData.mistakes,
          lessonsLearned: tradeData.lessonsLearned
        };
        newPortfolioTrades.push(sellTrade);
      }

      return {
        portfolioTrades: [...state.portfolioTrades, ...newPortfolioTrades]
      };
    });
    get().processPortfolioFIFO();
  },
  
  updateTrade: (id: string, updates: Partial<Trade>) => {
    set((state: ZellaState) => {
      const updatedPortfolioTrades = state.portfolioTrades.map((pt) => {
        if (pt.tradeId === id || pt.tradeId === `${id}_buy` || pt.tradeId === `${id}_sell`) {
          return {
            ...pt,
            notes: updates.notes !== undefined ? updates.notes : pt.notes,
            emotion: updates.emotion !== undefined ? updates.emotion : pt.emotion,
            mistakes: updates.mistakes !== undefined ? updates.mistakes : pt.mistakes,
            lessonsLearned: updates.lessonsLearned !== undefined ? updates.lessonsLearned : pt.lessonsLearned,
            product: updates.setup !== undefined ? updates.setup : pt.product
          };
        }
        return pt;
      });

      return {
        portfolioTrades: updatedPortfolioTrades
      };
    });
    get().processPortfolioFIFO();
  },
  
  importTrades: (newTradesData: Omit<Trade, 'id'>[]) => {
    newTradesData.forEach(t => get().addTrade(t));
  },
  
  addImportBatch: (batch: ImportBatch, newTrades: Trade[], newPortfolioTrades?: PortfolioTrade[]) => {
    set((state: ZellaState) => {
      const updatedBatches = [batch, ...state.importBatches];
      const updatedPortfolioTrades = [...(newPortfolioTrades || []), ...state.portfolioTrades];
      return {
        importBatches: updatedBatches,
        portfolioTrades: updatedPortfolioTrades
      };
    });
    get().processPortfolioFIFO();
  },

  deleteImportBatch: (id: string) => {
    set((state: ZellaState) => {
      const updatedBatches = state.importBatches.filter(b => b.id !== id);
      const updatedPortfolioTrades = state.portfolioTrades.filter(pt => pt.importBatchId !== id);
      return {
        importBatches: updatedBatches,
        portfolioTrades: updatedPortfolioTrades
      };
    });
    get().processPortfolioFIFO();
  },
  
  deleteTrade: (id: string) => {
    set((state: ZellaState) => {
      const updatedPortfolioTrades = state.portfolioTrades.filter(pt => {
        return pt.tradeId !== id && pt.tradeId !== `${id}_buy` && pt.tradeId !== `${id}_sell`;
      });
      const updatedTrades = state.trades.filter(t => t.id !== id);
      return {
        portfolioTrades: updatedPortfolioTrades,
        trades: updatedTrades
      };
    });
    get().processPortfolioFIFO();
  },
  
  addBroker: (brokerData: Omit<Broker, 'id' | 'currentCapital' | 'totalPnL' | 'winRate' | 'tradesCount' | 'drawdown'>) => {
    const newBroker: Broker = {
      ...brokerData,
      id: `b_${Date.now()}`,
      currentCapital: brokerData.initialCapital,
      totalPnL: 0,
      winRate: 0,
      tradesCount: 0,
      drawdown: 0
    };
    
    set((state: ZellaState) => {
      const updatedBrokers = [...state.brokers, newBroker];
      
      // Also add to Net Worth
      const newNetWorthItem: NetWorthItem = {
        id: `nw_${Date.now()}`,
        category: 'Trading Accounts',
        name: `${brokerData.name} Account`,
        value: brokerData.initialCapital,
        updatedAt: new Date().toISOString().split('T')[0]
      };
      
      const snaps = recalculateAnalyticsSnapshots(state.trades, updatedBrokers, state.bankAccounts, state.ledger);

      return {
        brokers: updatedBrokers,
        netWorth: [...state.netWorth, newNetWorthItem],
        ...snaps
      };
    });
  },
  
  addBankAccount: (accountData: Omit<BankAccount, 'id' | 'currentBalance'> & { initialBalance: number }) => {
    const newAccount: BankAccount = {
      id: `ba_${Date.now()}`,
      bankName: accountData.bankName,
      accountNickname: accountData.accountNickname,
      purpose: accountData.purpose,
      currentBalance: accountData.initialBalance
    };
    
    set((state: ZellaState) => {
      const updatedAccounts = [...state.bankAccounts, newAccount];
      
      // Also add to Net Worth
      const newNetWorthItem: NetWorthItem = {
        id: `nw_${Date.now()}`,
        category: 'Bank Accounts',
        name: accountData.accountNickname,
        value: accountData.initialBalance,
        updatedAt: new Date().toISOString().split('T')[0]
      };
      
      return {
        bankAccounts: updatedAccounts,
        netWorth: [...state.netWorth, newNetWorthItem]
      };
    });
  },
  
  transferCapital: (fromAccountName: string, toAccountName: string, amount: number, date: string, notes: string) => {
    let success = false;
    
    set((state: ZellaState) => {
      // Find source account
      let sourceIsBank = false;
      let sourceIsBroker = false;
      const sourceBank = state.bankAccounts.find(ba => ba.accountNickname === fromAccountName);
      const sourceBroker = state.brokers.find(b => b.name === fromAccountName);
      
      if (sourceBank) {
        if (sourceBank.currentBalance < amount) {
          // Insufficient funds
          return {};
        }
        sourceIsBank = true;
      } else if (sourceBroker) {
        if (sourceBroker.currentCapital < amount) {
          // Insufficient funds
          return {};
        }
        sourceIsBroker = true;
      }
      
      // Find destination account
      let destIsBank = false;
      let destIsBroker = false;
      const destBank = state.bankAccounts.find(ba => ba.accountNickname === toAccountName);
      const destBroker = state.brokers.find(b => b.name === toAccountName);
      
      if (destBank) destIsBank = true;
      else if (destBroker) destIsBroker = true;
      
      if ((!sourceIsBank && !sourceIsBroker && fromAccountName !== 'External Deposit') || 
          (!destIsBank && !destIsBroker && toAccountName !== 'External Withdrawal')) {
        // Invalid transaction accounts
        return {};
      }
      
      success = true;
      
      // Perform balance transfers
      const updatedBanks = state.bankAccounts.map((ba) => {
        let bal = ba.currentBalance;
        if (sourceIsBank && ba.accountNickname === fromAccountName) {
          bal -= amount;
        }
        if (destIsBank && ba.accountNickname === toAccountName) {
          bal += amount;
        }
        return { ...ba, currentBalance: bal };
      });
      
      const updatedBrokers = state.brokers.map((b) => {
        let cap = b.currentCapital;
        let init = b.initialCapital;
        if (sourceIsBroker && b.name === fromAccountName) {
          cap -= amount;
          init -= amount; // adjust base capital on withdrawal
        }
        if (destIsBroker && b.name === toAccountName) {
          cap += amount;
          init += amount; // adjust base capital on deposit
        }
        return { ...b, currentCapital: cap, initialCapital: init };
      });
      
      // Create ledger entry
      const newLedgerEntry: CapitalLedgerEntry = {
        id: `l_${Date.now()}`,
        fromAccountName,
        toAccountName,
        amount,
        date,
        notes
      };
      
      // Update Net Worth values
      const updatedNetWorth = state.netWorth.map((nw) => {
        // Bank account matching
        const matchingBank = updatedBanks.find(ba => ba.accountNickname === nw.name);
        if (matchingBank) {
          return { ...nw, value: matchingBank.currentBalance, updatedAt: date };
        }
        // Broker account matching
        const matchingBroker = updatedBrokers.find(b => `${b.name} Account` === nw.name || b.name === nw.name);
        if (matchingBroker) {
          return { ...nw, value: matchingBroker.currentCapital, updatedAt: date };
        }
        return nw;
      });

      const updatedLedger = [newLedgerEntry, ...state.ledger];
      const snaps = recalculateAnalyticsSnapshots(state.trades, updatedBrokers, updatedBanks, updatedLedger);
      
      return {
        bankAccounts: updatedBanks,
        brokers: updatedBrokers,
        ledger: updatedLedger,
        netWorth: updatedNetWorth,
        ...snaps
      };
    });
    
    return success;
  },
  
  addGoal: (goalData: Omit<Goal, 'id' | 'currentValue' | 'isAchieved'>) => {
    const newGoal: Goal = {
      ...goalData,
      id: `g_${Date.now()}`,
      currentValue: 0,
      isAchieved: false
    };
    set((state: ZellaState) => ({ goals: [...state.goals, newGoal] }));
  },
  
  addPlaybook: (playbookData: Omit<Playbook, 'id'>) => {
    const newPlaybook: Playbook = {
      ...playbookData,
      id: `p_${Date.now()}`
    };
    set((state: ZellaState) => ({ playbooks: [...state.playbooks, newPlaybook] }));
  },
  
  setCurrency: (c: string) => set({ currency: c }),
  formatMoney: (val: number) => {
    const currency = get().currency || 'INR';
    const rate = ({
      INR: 1,
      USD: 0.012,
      EUR: 0.011,
      GBP: 0.0095,
      JPY: 1.92,
      AUD: 0.018,
      CAD: 0.016
    } as Record<string, number>)[currency] || 1;
    const symbol = ({
      INR: '₹',
      USD: '$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      AUD: 'A$',
      CAD: 'C$'
    } as Record<string, string>)[currency] || '₹';
    
    const converted = val * rate;
    return `${symbol}${converted.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US', {
      maximumFractionDigits: 0
    })}`;
  },
  resetSelectiveData: (options: { trades?: boolean; treasury?: boolean; brokers?: boolean; goals?: boolean; playbooks?: boolean; }) => {
    const updates: any = {};
    if (options.trades) {
      updates.trades = [];
      updates.portfolioTrades = [];
      updates.fifoLots = [];
      updates.portfolioHoldings = [];
      updates.realizedTrades = [];
      updates.dailySnapshots = [];
      updates.importBatches = [];
      updates.dailyAnalytics = [];
      updates.weeklyAnalytics = [];
      updates.monthlyAnalytics = [];
      updates.quarterlyAnalytics = [];
      updates.yearlyAnalytics = [];
      updates.validationWarnings = [];
    }
    if (options.treasury) {
      updates.bankAccounts = [];
      updates.ledger = [];
    }
    if (options.brokers) {
      updates.brokers = [];
    }
    if (options.goals) {
      updates.goals = [];
    }
    if (options.playbooks) {
      updates.playbooks = [];
    }
    set(updates);
    get().processPortfolioFIFO();
  },
  
  resetAllData: () => {
    set({
      brokers: mockBrokers,
      bankAccounts: mockBankAccounts,
      ledger: mockLedger,
      trades: mockTrades,
      playbooks: mockPlaybooks,
      goals: mockGoals,
      netWorth: mockNetWorth,
      aiInsights: mockAIInsights,
      vault: mockVault,
      importBatches: [],
      dailyAnalytics: [],
      weeklyAnalytics: [],
      monthlyAnalytics: [],
      quarterlyAnalytics: [],
      yearlyAnalytics: [],
      portfolioTrades: [],
      fifoLots: [],
      portfolioHoldings: [],
      realizedTrades: [],
      dailySnapshots: [],
      corporateActions: [],
      validationWarnings: []
    });
  },
  
  addPortfolioTrade: (trade: PortfolioTrade) => {
    set((state: ZellaState) => ({
      portfolioTrades: [...state.portfolioTrades, trade]
    }));
    get().processPortfolioFIFO();
  },

  addCorporateAction: (action: CorporateAction) => {
    set((state: ZellaState) => ({
      corporateActions: [...state.corporateActions, action]
    }));
    get().processPortfolioFIFO();
  },

  processPortfolioFIFO: () => {
    set((state: ZellaState) => {
      const rawTrades = state.portfolioTrades || [];
      const corpActions = state.corporateActions || [];
      
      const marketPrices: Record<string, number> = {};
      state.portfolioHoldings.forEach(h => {
        marketPrices[h.symbol] = h.currentPrice;
      });

      // Calculate initial cash dynamically from active bank accounts
      const initialCash = state.bankAccounts.reduce((sum, ba) => sum + ba.currentBalance, 0); 

      const results = runPortfolioAccounting(rawTrades, corpActions, marketPrices, initialCash);

      // Re-map brokers capital based on realized trades PnL
      const updatedBrokers = state.brokers.map(b => {
        const brokerRealized = results.realizedTrades.filter(rt => {
          const matchingTrade = rawTrades.find(t => t.tradeId === rt.tradeId);
          return matchingTrade && matchingTrade.sourceBroker.toLowerCase().includes(b.name.toLowerCase());
        });

        const totalPnL = brokerRealized.reduce((sum, rt) => sum + rt.netProfit, 0);
        const winCount = brokerRealized.filter(rt => rt.netProfit > 0).length;
        const winRate = brokerRealized.length > 0 ? (winCount / brokerRealized.length) * 100 : 0;

        return {
          ...b,
          currentCapital: b.initialCapital + totalPnL,
          totalPnL,
          winRate: Math.round(winRate * 10) / 10,
          tradesCount: brokerRealized.length
        };
      });

      // Sync simple trades list for legacy pages compatibility
      const simpleTrades: Trade[] = [];
      results.realizedTrades.forEach(rt => {
        const sellTrade = rawTrades.find(t => t.tradeId === rt.tradeId);
        if (sellTrade) {
          const matchingBroker = state.brokers.find(b => sellTrade.sourceBroker.toLowerCase().includes(b.name.toLowerCase()));

          simpleTrades.push({
            id: rt.tradeId,
            date: sellTrade.tradeDate,
            symbol: sellTrade.symbol,
            setup: sellTrade.product || 'FIFO Match',
            side: 'SELL',
            quantity: sellTrade.quantity,
            entryPrice: rt.fifoCost / sellTrade.quantity,
            exitPrice: sellTrade.price,
            pnl: rt.netProfit,
            rr: 2.0,
            brokerId: matchingBroker?.id || 'b1',
            status: 'CLOSED',
            tags: ['Imported', sellTrade.segment],
            notes: sellTrade.notes || `FIFO Cost: ₹${rt.fifoCost.toLocaleString('en-IN')}. Matched Buy Trade IDs: ${rt.matchedBuyTradeIds.join(', ')}. Charges: ₹${rt.charges.toLocaleString('en-IN')}`,
            emotion: sellTrade.emotion || 'Disciplined',
            mistakes: sellTrade.mistakes || [],
            lessonsLearned: sellTrade.lessonsLearned || `Holding period: ${rt.holdingPeriod} days. Tax Category: ${rt.taxCategory}`
          });
        }
      });

      results.openLots.forEach(lot => {
        const buyTrade = rawTrades.find(t => t.tradeId === lot.sourceTradeId);
        simpleTrades.push({
          id: lot.id,
          date: lot.date,
          symbol: lot.symbol,
          setup: 'Open Position',
          side: 'BUY',
          quantity: lot.quantity,
          entryPrice: lot.price,
          exitPrice: 0,
          pnl: 0,
          rr: 2.0,
          brokerId: 'b1',
          status: 'OPEN',
          tags: ['Open Position', lot.segment],
          notes: buyTrade?.notes || `FIFO Open lot. Price: ₹${lot.price.toLocaleString('en-IN')}`,
          emotion: buyTrade?.emotion || 'Disciplined',
          mistakes: buyTrade?.mistakes || [],
          lessonsLearned: buyTrade?.lessonsLearned || ''
        });
      });

      // Recalculate monthly/weekly snapshots from simpleTrades (compatibility)
      const snaps = recalculateAnalyticsSnapshots(simpleTrades, updatedBrokers, state.bankAccounts, state.ledger);

      return {
        portfolioHoldings: results.holdings,
        realizedTrades: results.realizedTrades,
        dailySnapshots: results.dailySnapshots,
        validationWarnings: results.warnings,
        fifoLots: results.openLots,
        brokers: updatedBrokers,
        trades: simpleTrades,
        ...snaps
      };
    });
  },
  
  adjustBankAccountBalance: (id: string, newBalance: number, notes?: string) => {
    set((state: ZellaState) => {
      const account = state.bankAccounts.find(ba => ba.id === id);
      if (!account) return {};

      const oldBalance = account.currentBalance;
      const diff = newBalance - oldBalance;
      if (diff === 0) return {};

      // 1. Update the bank account balance
      const updatedAccounts = state.bankAccounts.map((ba) => {
        if (ba.id === id) {
          return { ...ba, currentBalance: newBalance };
        }
        return ba;
      });

      // 2. Create a ledger entry for the adjustment
      const isWithdrawal = diff < 0;
      const ledgerEntry: CapitalLedgerEntry = {
        id: `l_${Date.now()}`,
        fromAccountName: isWithdrawal ? account.accountNickname : 'External Deposit',
        toAccountName: isWithdrawal ? 'External Withdrawal' : account.accountNickname,
        amount: Math.abs(diff),
        date: new Date().toISOString().split('T')[0],
        notes: notes || (isWithdrawal ? 'Personal Withdrawal (Manual Adjustment)' : 'External Deposit (Manual Adjustment)')
      };

      // 3. Update the matching Net Worth item
      const updatedNetWorth = state.netWorth.map((nw) => {
        if (nw.name === account.accountNickname) {
          return {
            ...nw,
            value: newBalance,
            updatedAt: new Date().toISOString().split('T')[0]
          };
        }
        return nw;
      });

      const updatedLedger = [ledgerEntry, ...state.ledger];
      const snaps = recalculateAnalyticsSnapshots(state.trades, state.brokers, updatedAccounts, updatedLedger);

      return {
        bankAccounts: updatedAccounts,
        ledger: updatedLedger,
        netWorth: updatedNetWorth,
        ...snaps
      };
    });
  }
  }))
);

// Date bounds helper
export function getDateRangeBounds(mode: string, customStart: string | null, customEnd: string | null): { start: Date; end: Date } | null {
  const now = new Date();
  
  const startOfDay = (d: Date) => {
    const r = new Date(d);
    r.setHours(0, 0, 0, 0);
    return r;
  };
  const endOfDay = (d: Date) => {
    const r = new Date(d);
    r.setHours(23, 59, 59, 999);
    return r;
  };

  switch (mode) {
    case 'today': {
      return { start: startOfDay(now), end: endOfDay(now) };
    }
    case 'yesterday': {
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      return { start: startOfDay(yest), end: endOfDay(yest) };
    }
    case 'week': {
      const start = new Date(now);
      const day = start.getDay();
      const diff = start.getDate() - day + (day === 0 ? -6 : 1);
      start.setDate(diff);
      return { start: startOfDay(start), end: endOfDay(now) };
    }
    case 'last_week': {
      const start = new Date(now);
      const day = start.getDay();
      const diff = start.getDate() - day - 6 + (day === 0 ? -6 : 1);
      start.setDate(diff);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      return { start: startOfDay(start), end: endOfDay(end) };
    }
    case 'month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: startOfDay(start), end: endOfDay(now) };
    }
    case 'last_month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: startOfDay(start), end: endOfDay(end) };
    }
    case 'quarter': {
      const quarter = Math.floor(now.getMonth() / 3);
      const start = new Date(now.getFullYear(), quarter * 3, 1);
      return { start: startOfDay(start), end: endOfDay(now) };
    }
    case 'year': {
      const start = new Date(now.getFullYear(), 0, 1);
      return { start: startOfDay(start), end: endOfDay(now) };
    }
    case 'custom': {
      if (customStart && customEnd) {
        return { start: startOfDay(new Date(customStart)), end: endOfDay(new Date(customEnd)) };
      }
      return null;
    }
    case 'all':
    default:
      return null;
  }
}

// Selector to get filtered trades
export function getFilteredTrades(state: ZellaState): Trade[] {
  let list = state.trades;

  // 1. Filter by broker
  if (state.selectedBrokerId !== 'all') {
    list = list.filter(t => t.brokerId === state.selectedBrokerId);
  }

  // 2. Filter by date range
  const range = getDateRangeBounds(state.dateRangeMode, state.customStartDate, state.customEndDate);
  if (range) {
    const start = range.start.getTime();
    const end = range.end.getTime();
    list = list.filter(t => {
      const tTime = new Date(t.date).getTime();
      return tTime >= start && tTime <= end;
    });
  }

  return list;
}

// Selector to get filtered ledger
export function getFilteredLedger(state: ZellaState): CapitalLedgerEntry[] {
  let list = state.ledger;

  // Filter by date range
  const range = getDateRangeBounds(state.dateRangeMode, state.customStartDate, state.customEndDate);
  if (range) {
    const start = range.start.getTime();
    const end = range.end.getTime();
    list = list.filter(l => {
      const lTime = new Date(l.date).getTime();
      return lTime >= start && lTime <= end;
    });
  }

  return list;
}

// Selector to calculate filtered broker metrics
export function getFilteredBrokers(state: ZellaState): Broker[] {
  const range = getDateRangeBounds(state.dateRangeMode, state.customStartDate, state.customEndDate);
  
  return state.brokers.map(broker => {
    // Filter trades for this broker in date range
    let brokerTrades = state.trades.filter(t => t.brokerId === broker.id);
    if (range) {
      const start = range.start.getTime();
      const end = range.end.getTime();
      brokerTrades = brokerTrades.filter(t => {
        const tTime = new Date(t.date).getTime();
        return tTime >= start && tTime <= end;
      });
    }

    const closedTrades = brokerTrades.filter(t => t.status === 'CLOSED');
    const winRate = closedTrades.length > 0 
      ? (closedTrades.filter(t => (t.pnl || 0) > 0).length / closedTrades.length) * 100 
      : 0;
    const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);

    return {
      ...broker,
      currentCapital: broker.initialCapital + totalPnL,
      totalPnL,
      winRate: Math.round(winRate * 10) / 10,
      tradesCount: closedTrades.length
    };
  });
}
