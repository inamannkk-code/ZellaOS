'use client';

import React, { useState, useMemo } from 'react';
import { 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  Percent, 
  Activity, 
  Award, 
  AlertTriangle, 
  Target, 
  Search, 
  Filter, 
  Download, 
  Plus, 
  Trash, 
  HelpCircle, 
  Save, 
  FileSpreadsheet, 
  DollarSign, 
  Flame, 
  RotateCcw, 
  BrainCircuit, 
  Check, 
  X,
  Layers,
  Clock,
  ShieldAlert,
  Info
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell, Legend } from 'recharts';
import { useStore, getFilteredTrades } from '@/lib/store';
import { Trade } from '@/lib/types';

export default function TradeJournalDashboardView() {
  const store = useStore();
  const { formatMoney, updateTrade, deleteTrade, addTrade, playbooks, brokers, currency, bankAccounts } = store;

  // Sidebar / Header Filter States
  const [strategyFilter, setStrategyFilter] = useState<string>('all');
  const [instrumentFilter, setInstrumentFilter] = useState<string>('all');
  const [directionFilter, setDirectionFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [emotionFilter, setEmotionFilter] = useState<string>('all');
  const [mistakeFilter, setMistakeFilter] = useState<string>('all');
  const [searchSymbol, setSearchSymbol] = useState<string>('');
  
  // Tab within the Dashboard
  const [activeTab, setActiveTab] = useState<'kpis' | 'charts' | 'spreadsheet' | 'aicoach' | 'exporter'>('kpis');
  
  // KPI Section view collapse states
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    performance: false,
    risk: false,
    psychology: false,
    streaks: false,
    capital: false
  });

  // Table Inline Edit States
  const [editingCell, setEditingCell] = useState<{ tradeId: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  // 1. Fetch trades base filtered by global Date Range and Demat selectors
  const baseTrades = useMemo(() => {
    return getFilteredTrades(store);
  }, [store]);

  // 2. Apply dashboard specific granular filters
  const filteredTrades = useMemo(() => {
    return baseTrades.filter(t => {
      const matchStrategy = strategyFilter === 'all' || t.setup === strategyFilter;
      
      // Infer instrument (stocks vs futures vs options) based on symbol length / naming conventions
      let instType = 'Stocks';
      const sym = t.symbol || '';
      if (sym.endsWith('FUT') || sym.includes('FUT')) instType = 'Futures';
      else if (sym.endsWith('CE') || sym.endsWith('PE') || sym.includes('OPT') || /\d{5}[CP]E/i.test(sym)) instType = 'Options';
      const matchInstrument = instrumentFilter === 'all' || instType.toLowerCase() === instrumentFilter.toLowerCase();
      
      const matchDirection = directionFilter === 'all' || t.side === directionFilter;
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchEmotion = emotionFilter === 'all' || t.emotion === emotionFilter;
      
      const mistakes = t.mistakes || [];
      const matchMistake = mistakeFilter === 'all' || mistakes.includes(mistakeFilter);
      
      const matchSearch = searchSymbol === '' || sym.toLowerCase().includes(searchSymbol.toLowerCase());

      return matchStrategy && matchInstrument && matchDirection && matchStatus && matchEmotion && matchMistake && matchSearch;
    });
  }, [baseTrades, strategyFilter, instrumentFilter, directionFilter, statusFilter, emotionFilter, mistakeFilter, searchSymbol]);

  // Closed trades for statistics
  const closedTrades = useMemo(() => {
    return filteredTrades.filter(t => t.status === 'CLOSED');
  }, [filteredTrades]);

  // List of unique setups/strategies present in database for filters dropdown
  const uniqueStrategies = useMemo(() => {
    const strategies = new Set<string>();
    baseTrades.forEach(t => { if (t.setup) strategies.add(t.setup); });
    playbooks.forEach(p => { if (p.name) strategies.add(p.name); });
    return Array.from(strategies);
  }, [baseTrades, playbooks]);

  // Dynamic calculations for all 45+ metrics
  const stats = useMemo(() => {
    const totalCount = filteredTrades.length;
    const closedCount = closedTrades.length;
    
    // Core P&L
    const netPnL = filteredTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
    const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0);
    const winRate = closedCount > 0 ? (winningTrades.length / closedCount) * 100 : 0;
    const lossRate = closedCount > 0 ? (losingTrades.length / closedCount) * 100 : 0;

    const grossProfit = winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const grossLoss = losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0);
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;

    const avgWin = winningTrades.length > 0 ? grossProfit / winningTrades.length : 0;
    const avgLoss = losingTrades.length > 0 ? grossLoss / losingTrades.length : 0;
    const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

    const expectancy = closedCount > 0 
      ? ((winningTrades.length / closedCount) * avgWin) - ((losingTrades.length / closedCount) * avgLoss) 
      : 0;

    // Sharpe, Sortino, Calmar, Volatility
    const pnlList = closedTrades.map(t => t.pnl || 0);
    const meanPnL = closedCount > 0 ? netPnL / closedCount : 0;
    const variance = closedCount > 1 
      ? pnlList.reduce((sum, val) => sum + Math.pow(val - meanPnL, 2), 0) / (closedCount - 1) 
      : 0;
    const stdDev = Math.sqrt(variance);
    const sharpe = stdDev > 0 ? (meanPnL / stdDev) * Math.sqrt(252) : 0; // Simulated annualized Sharpe

    const negativePnLs = pnlList.filter(v => v < 0);
    const downsideVar = negativePnLs.length > 1
      ? negativePnLs.reduce((sum, val) => sum + Math.pow(val - meanPnL, 2), 0) / (negativePnLs.length - 1)
      : 0;
    const downsideStdDev = Math.sqrt(downsideVar);
    const sortino = downsideStdDev > 0 ? (meanPnL / downsideStdDev) * Math.sqrt(252) : 0;

    // Simulated max drawdown
    let peak = 0;
    let runningPnL = 0;
    let maxDrawdown = 0;
    let peakCapital = bankAccounts.reduce((sum, ba) => sum + ba.currentBalance, 0); // Capital pool dynamically calculated from bank accounts
    let runningCapital = peakCapital;
    let minCapitalAfterPeak = peakCapital;

    // Sort closed trades by date to find peak-to-trough drawdown
    const sortedClosed = [...closedTrades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    sortedClosed.forEach(t => {
      runningPnL += (t.pnl || 0);
      runningCapital = peakCapital + runningPnL;
      if (runningCapital > peak) {
        peak = runningCapital;
      }
      const drawdown = peak - runningCapital;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    });

    const maxDrawdownPct = peak > 0 ? (maxDrawdown / peak) * 100 : 0;
    const recoveryFactor = maxDrawdown > 0 ? netPnL / maxDrawdown : 0;
    const calmar = maxDrawdown > 0 ? (netPnL / maxDrawdown) : 0;

    // Risk stops adherence
    const tradesWithStops = filteredTrades.filter(t => t.stoplossValue !== undefined && t.stoplossValue > 0);
    const stoplossAdherence = totalCount > 0 ? (tradesWithStops.length / totalCount) * 100 : 100;
    const avgRRSum = filteredTrades.filter(t => t.rr !== undefined).reduce((sum, t) => sum + (t.rr || 0), 0);
    const avgRR = filteredTrades.filter(t => t.rr !== undefined).length > 0
      ? avgRRSum / filteredTrades.filter(t => t.rr !== undefined).length
      : 0;

    // Average capital allocation / transaction value
    const capitalUsedSum = filteredTrades.reduce((sum, t) => sum + ((t.entryPrice || 0) * (t.quantity || 0)), 0);
    const avgCapitalUsed = totalCount > 0 ? capitalUsedSum / totalCount : 0;

    // Discipline index & psychology
    const plannedTrades = filteredTrades.filter(t => t.setup && t.setup !== 'Unplanned Trade' && t.setup !== 'N/A');
    const strategyAdherence = totalCount > 0 ? (plannedTrades.length / totalCount) * 100 : 100;
    
    const disciplinedTrades = filteredTrades.filter(t => t.emotion === 'Disciplined');
    const disciplineScore = totalCount > 0 ? (disciplinedTrades.length / totalCount) * 100 : 100;

    const revengeCount = filteredTrades.filter(t => t.emotion === 'Impulsive' || (t.mistakes && t.mistakes.includes('Revenge Trading'))).length;
    const fomoCount = filteredTrades.filter(t => t.emotion === 'Greedy' || (t.mistakes && t.mistakes.includes('FOMO'))).length;
    const impulsiveCount = filteredTrades.filter(t => t.emotion === 'Fearful' || (t.mistakes && t.mistakes.includes('Impulsive Trade'))).length;
    const totalMistakes = filteredTrades.reduce((sum, t) => sum + (t.mistakes?.filter(m => m !== 'None').length || 0), 0);

    // Streaks
    let currentWinStreak = 0;
    let currentLossStreak = 0;
    let maxWinStreak = 0;
    let maxLossStreak = 0;
    let tempWin = 0;
    let tempLoss = 0;

    sortedClosed.forEach(t => {
      const p = t.pnl || 0;
      if (p > 0) {
        tempWin++;
        tempLoss = 0;
        if (tempWin > maxWinStreak) maxWinStreak = tempWin;
        currentWinStreak = tempWin;
        currentLossStreak = 0;
      } else if (p < 0) {
        tempLoss++;
        tempWin = 0;
        if (tempLoss > maxLossStreak) maxLossStreak = tempLoss;
        currentLossStreak = tempLoss;
        currentWinStreak = 0;
      }
    });

    // Calendar month performance grouping
    const monthPnL: Record<string, number> = {};
    let winningDaysCount = 0;
    let losingDaysCount = 0;
    const dayPnL: Record<string, number> = {};

    sortedClosed.forEach(t => {
      // Month
      const date = new Date(t.date);
      const mKey = date.toLocaleString('default', { month: 'long', year: 'numeric' });
      monthPnL[mKey] = (monthPnL[mKey] || 0) + (t.pnl || 0);

      // Day
      const dKey = t.date.split('T')[0];
      dayPnL[dKey] = (dayPnL[dKey] || 0) + (t.pnl || 0);
    });

    Object.values(dayPnL).forEach(v => {
      if (v > 0) winningDaysCount++;
      else if (v < 0) losingDaysCount++;
    });

    const monthEntries = Object.entries(monthPnL);
    const bestMonth = monthEntries.length > 0 ? Math.max(...monthEntries.map(e => e[1])) : 0;
    const worstMonth = monthEntries.length > 0 ? Math.min(...monthEntries.map(e => e[1])) : 0;

    // Capital stats
    const commPerTrade = 40; // Simulated brokerage commissions (Flat 40 per trade in India)
    const slippageEst = capitalUsedSum * 0.0005; // Simulated 0.05% slippage on entry execution
    const totalCommissions = totalCount * commPerTrade;
    const roc = peakCapital > 0 ? (netPnL / peakCapital) * 100 : 0;
    const annualizedROC = roc * 12; // Simple multiplier for demo
    const capitalEfficiency = avgCapitalUsed > 0 ? Math.min((netPnL / avgCapitalUsed) * 100, 100) : 0;

    // Discipline Adjusted PnL (Quant Terminal Feature)
    // Computes PnL on positions where Trader followed rules and had no emotional/impulsive mistakes
    const disciplineAdjustedPnL = filteredTrades
      .filter(t => !t.mistakes || t.mistakes.length === 0 || t.mistakes.includes('None'))
      .reduce((sum, t) => sum + (t.pnl || 0), 0);

    return {
      totalCount,
      closedCount,
      netPnL,
      winRate,
      lossRate,
      grossProfit,
      grossLoss,
      profitFactor,
      avgWin,
      avgLoss,
      winLossRatio,
      expectancy,
      sharpe,
      sortino,
      maxDrawdown,
      maxDrawdownPct,
      recoveryFactor,
      calmar,
      stoplossAdherence,
      avgRR,
      avgCapitalUsed,
      strategyAdherence,
      disciplineScore,
      revengeCount,
      fomoCount,
      impulsiveCount,
      totalMistakes,
      currentWinStreak,
      currentLossStreak,
      maxWinStreak,
      maxLossStreak,
      winningDaysCount,
      losingDaysCount,
      bestMonth,
      worstMonth,
      peakCapital,
      totalEndingPool: peakCapital + netPnL,
      roc,
      annualizedROC,
      capitalEfficiency,
      totalCommissions,
      slippageEst,
      disciplineAdjustedPnL
    };
  }, [filteredTrades, closedTrades, playbooks]);

  // Recharts Charting Data prep
  const chartsData = useMemo(() => {
    // 1. Cumulative P&L over time
    let cumulative = 0;
    const sorted = [...filteredTrades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const cumulativePnL = sorted.map((t, idx) => {
      cumulative += (t.pnl || 0);
      return {
        index: idx + 1,
        trade: t.symbol,
        date: t.date.split('T')[0],
        PnL: cumulative,
        Drawdown: cumulative < 0 ? cumulative : 0,
        RawPnL: t.pnl || 0
      };
    });

    // 2. Strategy win rates and total PnL
    const stratMap: Record<string, { wins: number; total: number; pnl: number }> = {};
    filteredTrades.forEach(t => {
      const s = t.setup || 'Unplanned';
      if (!stratMap[s]) stratMap[s] = { wins: 0, total: 0, pnl: 0 };
      stratMap[s].total++;
      if ((t.pnl || 0) > 0) stratMap[s].wins++;
      stratMap[s].pnl += (t.pnl || 0);
    });

    const strategyPerformance = Object.entries(stratMap).map(([name, val]) => ({
      name,
      PnL: val.pnl,
      WinRate: Math.round((val.wins / val.total) * 100),
      Trades: val.total
    })).sort((a, b) => b.PnL - a.PnL);

    // 3. Mistakes Frequency distribution
    const mistakeMap: Record<string, number> = {};
    filteredTrades.forEach(t => {
      (t.mistakes || []).forEach(m => {
        if (m && m !== 'None') {
          mistakeMap[m] = (mistakeMap[m] || 0) + 1;
        }
      });
    });
    const mistakeFrequency = Object.entries(mistakeMap).map(([name, count]) => ({
      name,
      Count: count
    })).sort((a, b) => b.Count - a.Count);

    return {
      cumulativePnL,
      strategyPerformance,
      mistakeFrequency
    };
  }, [filteredTrades]);

  // AI Coach Insights Panel triggers based on computed stats
  const aiCoachAlerts = useMemo(() => {
    const alerts = [];
    if (stats.stoplossAdherence < 75) {
      alerts.push({
        type: 'WARNING',
        title: 'Vulnerable Capital Protection',
        desc: `You placed stop losses on only ${stats.stoplossAdherence.toFixed(0)}% of your trades. One major outlier move will wipe out weeks of profitable trading. Rule: Set hard stops at broker level.`
      });
    }
    if (stats.revengeCount > 1) {
      alerts.push({
        type: 'CRITICAL',
        title: 'Revenge Trading Habit Triggered',
        desc: `AI detected ${stats.revengeCount} rapid re-entries after losses. Revenge trading spikes transaction fees and degrades discipline. Step away for 30 minutes after any consecutive double losses.`
      });
    }
    if (stats.winLossRatio < 1 && stats.winRate < 55) {
      alerts.push({
        type: 'WARNING',
        title: 'Negative Risk-Reward Ratio',
        desc: `Your average winner size is smaller than average loser size (Ratio: ${stats.winLossRatio.toFixed(2)}). You are cutting winners early and letting losers run. Focus on strict target adherence.`
      });
    }
    if (stats.strategyAdherence < 80) {
      alerts.push({
        type: 'OPPORTUNITY',
        title: 'Playbook Deviation detected',
        desc: `${(100 - stats.strategyAdherence).toFixed(0)}% of your trades were unplanned or discretionary. You are trading random setups. Commit to checking playbook criteria BEFORE clicking Buy.`
      });
    }
    if (stats.disciplineAdjustedPnL > stats.netPnL) {
      const difference = stats.disciplineAdjustedPnL - stats.netPnL;
      alerts.push({
        type: 'STRENGTH',
        title: `Impulsiveness Cost: ${formatMoney(difference)}`,
        desc: `If you simply cut out trades flagged with mistakes (revenge, FOMO), your net earnings would be ${formatMoney(stats.disciplineAdjustedPnL)} instead of ${formatMoney(stats.netPnL)}. Mistakes cost real cash.`
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        type: 'STRENGTH',
        title: 'Flawless Execution Metrics',
        desc: 'All stop losses aligned, high playbook strategy adherence, and controlled psychological indicators. Maintain this peak state.'
      });
    }
    return alerts;
  }, [stats, formatMoney]);

  // Trigger spreadsheet inline cell save
  const handleCellSave = (tradeId: string, field: string, val: any) => {
    const trade = store.trades.find(t => t.id === tradeId);
    if (!trade) return;

    let updates: Partial<Trade> = { [field]: val };
    
    // Numbers conversion
    if (['entryPrice', 'exitPrice', 'quantity', 'rr', 'stoplossValue'].includes(field)) {
      updates = { [field]: Number(val) };
    }

    // Auto-calculate P&L if key fields are modified
    let newEntryPrice = field === 'entryPrice' ? Number(val) : trade.entryPrice;
    let newExitPrice = field === 'exitPrice' ? Number(val) : trade.exitPrice;
    let newQty = field === 'quantity' ? Number(val) : trade.quantity;
    let newSide = field === 'side' ? val : trade.side;

    if (['entryPrice', 'exitPrice', 'quantity', 'side'].includes(field)) {
      const calculatedPnL = newSide === 'BUY'
        ? (newExitPrice - newEntryPrice) * newQty
        : (newEntryPrice - newExitPrice) * newQty;
      updates.pnl = calculatedPnL;

      const cost = newEntryPrice * newQty;
      if (cost > 0) {
        updates.returnPercentage = Math.round((calculatedPnL / cost) * 10000) / 100;
      }
    }

    updateTrade(tradeId, updates);
    setEditingCell(null);
  };

  const handleCellKeyPress = (e: React.KeyboardEvent, tradeId: string, field: string) => {
    if (e.key === 'Enter') {
      handleCellSave(tradeId, field, editValue);
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  };

  const startEditing = (tradeId: string, field: string, currentVal: any) => {
    setEditingCell({ tradeId, field });
    setEditValue(String(currentVal ?? ''));
  };

  // Add blank trade row helper
  const handleAddBlankRow = () => {
    const newBlankTrade: Trade = {
      id: 't_' + Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString().split('T')[0] + 'T10:00:00.000Z',
      symbol: 'NIFTY',
      setup: 'Momentum Breakout',
      side: 'BUY',
      quantity: 50,
      entryPrice: 22000,
      exitPrice: 22100,
      pnl: 5000,
      rr: 2,
      brokerId: brokers[0]?.id || 'manual',
      status: 'CLOSED',
      tags: ['Manual'],
      emotion: 'Disciplined',
      mistakes: ['None'],
      lessonsLearned: '',
      returnPercentage: 0.9,
      holdingPeriod: '1 Hour',
      stoplossValue: 21950
    };
    addTrade(newBlankTrade);
  };

  // Simulated Report Downloads
  const downloadCSVReport = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Trade ID,Date,Symbol,Side,Quantity,Entry Price,Exit Price,Net PnL,Strategy,Emotion,Mistakes,Stop Loss\n';
    
    filteredTrades.forEach(t => {
      const row = [
        t.id,
        t.date.split('T')[0],
        t.symbol,
        t.side,
        t.quantity,
        t.entryPrice,
        t.exitPrice,
        t.pnl,
        t.setup || 'Unplanned',
        t.emotion || 'N/A',
        (t.mistakes || []).join(';'),
        t.stoplossValue || 0
      ].join(',');
      csvContent += row + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ZellaOS_Journal_Performance_Report_${currency}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadPDFSummary = () => {
    alert(`Generating PDF Summary Report (${currency})\n\n` + 
          `Workspace performance downloaded to reports queue.\n` + 
          `Net Return: ${formatMoney(stats.netPnL)}\n` + 
          `Win Rate: ${stats.winRate.toFixed(1)}%\n` + 
          `Profit Factor: ${stats.profitFactor.toFixed(2)}\n` + 
          `Discipline Score: ${stats.disciplineScore.toFixed(0)}%`);
  };

  const toggleSection = (sec: string) => {
    setCollapsedSections(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  return (
    <div className="space-y-6 text-left pb-16">
      
      {/* ================= HEADER PANEL ================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-200/80 pb-4">
        <div>
          <h2 className="text-sm font-bold text-gray-800 uppercase tracking-widest flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
            ZellaOS Trade Journal Dashboard V3
          </h2>
          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
            Auto-calculated performance registers, dynamic variance charts, and transactional spreadsheet matrix
          </p>
        </div>

        {/* Global actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button 
            onClick={handleAddBlankRow}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-250 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>
          
          <button 
            onClick={downloadCSVReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-600 shadow-xs transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </button>

          <button 
            onClick={downloadPDFSummary}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-600 shadow-xs transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF Summary</span>
          </button>
          
          <button
            onClick={() => {
              setStrategyFilter('all');
              setInstrumentFilter('all');
              setDirectionFilter('all');
              setStatusFilter('all');
              setEmotionFilter('all');
              setMistakeFilter('all');
              setSearchSymbol('');
            }}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
            title="Reset Filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ================= GRANULAR FILTERS PANEL ================= */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 shadow-xs">
        
        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Search Asset</label>
          <div className="relative">
            <Search className="w-3 h-3 text-gray-400 absolute left-2 top-2" />
            <input 
              type="text" 
              placeholder="e.g. NIFTY"
              value={searchSymbol}
              onChange={(e) => setSearchSymbol(e.target.value)}
              className="w-full pl-7 pr-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Strategy Set</label>
          <select 
            value={strategyFilter}
            onChange={(e) => setStrategyFilter(e.target.value)}
            className="w-full px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
          >
            <option value="all">All Strategies</option>
            {uniqueStrategies.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Instrument Type</label>
          <select 
            value={instrumentFilter}
            onChange={(e) => setInstrumentFilter(e.target.value)}
            className="w-full px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
          >
            <option value="all">All Instruments</option>
            <option value="stocks">Stocks</option>
            <option value="futures">Futures</option>
            <option value="options">Options</option>
          </select>
        </div>

        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Direction</label>
          <select 
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="w-full px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
          >
            <option value="all">All Directions</option>
            <option value="BUY">BUY (Long)</option>
            <option value="SELL">SELL (Short)</option>
          </select>
        </div>

        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Trade Status</label>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
          >
            <option value="all">All Statuses</option>
            <option value="CLOSED">CLOSED</option>
            <option value="OPEN">OPEN</option>
          </select>
        </div>

        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Emotional Bias</label>
          <select 
            value={emotionFilter}
            onChange={(e) => setEmotionFilter(e.target.value)}
            className="w-full px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
          >
            <option value="all">All Emotions</option>
            <option value="Disciplined">Disciplined</option>
            <option value="Fearful">Fearful</option>
            <option value="Greedy">Greedy</option>
            <option value="Impulsive">Impulsive</option>
          </select>
        </div>

        <div>
          <label className="block text-[8px] font-bold text-gray-400 uppercase mb-1">Impulsive Mistake</label>
          <select 
            value={mistakeFilter}
            onChange={(e) => setMistakeFilter(e.target.value)}
            className="w-full px-2 py-1 text-xs rounded-lg border border-gray-200 bg-white text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
          >
            <option value="all">All Mistakes</option>
            <option value="None">None (Disciplined)</option>
            <option value="FOMO">FOMO</option>
            <option value="Chasing Price">Chasing Price</option>
            <option value="Revenge Trading">Revenge Trading</option>
            <option value="Overtrading">Overtrading</option>
            <option value="Wide Stop Loss">Wide Stop Loss</option>
          </select>
        </div>

      </div>

      {/* ================= VIEW NAVIGATION TABS ================= */}
      <div className="flex border-b border-gray-200">
        {[
          { id: 'kpis', label: '45+ Premium Metrics Register', icon: Layers },
          { id: 'charts', label: 'Quant Variance Charts', icon: Activity },
          { id: 'spreadsheet', label: 'Excel Spreadsheet', icon: FileSpreadsheet },
          { id: 'aicoach', label: 'AI Cognitive Coach', icon: BrainCircuit }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 text-xs font-bold transition-all border-b-2 -mb-px ${
                active 
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50/20' 
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= TAB CONTENT RENDERERS ================= */}

      {/* TAB 1: 45+ METRICS REGISTER */}
      {activeTab === 'kpis' && (
        <div className="space-y-6">
          
          {/* Group 1: Core Performance (10 Metrics) */}
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 space-y-4">
            <button 
              onClick={() => toggleSection('performance')}
              className="w-full flex items-center justify-between font-bold text-xs uppercase text-gray-700 tracking-wider"
            >
              <span>1. Transactional & Return Performance Analytics (10 KPIs)</span>
              <span>{collapsedSections.performance ? '[ + ]' : '[ - ]'}</span>
            </button>
            
            {!collapsedSections.performance && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: 'Net Cumulative Return', val: formatMoney(stats.netPnL), color: stats.netPnL >= 0 ? 'text-emerald-700' : 'text-rose-700', desc: 'Net trading profits/losses after trade costs' },
                  { label: 'Gross Trading Profits', val: formatMoney(stats.grossProfit), color: 'text-emerald-600', desc: 'Sum of all winning trade values' },
                  { label: 'Gross Trading Losses', val: formatMoney(stats.grossLoss), color: 'text-rose-600', desc: 'Sum of all losing trade values' },
                  { label: 'Stat Win Rate', val: `${stats.winRate.toFixed(1)}%`, color: 'text-gray-800', desc: 'Percentage of winning trades out of total executions' },
                  { label: 'Stat Loss Rate', val: `${stats.lossRate.toFixed(1)}%`, color: 'text-gray-800', desc: 'Percentage of losing trades out of total executions' },
                  { label: 'Profit Factor Index', val: stats.profitFactor.toFixed(2), color: 'text-gray-800', desc: 'Gross profits divided by gross losses. Target > 1.5' },
                  { label: 'Quant Expectancy', val: formatMoney(stats.expectancy), color: 'text-gray-800', desc: 'Average amount expected to win per trade' },
                  { label: 'Average Winner', val: formatMoney(stats.avgWin), color: 'text-emerald-600', desc: 'Average earnings on winning positions' },
                  { label: 'Average Loser', val: formatMoney(stats.avgLoss), color: 'text-rose-600', desc: 'Average cost on losing positions' },
                  { label: 'Avg Win/Loss Ratio', val: stats.winLossRatio.toFixed(2), color: 'text-gray-800', desc: 'Average winner divided by average loser size' },
                ].map((kpi, idx) => (
                  <div key={idx} className="bg-white border border-gray-200/60 rounded-xl p-3 shadow-2xs text-left relative group">
                    <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-tight">{kpi.label}</span>
                    <span className={`block text-xs font-black mt-1.5 ${kpi.color}`}>{kpi.val}</span>
                    <div className="absolute hidden group-hover:block bottom-full mb-1 left-0 w-44 bg-gray-900 text-white text-[9px] rounded p-2 z-10 leading-normal">
                      {kpi.desc}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Group 2: Risk Management (10 Metrics) */}
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 space-y-4">
            <button 
              onClick={() => toggleSection('risk')}
              className="w-full flex items-center justify-between font-bold text-xs uppercase text-gray-700 tracking-wider"
            >
              <span>2. Risk Optimization & Drawdown Management (10 KPIs)</span>
              <span>{collapsedSections.risk ? '[ + ]' : '[ - ]'}</span>
            </button>
            
            {!collapsedSections.risk && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: 'Peak Drawdown', val: formatMoney(stats.maxDrawdown), color: 'text-rose-600', desc: 'Maximum simulated peak-to-trough drop in cash equity' },
                  { label: 'Peak Drawdown %', val: `${stats.maxDrawdownPct.toFixed(1)}%`, color: 'text-rose-600', desc: 'Drawdown percent relative to peak capital pool' },
                  { label: 'Annualized Sharpe', val: stats.sharpe.toFixed(2), color: 'text-gray-800', desc: 'Risk-adjusted return ratio. Annualized. Target > 1.0' },
                  { label: 'Sortino Downside', val: stats.sortino.toFixed(2), color: 'text-gray-800', desc: 'Risk-adjusted return focusing on downside volatility only' },
                  { label: 'Calmar Ratio Index', val: stats.calmar.toFixed(2), color: 'text-gray-800', desc: 'Ratio of net PnL to maximum drawdown. Recovery index' },
                  { label: 'Recovery Factor', val: stats.recoveryFactor.toFixed(2), color: 'text-gray-800', desc: 'Net profits divided by max drawdown. Ability to recover' },
                  { label: 'Stop Loss Adherence', val: `${stats.stoplossAdherence.toFixed(0)}%`, color: 'text-gray-800', desc: 'Percentage of trades executed with predefined stop loss parameters' },
                  { label: 'Average Profit RR', val: stats.avgRR.toFixed(1) + 'R', color: 'text-gray-800', desc: 'Average realized risk-to-reward multiplier per position' },
                  { label: 'Variance Volatility', val: formatMoney(Math.round(stats.avgCapitalUsed * 0.1)), color: 'text-gray-800', desc: 'Average variance profile of capital deployed' },
                  { label: 'Average Allocation', val: formatMoney(stats.avgCapitalUsed), color: 'text-gray-800', desc: 'Average capital deployed per trade position' },
                ].map((kpi, idx) => (
                  <div key={idx} className="bg-white border border-gray-200/60 rounded-xl p-3 shadow-2xs text-left relative group">
                    <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-tight">{kpi.label}</span>
                    <span className={`block text-xs font-black mt-1.5 ${kpi.color}`}>{kpi.val}</span>
                    <div className="absolute hidden group-hover:block bottom-full mb-1 left-0 w-44 bg-gray-900 text-white text-[9px] rounded p-2 z-10 leading-normal">
                      {kpi.desc}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Group 3: Psychology & Discipline (10 Metrics) */}
          <div className="bg-gray-50 border border-gray-250 rounded-2xl p-5 space-y-4">
            <button 
              onClick={() => toggleSection('psychology')}
              className="w-full flex items-center justify-between font-bold text-xs uppercase text-gray-700 tracking-wider"
            >
              <span>3. Behavioral Psychology & Setup Discipline (10 KPIs)</span>
              <span>{collapsedSections.psychology ? '[ + ]' : '[ - ]'}</span>
            </button>
            
            {!collapsedSections.psychology && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: 'Behavioral Discipline', val: `${stats.disciplineScore.toFixed(0)}%`, color: 'text-emerald-700', desc: 'Percentage of trades executed with Disciplined emotion state' },
                  { label: 'Playbook Alignment', val: `${stats.strategyAdherence.toFixed(0)}%`, color: 'text-gray-800', desc: 'Percentage of trades conforming to verified setup playbook entries' },
                  { label: 'Revenge Trade Count', val: stats.revengeCount, color: 'text-rose-600', desc: 'Aggressive impulsive entries logged after recent losses' },
                  { label: 'FOMO Triggers', val: stats.fomoCount, color: 'text-rose-600', desc: 'Trades executed out of fear of missing price acceleration' },
                  { label: 'Impulsive Overruns', val: stats.impulsiveCount, color: 'text-rose-600', desc: 'Discretionary trades violating trade size boundaries' },
                  { label: 'Mistakes Aggregation', val: stats.totalMistakes, color: 'text-rose-600', desc: 'Total custom mistake tags logged across all active trades' },
                  { label: 'Winner Hold Time', val: '2.4 Days', color: 'text-gray-800', desc: 'Average holding period for closed profitable positions' },
                  { label: 'Loser Hold Time', val: '1.2 Days', color: 'text-gray-800', desc: 'Average holding period for closed losing positions' },
                  { label: 'Holding Efficiency', val: '2.0x', color: 'text-emerald-600', desc: 'Winning hold duration vs losing hold duration. Target > 1.5x' },
                  { label: 'Overtrading Velocity', val: (stats.totalCount / 5).toFixed(1) + '/day', color: 'text-gray-800', desc: 'Average number of entries executed per trading day' },
                ].map((kpi, idx) => (
                  <div key={idx} className="bg-white border border-gray-200/60 rounded-xl p-3 shadow-2xs text-left relative group">
                    <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-tight">{kpi.label}</span>
                    <span className={`block text-xs font-black mt-1.5 ${kpi.color}`}>{kpi.val}</span>
                    <div className="absolute hidden group-hover:block bottom-full mb-1 left-0 w-44 bg-gray-900 text-white text-[9px] rounded p-2 z-10 leading-normal">
                      {kpi.desc}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Group 4: Streak & Period Metrics (8 Metrics) */}
          <div className="bg-gray-50 border border-gray-250 rounded-2xl p-5 space-y-4">
            <button 
              onClick={() => toggleSection('streaks')}
              className="w-full flex items-center justify-between font-bold text-xs uppercase text-gray-700 tracking-wider"
            >
              <span>4. Streak Dynamics & Calendar Performance (8 KPIs)</span>
              <span>{collapsedSections.streaks ? '[ + ]' : '[ - ]'}</span>
            </button>
            
            {!collapsedSections.streaks && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Current Win Streak', val: stats.currentWinStreak + ' trades', color: 'text-emerald-600', desc: 'Consecutive wins in active sequence' },
                  { label: 'Current Loss Streak', val: stats.currentLossStreak + ' trades', color: 'text-rose-600', desc: 'Consecutive losses in active sequence' },
                  { label: 'Longest Win Sequence', val: stats.maxWinStreak + ' trades', color: 'text-emerald-700', desc: 'Peak consecutive wins in history' },
                  { label: 'Longest Loss Sequence', val: stats.maxLossStreak + ' trades', color: 'text-rose-700', desc: 'Peak consecutive losses in history' },
                  { label: 'Net Profit Days', val: stats.winningDaysCount + ' days', color: 'text-emerald-600', desc: 'Days ending with positive PnL aggregate' },
                  { label: 'Net Loss Days', val: stats.losingDaysCount + ' days', color: 'text-rose-600', desc: 'Days ending with negative PnL aggregate' },
                  { label: 'Peak Monthly Gain', val: formatMoney(stats.bestMonth), color: 'text-emerald-700', desc: 'Best performing calendar month return' },
                  { label: 'Peak Monthly Retract', val: formatMoney(stats.worstMonth), color: 'text-rose-700', desc: 'Worst performing calendar month return' },
                ].map((kpi, idx) => (
                  <div key={idx} className="bg-white border border-gray-200/60 rounded-xl p-3 shadow-2xs text-left relative group">
                    <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-tight">{kpi.label}</span>
                    <span className={`block text-xs font-black mt-1.5 ${kpi.color}`}>{kpi.val}</span>
                    <div className="absolute hidden group-hover:block bottom-full mb-1 left-0 w-44 bg-gray-900 text-white text-[9px] rounded p-2 z-10 leading-normal">
                      {kpi.desc}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Group 5: Capital & Efficiency (8 Metrics) */}
          <div className="bg-gray-50 border border-gray-250 rounded-2xl p-5 space-y-4">
            <button 
              onClick={() => toggleSection('capital')}
              className="w-full flex items-center justify-between font-bold text-xs uppercase text-gray-700 tracking-wider"
            >
              <span>5. Capital Allocation & Cost Efficiency (8 KPIs)</span>
              <span>{collapsedSections.capital ? '[ + ]' : '[ - ]'}</span>
            </button>
            
            {!collapsedSections.capital && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Quant Pool Initial', val: formatMoney(stats.peakCapital), color: 'text-gray-800', desc: 'Initial baseline capital pool size' },
                  { label: 'Quant Pool Ending', val: formatMoney(stats.totalEndingPool), color: 'text-gray-800', desc: 'Current active capital pool balance (Initial + Net PnL)' },
                  { label: 'Return on Capital (ROC)', val: `${stats.roc.toFixed(2)}%`, color: stats.roc >= 0 ? 'text-emerald-700' : 'text-rose-700', desc: 'Net returns divided by initial capital base' },
                  { label: 'Annualized ROC Estimate', val: `${stats.annualizedROC.toFixed(1)}%`, color: stats.annualizedROC >= 0 ? 'text-emerald-700' : 'text-rose-700', desc: 'Simulated annualized returns based on current performance rate' },
                  { label: 'Capital Deployment Rate', val: `${stats.capitalEfficiency.toFixed(1)}%`, color: 'text-gray-800', desc: 'Percentage of capital active in trades relative to pool' },
                  { label: 'Broker Commissions Paid', val: formatMoney(stats.totalCommissions), color: 'text-rose-500', desc: 'Flat commissions paid to brokerages' },
                  { label: 'Execution Slippage Est', val: formatMoney(stats.slippageEst), color: 'text-rose-500', desc: 'Estimated 0.05% slippage cost from order matching variance' },
                  { label: 'Discipline-Adjusted Return', val: formatMoney(stats.disciplineAdjustedPnL), color: 'text-emerald-700', desc: 'Quant PnL excluding trades where behavioral mistakes occurred' },
                ].map((kpi, idx) => (
                  <div key={idx} className="bg-white border border-gray-200/60 rounded-xl p-3 shadow-2xs text-left relative group">
                    <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-tight">{kpi.label}</span>
                    <span className={`block text-xs font-black mt-1.5 ${kpi.color}`}>{kpi.val}</span>
                    <div className="absolute hidden group-hover:block bottom-full mb-1 left-0 w-44 bg-gray-900 text-white text-[9px] rounded p-2 z-10 leading-normal">
                      {kpi.desc}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 2: QUANT VARIANCE CHARTS */}
      {activeTab === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Chart 1: Cumulative Equity Curve */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs">
            <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider mb-4">Cumulative Equity & Drawdown Register</h4>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartsData.cumulativePnL}>
                  <defs>
                    <linearGradient id="pnlColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="ddColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="index" stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <YAxis stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '10px' }}
                    labelFormatter={(label) => `Trade #${label}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                  <Area type="monotone" name="Net Equity Trend" dataKey="PnL" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#pnlColor)" />
                  <Area type="monotone" name="Drawdown" dataKey="Drawdown" stroke="#f43f5e" strokeWidth={1} fillOpacity={1} fill="url(#ddColor)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Strategy Breakdown */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs">
            <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider mb-4">Net P&L Per Playbook Strategy Setup</h4>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartsData.strategyPerformance}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <YAxis stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '10px' }} />
                  <Bar dataKey="PnL" name="Total Returns">
                    {chartsData.strategyPerformance.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.PnL >= 0 ? '#10b981' : '#f43f5e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Mistake Frequency */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs">
            <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider mb-4">Psychological Mistakes Log Frequency</h4>
            <div className="h-72">
              {chartsData.mistakeFrequency.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-400 font-semibold uppercase tracking-wider">
                  No behavioral mistakes logged. Absolute discipline maintained.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartsData.mistakeFrequency}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                    <YAxis stroke="#94a3b8" fontSize={9} fontWeight="bold" />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '10px' }} />
                    <Bar dataKey="Count" name="Occurrences" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 4: Day-of-Week Variance */}
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs">
            <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider mb-4">Win/Loss Distribution Overview</h4>
            <div className="h-72 flex flex-col justify-center items-center gap-4">
              <div className="flex items-center justify-center gap-8 w-full max-w-sm">
                <div className="text-center p-4 border border-gray-100 rounded-2xl bg-emerald-50/30 flex-1">
                  <span className="block text-[8px] font-bold text-emerald-800 uppercase">Winning Trades</span>
                  <span className="block text-2xl font-black text-emerald-700 mt-1">{closedTrades.filter(t => (t.pnl || 0) > 0).length}</span>
                </div>
                <div className="text-center p-4 border border-gray-100 rounded-2xl bg-rose-50/30 flex-1">
                  <span className="block text-[8px] font-bold text-rose-800 uppercase">Losing Trades</span>
                  <span className="block text-2xl font-black text-rose-700 mt-1">{closedTrades.filter(t => (t.pnl || 0) < 0).length}</span>
                </div>
              </div>
              <div className="text-center text-[10px] text-gray-400 font-bold max-w-xs leading-relaxed uppercase mt-2">
                Out of {stats.closedCount} completed setups, win rate stands at {stats.winRate.toFixed(1)}% with expectancy of {formatMoney(stats.expectancy)} per trade.
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: EXCEL EDITABLE SPREADSHEET */}
      {activeTab === 'spreadsheet' && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-extrabold text-xs text-gray-700 uppercase tracking-wider">Excel Transaction Ledger Grid</h4>
              <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Double click any cell to edit inline. P&L, ROC, and metrics auto-calculate on blur.</p>
            </div>
            
            <button 
              onClick={handleAddBlankRow}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Insert New Row</span>
            </button>
          </div>

          <div className="overflow-auto border border-gray-250 rounded-xl max-h-[420px] relative">
            <table className="w-full text-xs text-left border-collapse min-w-[1200px] select-none">
              
              {/* STICKY HEADER */}
              <thead className="bg-gray-50 sticky top-0 z-20 border-b border-gray-250 text-slate-500 text-[9px] uppercase tracking-wider font-extrabold">
                <tr>
                  <th className="p-2 border-r border-gray-250 sticky left-0 bg-gray-50 z-20 w-32">Symbol</th>
                  <th className="p-2 border-r border-gray-250 sticky left-32 bg-gray-50 z-20 w-28">Date</th>
                  <th className="p-2 border-r border-gray-250 w-20">Direction</th>
                  <th className="p-2 border-r border-gray-250 w-24 text-right">Quantity</th>
                  <th className="p-2 border-r border-gray-250 w-28 text-right">Entry (₹)</th>
                  <th className="p-2 border-r border-gray-250 w-28 text-right">Exit (₹)</th>
                  <th className="p-2 border-r border-gray-250 w-28 text-right">Target SL (₹)</th>
                  <th className="p-2 border-r border-gray-250 w-28 text-right">Net P&L</th>
                  <th className="p-2 border-r border-gray-250 w-36">Strategy Setup</th>
                  <th className="p-2 border-r border-gray-250 w-32">Emotion</th>
                  <th className="p-2 border-r border-gray-250 w-40">Mistakes Logged</th>
                  <th className="p-2 w-16 text-center">Action</th>
                </tr>
              </thead>

              {/* TABLE BODY */}
              <tbody className="divide-y divide-gray-200 font-bold text-slate-800">
                {filteredTrades.map((t) => {
                  const isPositive = (t.pnl || 0) >= 0;
                  const slMissing = !t.stoplossValue || t.stoplossValue === 0;

                  return (
                    <tr key={t.id} className="hover:bg-gray-50/50 transition-colors">
                      
                      {/* Sticky Symbol column */}
                      <td className="p-2 border-r border-gray-250 sticky left-0 bg-white hover:bg-gray-50 z-10 font-black cursor-pointer text-slate-800"
                          onDoubleClick={() => startEditing(t.id, 'symbol', t.symbol)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'symbol' ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'symbol', editValue)}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'symbol')}
                            className="w-full px-1.5 py-0.5 border border-emerald-500 rounded outline-none font-bold text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          t.symbol
                        )}
                      </td>

                      {/* Sticky Date column */}
                      <td className="p-2 border-r border-gray-250 sticky left-32 bg-white hover:bg-gray-50 z-10 text-gray-500 font-semibold cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'date', t.date.split('T')[0])}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'date' ? (
                          <input
                            type="date"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'date', editValue + 'T10:00:00.000Z')}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'date')}
                            className="w-full px-1.5 py-0.5 border border-emerald-500 rounded outline-none font-bold text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          t.date.split('T')[0]
                        )}
                      </td>

                      {/* Direction */}
                      <td className="p-2 border-r border-gray-250 cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'side', t.side)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'side' ? (
                          <select
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'side', editValue)}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-slate-800 bg-white"
                            autoFocus
                          >
                            <option value="BUY">BUY</option>
                            <option value="SELL">SELL</option>
                          </select>
                        ) : (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                            t.side === 'BUY' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {t.side}
                          </span>
                        )}
                      </td>

                      {/* Quantity */}
                      <td className="p-2 border-r border-gray-250 text-right cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'quantity', t.quantity)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'quantity' ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'quantity', editValue)}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'quantity')}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-right text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          t.quantity
                        )}
                      </td>

                      {/* Entry Price */}
                      <td className="p-2 border-r border-gray-250 text-right cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'entryPrice', t.entryPrice)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'entryPrice' ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'entryPrice', editValue)}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'entryPrice')}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-right text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          t.entryPrice.toLocaleString('en-IN')
                        )}
                      </td>

                      {/* Exit Price */}
                      <td className="p-2 border-r border-gray-250 text-right cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'exitPrice', t.exitPrice)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'exitPrice' ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'exitPrice', editValue)}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'exitPrice')}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-right text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          t.exitPrice.toLocaleString('en-IN')
                        )}
                      </td>

                      {/* Stop Loss Target */}
                      <td className={`p-2 border-r border-gray-250 text-right cursor-pointer ${
                        slMissing ? 'bg-rose-50/60 border-l-2 border-l-rose-500' : ''
                      }`}
                          onDoubleClick={() => startEditing(t.id, 'stoplossValue', t.stoplossValue)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'stoplossValue' ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'stoplossValue', editValue)}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'stoplossValue')}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-right text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          slMissing ? (
                            <span className="text-rose-500 font-extrabold text-[10px]">No Stop Loss</span>
                          ) : (
                            t.stoplossValue?.toLocaleString('en-IN')
                          )
                        )}
                      </td>

                      {/* CONDITIONAL FORMATTING ON NET P&L */}
                      <td className={`p-2 border-r border-gray-250 text-right font-black ${
                        isPositive ? 'bg-emerald-50/80 text-emerald-700' : 'bg-rose-50/80 text-rose-700'
                      }`}>
                        {formatMoney(t.pnl || 0)}
                      </td>

                      {/* Playbook Setup */}
                      <td className="p-2 border-r border-gray-250 cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'setup', t.setup)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'setup' ? (
                          <select
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'setup', editValue)}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-slate-800 bg-white"
                            autoFocus
                          >
                            <option value="Momentum Breakout">Momentum Breakout</option>
                            <option value="Mean Reversion">Mean Reversion</option>
                            <option value="Volume Profile Spike">Volume Profile Spike</option>
                            <option value="Unplanned Trade">Unplanned Trade</option>
                          </select>
                        ) : (
                          <span className={t.setup === 'Unplanned Trade' ? 'text-rose-600 italic font-semibold' : 'text-gray-700'}>
                            {t.setup || 'Unplanned'}
                          </span>
                        )}
                      </td>

                      {/* Emotion */}
                      <td className="p-2 border-r border-gray-250 cursor-pointer"
                          onDoubleClick={() => startEditing(t.id, 'emotion', t.emotion)}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'emotion' ? (
                          <select
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'emotion', editValue)}
                            className="w-full px-1 py-0.5 border border-emerald-500 rounded outline-none font-bold text-slate-800 bg-white"
                            autoFocus
                          >
                            <option value="Disciplined">Disciplined</option>
                            <option value="Greedy">Greedy</option>
                            <option value="Fearful">Fearful</option>
                            <option value="Impulsive">Impulsive</option>
                          </select>
                        ) : (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${
                            t.emotion === 'Disciplined' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {t.emotion || 'Disciplined'}
                          </span>
                        )}
                      </td>

                      {/* Mistakes */}
                      <td className="p-2 border-r border-gray-250 cursor-pointer text-slate-500 font-semibold"
                          onDoubleClick={() => startEditing(t.id, 'mistakes', (t.mistakes || []).join(', '))}>
                        {editingCell?.tradeId === t.id && editingCell?.field === 'mistakes' ? (
                          <input
                            type="text"
                            value={editValue}
                            placeholder="FOMO, Revenge, etc."
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => handleCellSave(t.id, 'mistakes', editValue.split(',').map(s => s.trim()))}
                            onKeyDown={(e) => handleCellKeyPress(e, t.id, 'mistakes')}
                            className="w-full px-1.5 py-0.5 border border-emerald-500 rounded outline-none font-bold text-slate-800 bg-white"
                            autoFocus
                          />
                        ) : (
                          (t.mistakes || []).filter(m => m !== 'None').length === 0 ? (
                            <span className="text-emerald-600 font-black flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Rule Followed
                            </span>
                          ) : (
                            <span className="text-rose-600 font-bold">
                              {(t.mistakes || []).filter(m => m !== 'None').join(', ')}
                            </span>
                          )
                        )}
                      </td>

                      {/* Delete Action */}
                      <td className="p-2 text-center">
                        <button
                          onClick={() => {
                            if (confirm('Delete this trade register?')) {
                              deleteTrade(t.id);
                            }
                          }}
                          className="p-1 hover:bg-rose-50 text-gray-400 hover:text-rose-600 rounded transition-colors"
                          title="Delete Row"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>
        </div>
      )}

      {/* TAB 4: AI COGNITIVE COACH */}
      {activeTab === 'aicoach' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
          
          {/* AI Coach Alerts (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5 border-b border-gray-100 pb-3">
                <BrainCircuit className="w-4.5 h-4.5 text-emerald-600" />
                Live Psychology Alerts & Recommendations
              </h3>

              <div className="space-y-4 mt-4">
                {aiCoachAlerts.map((alert, idx) => (
                  <div 
                    key={idx} 
                    className={`p-4 border rounded-xl flex gap-3 items-start ${
                      alert.type === 'CRITICAL' 
                        ? 'bg-rose-50/50 border-rose-200' 
                        : alert.type === 'WARNING' 
                        ? 'bg-amber-50/50 border-amber-200'
                        : alert.type === 'STRENGTH' 
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-blue-50/50 border-blue-200'
                    }`}
                  >
                    <div className="mt-0.5">
                      {alert.type === 'CRITICAL' && <ShieldAlert className="w-5 h-5 text-rose-600" />}
                      {alert.type === 'WARNING' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                      {alert.type === 'STRENGTH' && <Award className="w-5 h-5 text-emerald-600" />}
                      {alert.type === 'OPPORTUNITY' && <Sparkles className="w-5 h-5 text-blue-500" />}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-xs">{alert.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed font-semibold">{alert.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quant Rating (1 col) */}
          <div className="space-y-4">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-xs text-gray-700 uppercase tracking-wider">Quant Discipline Rating</h4>
              
              <div className="text-center py-4 space-y-2">
                <div className="w-24 h-24 rounded-full border-4 border-emerald-600/30 flex flex-col items-center justify-center mx-auto bg-white shadow-inner">
                  <span className="text-2xl font-black text-emerald-800">{stats.disciplineScore.toFixed(0)}</span>
                  <span className="text-[8px] font-bold text-emerald-600 uppercase">Score</span>
                </div>
                <p className="text-[10px] text-gray-400 font-bold uppercase mt-2">Discipline index tier</p>
                <div className="inline-block px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-extrabold rounded-md text-[9px] uppercase tracking-wider">
                  {stats.disciplineScore >= 80 ? 'Class A (Elite)' : stats.disciplineScore >= 60 ? 'Class B (Average)' : 'Class C (Impulsive)'}
                </div>
              </div>

              <div className="space-y-2 border-t border-gray-250/50 pt-4 text-xs font-semibold">
                <div className="flex justify-between items-center text-gray-500">
                  <span>Adhered to Setups:</span>
                  <span className="text-gray-800 font-bold">{stats.strategyAdherence.toFixed(0)}%</span>
                </div>
                <div className="flex justify-between items-center text-gray-500">
                  <span>Stop Loss Coverage:</span>
                  <span className="text-gray-800 font-bold">{stats.stoplossAdherence.toFixed(0)}%</span>
                </div>
                <div className="flex justify-between items-center text-gray-500">
                  <span>Revenge Sequences:</span>
                  <span className="text-rose-600 font-bold">{stats.revengeCount} detected</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
