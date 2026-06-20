import { create } from 'zustand';
import { Broker, BankAccount, CapitalLedgerEntry, Trade, Playbook, Goal, NetWorthItem, AICoachInsight, FileVaultItem, ImportBatch } from './types';
import { mockBrokers, mockBankAccounts, mockLedger, mockTrades, mockPlaybooks, mockGoals, mockNetWorth, mockAIInsights, mockVault } from './mockData';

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
        importBatches: state.importBatches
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
          importBatches: state.importBatches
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
  
  // Filters and active states
  selectedBrokerId: string; // 'all' or specific broker ID
  timeframe: '7d' | '30d' | 'all';
  commandCenterOpen: boolean;
  
  // Actions
  setSelectedBrokerId: (id: string) => void;
  setTimeframe: (tf: '7d' | '30d' | 'all') => void;
  setCommandCenterOpen: (open: boolean) => void;
  
  // Mutators
  addTrade: (trade: Omit<Trade, 'id'>) => void;
  updateTrade: (id: string, updates: Partial<Trade>) => void;
  importTrades: (newTrades: Omit<Trade, 'id'>[]) => void;
  addImportBatch: (batch: ImportBatch, trades: Trade[]) => void;
  deleteImportBatch: (id: string) => void;
  
  addBroker: (broker: Omit<Broker, 'id' | 'currentCapital' | 'totalPnL' | 'winRate' | 'tradesCount' | 'drawdown'>) => void;
  addBankAccount: (account: Omit<BankAccount, 'id' | 'currentBalance'> & { initialBalance: number }) => void;
  
  transferCapital: (fromAccount: string, toAccount: string, amount: number, date: string, notes: string) => boolean;
  addGoal: (goal: Omit<Goal, 'id' | 'currentValue' | 'isAchieved'>) => void;
  addPlaybook: (playbook: Omit<Playbook, 'id'>) => void;
  
  isLoggedIn: boolean;
  login: (userId: string, pass: string) => boolean;
  logout: () => void;
  resetAllData: () => void;
  adjustBankAccountBalance: (id: string, newBalance: number, notes?: string) => void;
  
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
        const res = await fetch('/api/db/sync');
        const json = await res.json();
        if (json.success && json.data) {
          const currentData = {
            brokers: json.data.brokers || mockBrokers,
            bankAccounts: json.data.bankAccounts || mockBankAccounts,
            ledger: json.data.ledger || mockLedger,
            trades: json.data.trades || mockTrades,
            playbooks: json.data.playbooks || mockPlaybooks,
            goals: json.data.goals || mockGoals,
            netWorth: json.data.netWorth || mockNetWorth,
            aiInsights: json.data.aiInsights || mockAIInsights,
            vault: json.data.vault || mockVault,
            importBatches: json.data.importBatches || []
          };
          lastSyncedDataStr = JSON.stringify(currentData);
          set({
            ...currentData,
            isHydrated: true
          });
        } else {
          set({ isHydrated: true });
          const state = get();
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
            importBatches: state.importBatches
          };
          lastSyncedDataStr = JSON.stringify(currentData);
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
  
  isLoggedIn: false,
  login: (userId: string, pass: string) => {
    const isCorrect = (userId === 'inamul' || userId === 'inamannkk@gmail.com') && pass === 'zella2026';
    if (isCorrect) {
      set({ isLoggedIn: true });
    }
    return isCorrect;
  },
  logout: () => set({ isLoggedIn: false }),
  
  selectedBrokerId: 'all',
  timeframe: 'all',
  commandCenterOpen: false,
  
  setSelectedBrokerId: (id: string) => set({ selectedBrokerId: id }),
  setTimeframe: (tf: '7d' | '30d' | 'all') => set({ timeframe: tf }),
  setCommandCenterOpen: (open: boolean) => set({ commandCenterOpen: open }),
  
  addTrade: (tradeData: Omit<Trade, 'id'>) => {
    const newTrade: Trade = {
      ...tradeData,
      id: `t_${Date.now()}`
    };
    
    set((state: ZellaState) => {
      const updatedTrades = [newTrade, ...state.trades];
      
      // Re-calculate broker metrics for the affected broker
      const updatedBrokers = state.brokers.map((broker) => {
        if (broker.id === tradeData.brokerId) {
          const brokerTrades = updatedTrades.filter(t => t.brokerId === broker.id && t.status === 'CLOSED');
          const winRate = brokerTrades.length > 0 
            ? (brokerTrades.filter(t => t.pnl > 0).length / brokerTrades.length) * 100 
            : 0;
          const totalPnL = brokerTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            ...broker,
            currentCapital: broker.initialCapital + totalPnL,
            totalPnL,
            winRate: Math.round(winRate * 10) / 10,
            tradesCount: brokerTrades.length,
          };
        }
        return broker;
      });
      
      // Update Net Worth item matching the broker
      const targetBroker = updatedBrokers.find(b => b.id === tradeData.brokerId);
      const updatedNetWorth = state.netWorth.map((nw) => {
        if (targetBroker && nw.category === 'Trading Accounts' && nw.name.toLowerCase().includes(targetBroker.name.toLowerCase())) {
          return {
            ...nw,
            value: targetBroker.currentCapital,
            updatedAt: new Date().toISOString().split('T')[0]
          };
        }
        return nw;
      });
      
      // Recalculate goal progress if relevant to PROFIT
      const updatedGoals = state.goals.map((g) => {
        if (g.type === 'PROFIT') {
          // calculate sum of profit in June
          const profit = updatedTrades
            .filter(t => new Date(t.date) >= new Date(g.startDate) && new Date(t.date) <= new Date(g.endDate))
            .reduce((sum, t) => sum + (t.pnl || 0), 0);
          return {
            ...g,
            currentValue: profit,
            isAchieved: profit >= g.targetValue
          };
        }
        return g;
      });

      return {
        trades: updatedTrades,
        brokers: updatedBrokers,
        netWorth: updatedNetWorth,
        goals: updatedGoals
      };
    });
  },
  
  updateTrade: (id: string, updates: Partial<Trade>) => {
    set((state: ZellaState) => {
      const updatedTrades = state.trades.map((t) => (t.id === id ? { ...t, ...updates } : t));
      
      // Find the broker of the trade
      const trade = state.trades.find(t => t.id === id);
      if (!trade) return {};
      
      const brokerId = trade.brokerId;
      
      // Recalculate broker metrics
      const updatedBrokers = state.brokers.map((broker) => {
        if (broker.id === brokerId) {
          const brokerTrades = updatedTrades.filter(t => t.brokerId === broker.id && t.status === 'CLOSED');
          const winRate = brokerTrades.length > 0 
            ? (brokerTrades.filter(t => t.pnl > 0).length / brokerTrades.length) * 100 
            : 0;
          const totalPnL = brokerTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            ...broker,
            currentCapital: broker.initialCapital + totalPnL,
            totalPnL,
            winRate: Math.round(winRate * 10) / 10,
            tradesCount: brokerTrades.length,
          };
        }
        return broker;
      });
      
      return {
        trades: updatedTrades,
        brokers: updatedBrokers
      };
    });
  },
  
  importTrades: (newTradesData: Omit<Trade, 'id'>[]) => {
    set((state: ZellaState) => {
      const formatted = newTradesData.map((t, index) => ({
        ...t,
        id: `imported_${Date.now()}_${index}`
      }));
      
      const updatedTrades = [...formatted, ...state.trades];
      
      // Recalculate all brokers affected
      const updatedBrokers = state.brokers.map((broker) => {
        const brokerTrades = updatedTrades.filter(t => t.brokerId === broker.id && t.status === 'CLOSED');
        const winRate = brokerTrades.length > 0 
          ? (brokerTrades.filter(t => t.pnl > 0).length / brokerTrades.length) * 100 
          : 0;
        const totalPnL = brokerTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
        
        return {
          ...broker,
          currentCapital: broker.initialCapital + totalPnL,
          totalPnL,
          winRate: Math.round(winRate * 10) / 10,
          tradesCount: brokerTrades.length,
        };
      });

      // Update Net Worth items matching the updated brokers
      const updatedNetWorth = state.netWorth.map((nw) => {
        if (nw.category === 'Trading Accounts') {
          const matchingBroker = updatedBrokers.find(b => nw.name.toLowerCase().includes(b.name.toLowerCase()));
          if (matchingBroker) {
            return {
              ...nw,
              value: matchingBroker.currentCapital,
              updatedAt: new Date().toISOString().split('T')[0]
            };
          }
        }
        return nw;
      });

      // Recalculate goal progress if relevant to PROFIT
      const updatedGoals = state.goals.map((g) => {
        if (g.type === 'PROFIT') {
          const profit = updatedTrades
            .filter(t => new Date(t.date) >= new Date(g.startDate) && new Date(t.date) <= new Date(g.endDate))
            .reduce((sum, t) => sum + (t.pnl || 0), 0);
          return {
            ...g,
            currentValue: profit,
            isAchieved: profit >= g.targetValue
          };
        }
        return g;
      });
      
      return {
        trades: updatedTrades,
        brokers: updatedBrokers,
        netWorth: updatedNetWorth,
        goals: updatedGoals
      };
    });
  },
  
  addImportBatch: (batch: ImportBatch, newTrades: Trade[]) => {
    set((state: ZellaState) => {
      const updatedTrades = [...newTrades, ...state.trades];
      const updatedBatches = [batch, ...state.importBatches];
      
      const updatedBrokers = state.brokers.map((broker) => {
        const brokerTrades = updatedTrades.filter(t => t.brokerId === broker.id && t.status === 'CLOSED');
        const winRate = brokerTrades.length > 0 
          ? (brokerTrades.filter(t => t.pnl > 0).length / brokerTrades.length) * 100 
          : 0;
        const totalPnL = brokerTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
        
        return {
          ...broker,
          currentCapital: broker.initialCapital + totalPnL,
          totalPnL,
          winRate: Math.round(winRate * 10) / 10,
          tradesCount: brokerTrades.length,
        };
      });

      const updatedNetWorth = state.netWorth.map((nw) => {
        if (nw.category === 'Trading Accounts') {
          const matchingBroker = updatedBrokers.find(b => nw.name.toLowerCase().includes(b.name.toLowerCase()));
          if (matchingBroker) {
            return {
              ...nw,
              value: matchingBroker.currentCapital,
              updatedAt: new Date().toISOString().split('T')[0]
            };
          }
        }
        return nw;
      });

      const updatedGoals = state.goals.map((g) => {
        if (g.type === 'PROFIT') {
          const profit = updatedTrades
            .filter(t => new Date(t.date) >= new Date(g.startDate) && new Date(t.date) <= new Date(g.endDate))
            .reduce((sum, t) => sum + (t.pnl || 0), 0);
          return {
            ...g,
            currentValue: profit,
            isAchieved: profit >= g.targetValue
          };
        }
        return g;
      });
      
      return {
        trades: updatedTrades,
        importBatches: updatedBatches,
        brokers: updatedBrokers,
        netWorth: updatedNetWorth,
        goals: updatedGoals
      };
    });
  },

  deleteImportBatch: (id: string) => {
    set((state: ZellaState) => {
      const updatedTrades = state.trades.filter(t => t.importBatchId !== id);
      const updatedBatches = state.importBatches.filter(b => b.id !== id);
      
      const updatedBrokers = state.brokers.map((broker) => {
        const brokerTrades = updatedTrades.filter(t => t.brokerId === broker.id && t.status === 'CLOSED');
        const winRate = brokerTrades.length > 0 
          ? (brokerTrades.filter(t => t.pnl > 0).length / brokerTrades.length) * 100 
          : 0;
        const totalPnL = brokerTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
        
        return {
          ...broker,
          currentCapital: broker.initialCapital + totalPnL,
          totalPnL,
          winRate: Math.round(winRate * 10) / 10,
          tradesCount: brokerTrades.length,
        };
      });

      const updatedNetWorth = state.netWorth.map((nw) => {
        if (nw.category === 'Trading Accounts') {
          const matchingBroker = updatedBrokers.find(b => nw.name.toLowerCase().includes(b.name.toLowerCase()));
          if (matchingBroker) {
            return {
              ...nw,
              value: matchingBroker.currentCapital,
              updatedAt: new Date().toISOString().split('T')[0]
            };
          }
        }
        return nw;
      });

      const updatedGoals = state.goals.map((g) => {
        if (g.type === 'PROFIT') {
          const profit = updatedTrades
            .filter(t => new Date(t.date) >= new Date(g.startDate) && new Date(t.date) <= new Date(g.endDate))
            .reduce((sum, t) => sum + (t.pnl || 0), 0);
          return {
            ...g,
            currentValue: profit,
            isAchieved: profit >= g.targetValue
          };
        }
        return g;
      });
      
      return {
        trades: updatedTrades,
        importBatches: updatedBatches,
        brokers: updatedBrokers,
        netWorth: updatedNetWorth,
        goals: updatedGoals
      };
    });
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
      
      return {
        brokers: updatedBrokers,
        netWorth: [...state.netWorth, newNetWorthItem]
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
      
      return {
        bankAccounts: updatedBanks,
        brokers: updatedBrokers,
        ledger: [newLedgerEntry, ...state.ledger],
        netWorth: updatedNetWorth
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
      importBatches: []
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

      return {
        bankAccounts: updatedAccounts,
        ledger: [ledgerEntry, ...state.ledger],
        netWorth: updatedNetWorth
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
