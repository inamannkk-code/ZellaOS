import { create } from 'zustand';
import { Broker, BankAccount, CapitalLedgerEntry, Trade, Playbook, Goal, NetWorthItem, AICoachInsight, FileVaultItem } from './types';
import { mockBrokers, mockBankAccounts, mockLedger, mockTrades, mockPlaybooks, mockGoals, mockNetWorth, mockAIInsights, mockVault } from './mockData';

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
}

export const useStore = create<ZellaState>((set) => ({
  brokers: mockBrokers,
  bankAccounts: mockBankAccounts,
  ledger: mockLedger,
  trades: mockTrades,
  playbooks: mockPlaybooks,
  goals: mockGoals,
  netWorth: mockNetWorth,
  aiInsights: mockAIInsights,
  vault: mockVault,
  
  isLoggedIn: false,
  login: (userId, pass) => {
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
  
  setSelectedBrokerId: (id) => set({ selectedBrokerId: id }),
  setTimeframe: (tf) => set({ timeframe: tf }),
  setCommandCenterOpen: (open) => set({ commandCenterOpen: open }),
  
  addTrade: (tradeData) => {
    const newTrade: Trade = {
      ...tradeData,
      id: `t_${Date.now()}`
    };
    
    set((state) => {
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
  
  updateTrade: (id, updates) => {
    set((state) => {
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
  
  importTrades: (newTradesData) => {
    set((state) => {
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
  
  addBroker: (brokerData) => {
    const newBroker: Broker = {
      ...brokerData,
      id: `b_${Date.now()}`,
      currentCapital: brokerData.initialCapital,
      totalPnL: 0,
      winRate: 0,
      tradesCount: 0,
      drawdown: 0
    };
    
    set((state) => {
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
  
  addBankAccount: (accountData) => {
    const newAccount: BankAccount = {
      id: `ba_${Date.now()}`,
      bankName: accountData.bankName,
      accountNickname: accountData.accountNickname,
      purpose: accountData.purpose,
      currentBalance: accountData.initialBalance
    };
    
    set((state) => {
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
  
  transferCapital: (fromAccountName, toAccountName, amount, date, notes) => {
    let success = false;
    
    set((state) => {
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
  
  addGoal: (goalData) => {
    const newGoal: Goal = {
      ...goalData,
      id: `g_${Date.now()}`,
      currentValue: 0,
      isAchieved: false
    };
    set((state) => ({ goals: [...state.goals, newGoal] }));
  },
  
  addPlaybook: (playbookData) => {
    const newPlaybook: Playbook = {
      ...playbookData,
      id: `p_${Date.now()}`
    };
    set((state) => ({ playbooks: [...state.playbooks, newPlaybook] }));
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
      vault: mockVault
    });
  },
  
  adjustBankAccountBalance: (id, newBalance, notes) => {
    set((state) => {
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
}));
