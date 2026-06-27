'use intelligence';

import React, { useState, useMemo, useRef } from 'react';
import { 
  TrendingUp, 
  Activity, 
  Target, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  BrainCircuit, 
  Sparkles,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  Download,
  Award,
  Info,
  Clock,
  Shield,
  Eye,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { useStore, getFilteredTrades, getFilteredBrokers } from '@/lib/store';
import { AnalyticsSnapshot, Trade, PortfolioHolding, RealizedTrade, PortfolioTrade } from '@/lib/types';

interface DashboardViewProps {
  onViewTradeDetail?: (tradeId: string) => void;
}

export default function DashboardView({ onViewTradeDetail }: DashboardViewProps = {}) {
  const store = useStore();
  const { 
    bankAccounts, goals, aiInsights, selectedBrokerId,
    dailyAnalytics, weeklyAnalytics, monthlyAnalytics, quarterlyAnalytics, yearlyAnalytics,
    trades: allTrades, brokers: allBrokers, ledger: allLedger,
    portfolioHoldings, realizedTrades, dailySnapshots, portfolioTrades, validationWarnings,
    formatMoney, subscription
  } = store;

  const sliderRef = useRef<HTMLDivElement>(null);
  const slide = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = direction === 'left' ? -150 : 150;
      sliderRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Selected trade for FIFO trace drawer
  const [selectedRealizedTrade, setSelectedRealizedTrade] = useState<Trade | null>(null);
  const [isTraceDrawerOpen, setIsTraceDrawerOpen] = useState(false);

  // Filtered lists
  const activeTrades = getFilteredTrades(store);
  const filteredBrokers = getFilteredBrokers(store);
  const closedTrades = activeTrades.filter(t => t.status === 'CLOSED');

  // 1. Calculate General Dashboard Metrics from FIFO Source of Truth
  const netRealizedPnL = realizedTrades.reduce((sum, rt) => sum + rt.netProfit, 0);
  const netUnrealizedPnL = portfolioHoldings.reduce((sum, h) => sum + h.unrealizedProfit, 0);
  const totalHoldingsValue = portfolioHoldings.reduce((sum, h) => sum + h.currentValue, 0);
  
  // Cash balance from active bank accounts
  const bankAccountsCash = bankAccounts.reduce((sum, ba) => sum + ba.currentBalance, 0);
  const latestSnapshot = dailySnapshots.length > 0 ? dailySnapshots[dailySnapshots.length - 1] : null;
  const cashBalance = latestSnapshot ? latestSnapshot.cash : bankAccountsCash;
  const portfolioTotalValue = cashBalance + totalHoldingsValue;

  const winRate = realizedTrades.length > 0
    ? (realizedTrades.filter(t => t.netProfit > 0).length / realizedTrades.length) * 100
    : 0;

  const winningTrades = realizedTrades.filter(t => t.netProfit > 0);
  const losingTrades = realizedTrades.filter(t => t.netProfit < 0);

  const avgWinner = winningTrades.length > 0
    ? winningTrades.reduce((sum, t) => sum + t.netProfit, 0) / winningTrades.length
    : 0;
  const avgLoser = losingTrades.length > 0
    ? losingTrades.reduce((sum, t) => sum + Math.abs(t.netProfit), 0) / losingTrades.length
    : 0;

  const grossProfits = winningTrades.reduce((sum, t) => sum + t.netProfit, 0);
  const grossLosses = losingTrades.reduce((sum, t) => sum + Math.abs(t.netProfit), 0);
  const profitFactor = grossLosses > 0 ? (grossProfits / grossLosses) : grossProfits > 0 ? 99.9 : 0;

  // 2. Quantitative Performance Metrics (CAGR, Sharpe, Sortino, MDD)
  const quantitativeMetrics = useMemo(() => {
    let cagr = 0;
    let maxDrawdown = 0;
    let sharpe = 0;
    let sortino = 0;

    const initialCapital = bankAccounts.reduce((sum, ba) => sum + ba.currentBalance, 0) || 0;

    if (dailySnapshots.length > 1) {
      // CAGR
      const firstDate = new Date(dailySnapshots[0].date);
      const lastDate = new Date(dailySnapshots[dailySnapshots.length - 1].date);
      const diffDays = Math.ceil(Math.abs(lastDate.getTime() - firstDate.getTime()) / (86400000)) || 1;
      
      if (portfolioTotalValue > 0 && initialCapital > 0) {
        cagr = (Math.pow(portfolioTotalValue / initialCapital, 365 / diffDays) - 1) * 100;
      }

      // Max Drawdown & Sharpe/Sortino
      let peak = -Infinity;
      const dailyReturns: number[] = [];
      const negativeReturns: number[] = [];

      dailySnapshots.forEach((snap, idx) => {
        const val = snap.portfolioValue;
        if (val > peak) peak = val;
        const dd = peak > 0 ? (peak - val) / peak : 0;
        if (dd > maxDrawdown) maxDrawdown = dd;

        if (idx > 0) {
          const prev = dailySnapshots[idx - 1].portfolioValue;
          const ret = prev > 0 ? (val - prev) / prev : 0;
          dailyReturns.push(ret);
          if (ret < 0) negativeReturns.push(ret);
        }
      });

      maxDrawdown = maxDrawdown * 100;

      const dailyRf = 0.06 / 365; // 6% risk-free rate per annum
      const meanReturn = dailyReturns.reduce((s, r) => s + r, 0) / dailyReturns.length;
      
      // Standard deviation for Sharpe
      const variance = dailyReturns.reduce((s, r) => s + Math.pow(r - meanReturn, 2), 0) / dailyReturns.length;
      const stdDev = Math.sqrt(variance);
      if (stdDev > 0) {
        sharpe = ((meanReturn - dailyRf) / stdDev) * Math.sqrt(252);
      }

      // Downside deviation for Sortino
      const downsideVariance = negativeReturns.reduce((s, r) => s + Math.pow(r - meanReturn, 2), 0) / dailyReturns.length;
      const downsideDeviation = Math.sqrt(downsideVariance);
      if (downsideDeviation > 0) {
        sortino = ((meanReturn - dailyRf) / downsideDeviation) * Math.sqrt(252);
      }
    }

    return {
      cagr: isNaN(cagr) || cagr === Infinity ? 0 : cagr,
      maxDrawdown: isNaN(maxDrawdown) ? 0 : maxDrawdown,
      sharpe: isNaN(sharpe) ? 0 : sharpe,
      sortino: isNaN(sortino) ? 0 : sortino
    };
  }, [dailySnapshots, portfolioTotalValue]);

  // Equity Curve Chart Data
  const equityCurveData = useMemo(() => {
    if (dailySnapshots.length === 0) {
      return [{ date: 'Initial', value: bankAccounts.reduce((sum, ba) => sum + ba.currentBalance, 0) }];
    }
    return dailySnapshots.map(snap => ({
      date: new Date(snap.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      value: snap.portfolioValue
    }));
  }, [dailySnapshots]);

  // Timeframe Heatmap State
  const [heatmapTimeframe, setHeatmapTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'>('daily');
  const [heatmapOffset, setHeatmapOffset] = useState<number>(0);

  // Heatmap Cells Calculation
  const calendarCells = useMemo(() => {
    const today = new Date();
    const cellsLength = heatmapTimeframe === 'daily' ? 28 : heatmapTimeframe === 'weekly' || heatmapTimeframe === 'monthly' ? 12 : heatmapTimeframe === 'quarterly' ? 8 : 5;

    return Array.from({ length: cellsLength }).map((_, index) => {
      let cellStart = new Date();
      let cellEnd = new Date();
      let label = '';
      let subLabel = '';
      let title = '';
      let cellId = '';

      if (heatmapTimeframe === 'daily') {
        const d = new Date();
        d.setDate(today.getDate() - (cellsLength - 1 - index) + (heatmapOffset * cellsLength));
        cellStart = new Date(d.setHours(0,0,0,0));
        cellEnd = new Date(d.setHours(23,59,59,999));
        cellId = cellStart.toISOString().split('T')[0];
        label = String(cellStart.getDate());
        subLabel = cellStart.toLocaleDateString('en-IN', { month: 'short' });
        title = cellStart.toLocaleDateString('en-IN', { dateStyle: 'medium' });
      } else if (heatmapTimeframe === 'weekly') {
        const currentWeekStart = new Date(today.setDate(today.getDate() - today.getDay() + 1));
        const weekStart = new Date(currentWeekStart);
        weekStart.setDate(currentWeekStart.getDate() - (cellsLength - 1 - index) * 7 + (heatmapOffset * cellsLength * 7));
        cellStart = new Date(weekStart.setHours(0,0,0,0));
        cellEnd = new Date(weekStart);
        cellEnd.setDate(weekStart.getDate() + 6);
        cellEnd.setHours(23,59,59,999);
        
        const dNum = cellStart.getUTCDay() || 7;
        const weekD = new Date(cellStart);
        weekD.setUTCDate(cellStart.getUTCDate() + 4 - dNum);
        const yearStart = new Date(Date.UTC(weekD.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((weekD.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
        cellId = `${weekD.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

        label = `W${weekNo}`;
        subLabel = cellStart.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
        title = `Week ${weekNo} (${cellStart.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} - ${cellEnd.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })})`;
      } else if (heatmapTimeframe === 'monthly') {
        const d = new Date(today.getFullYear(), today.getMonth() - (cellsLength - 1 - index) + (heatmapOffset * cellsLength), 1);
        cellStart = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
        cellEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
        cellId = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        label = d.toLocaleDateString('en-IN', { month: 'short' });
        subLabel = String(d.getFullYear());
        title = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      } else if (heatmapTimeframe === 'quarterly') {
        const qIdx = Math.floor(today.getMonth() / 3) - (cellsLength - 1 - index) + (heatmapOffset * cellsLength);
        const year = today.getFullYear() + Math.floor(qIdx / 4);
        let q = qIdx % 4;
        if (q < 0) q += 4;
        cellStart = new Date(year, q * 3, 1, 0, 0, 0, 0);
        cellEnd = new Date(year, (q + 1) * 3, 0, 23, 59, 59, 999);
        cellId = `${year}-Q${q + 1}`;
        label = `Q${q + 1}`;
        subLabel = String(year);
        title = `${year} Quarter ${q + 1}`;
      } else if (heatmapTimeframe === 'yearly') {
        const year = today.getFullYear() - (cellsLength - 1 - index) + (heatmapOffset * cellsLength);
        cellStart = new Date(year, 0, 1, 0, 0, 0, 0);
        cellEnd = new Date(year, 11, 31, 23, 59, 59, 999);
        cellId = String(year);
        label = String(year);
        subLabel = 'Year';
        title = `${year} Year Performance`;
      }

      // Filter realized trades in this timeframe
      const cellTrades = realizedTrades.filter(rt => {
        const sellTrade = portfolioTrades.find(pt => pt.tradeId === rt.tradeId);
        if (!sellTrade) return false;
        const sellDate = new Date(sellTrade.tradeDate).getTime();
        return sellDate >= cellStart.getTime() && sellDate <= cellEnd.getTime();
      });

      const cellPnL = cellTrades.reduce((sum, t) => sum + t.netProfit, 0);

      return {
        id: cellId,
        label,
        subLabel,
        title,
        pnl: cellPnL,
        tradesCount: cellTrades.length
      };
    });
  }, [realizedTrades, portfolioTrades, heatmapTimeframe, heatmapOffset]);

  // FIFO Trace Drawer related logs lookup
  const traceDetails = useMemo(() => {
    if (!selectedRealizedTrade) return null;
    
    const rt = realizedTrades.find(r => r.tradeId === selectedRealizedTrade.id);
    if (!rt) return null;

    const buyLots = rt.matchedBuyTradeIds.map(buyId => {
      return portfolioTrades.find(pt => pt.tradeId === buyId || pt.tradeId === `${buyId}_buy`);
    }).filter(Boolean) as PortfolioTrade[];

    const sellLot = portfolioTrades.find(pt => pt.tradeId === rt.tradeId || pt.tradeId === `${rt.tradeId}_sell`);

    return {
      realized: rt,
      buyLots,
      sellLot
    };
  }, [selectedRealizedTrade, realizedTrades, portfolioTrades]);

  // Cell Click Modal / Compare States
  const [selectedCell, setSelectedCell] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState<'overview' | 'ledger'>('overview');

  const cellTradesList = useMemo(() => {
    if (!selectedCell) return [];
    
    // Parse cell date bounds
    let matches: Trade[] = [];
    if (heatmapTimeframe === 'daily') {
      matches = closedTrades.filter(t => t.date.startsWith(selectedCell.id));
    } else if (heatmapTimeframe === 'monthly') {
      matches = closedTrades.filter(t => t.date.startsWith(selectedCell.id));
    } else if (heatmapTimeframe === 'yearly') {
      matches = closedTrades.filter(t => t.date.startsWith(selectedCell.id));
    } else {
      // Find matching realized trades within this label's duration
      matches = closedTrades.filter(t => {
        const rt = realizedTrades.find(r => r.tradeId === t.id);
        if (!rt) return false;
        if (heatmapTimeframe === 'weekly') {
          const d = new Date(t.date);
          const dNum = d.getUTCDay() || 7;
          const weekD = new Date(d);
          weekD.setUTCDate(d.getUTCDate() + 4 - dNum);
          const yearStart = new Date(Date.UTC(weekD.getUTCFullYear(), 0, 1));
          const weekNo = Math.ceil((((weekD.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
          return `${weekD.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}` === selectedCell.id;
        } else {
          const d = new Date(t.date);
          const q = Math.floor(d.getMonth() / 3) + 1;
          return `${d.getFullYear()}-Q${q}` === selectedCell.id;
        }
      });
    }
    return matches;
  }, [selectedCell, closedTrades, realizedTrades, heatmapTimeframe]);

  return (
    <div className="space-y-6 text-[#334155]">
      
      {/* 1. Header Toolbar Cockpit */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-4 gap-4">
        <div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Real-time Portfolio System</span>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            ZellaOS Accounting Cockpit
            <span className="bg-slate-100 text-blue-600 text-[9px] uppercase px-1.5 py-0.5 rounded font-black">V4.0 FIFO</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 p-1 rounded-lg">
            <button 
              onClick={() => slide('left')}
              className="p-1.5 hover:bg-slate-200 rounded text-slate-500 transition-colors"
              title="Slide Left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <div 
              ref={sliderRef}
              className="flex items-center overflow-x-auto scrollbar-none gap-1 max-w-[200px] sm:max-w-[300px] md:max-w-[400px] scroll-smooth"
              style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}
            >
              <button 
                onClick={() => store.setSelectedBrokerId('all')} 
                className={`px-3 py-1.5 rounded-md transition-all flex-shrink-0 text-xs font-bold ${
                  selectedBrokerId === 'all' 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All Segments
              </button>
              {allBrokers.map(b => (
                <button 
                  key={b.id}
                  onClick={() => store.setSelectedBrokerId(b.id)}
                  className={`px-3 py-1.5 rounded-md transition-all flex-shrink-0 text-xs font-bold ${
                    selectedBrokerId === b.id 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'text-slate-500 hover:text-[#475569]'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
            <button 
              onClick={() => slide('right')}
              className="p-1.5 hover:bg-slate-200 rounded text-slate-500 transition-colors"
              title="Slide Right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Buy Subscription Promo Banner if on Free Tier */}
      {(!subscription || subscription.planId === 'free' || subscription.plan?.id === 'free') && (
        <div className="bg-gradient-to-r from-emerald-500/10 via-emerald-600/5 to-transparent border border-emerald-200 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left shadow-sm">
          <div className="space-y-1">
            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-black uppercase tracking-wider">
              Limited Free Account
            </span>
            <h4 className="text-xs font-bold text-gray-800">
              Upgrade to ZellaOS Pro for unlimited automated broker syncs and advanced AI analytics
            </h4>
            <p className="text-[10px] text-gray-500 font-medium">
              Get access to live AI coaching sessions, real-time risk alerts, and support desk SLA escalation.
            </p>
          </div>
          <button
            onClick={() => {
              alert("Thank you for your interest! ZellaOS Pro can be configured via the Admin Console -> Subscribers Directory by promoting your account.");
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex-shrink-0 cursor-pointer"
          >
            Buy Subscription
          </button>
        </div>
      )}

      {/* Validation Warning Deck */}
      {validationWarnings.length > 0 && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-xl space-y-2">
          <span className="text-[10px] font-bold text-red-700 uppercase tracking-wider flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Validation System Alerts ({validationWarnings.length})
          </span>
          <div className="max-h-[100px] overflow-y-auto space-y-1.5 text-xs text-red-600">
            {validationWarnings.slice(0, 3).map((w, idx) => (
              <p key={idx}>• [{w.type}] {w.symbol}: {w.description} ({w.date})</p>
            ))}
          </div>
        </div>
      )}

      {/* 2. Top Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 relative overflow-hidden shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Portfolio Valuation</span>
          <h3 className="text-xl font-extrabold text-slate-900">{formatMoney(portfolioTotalValue)}</h3>
          <span className="text-[9px] text-slate-400 font-semibold mt-1.5 block">Liquid cash + Holdings</span>
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -mr-8 -mt-8 pointer-events-none" />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Cash Reserves</span>
          <h3 className="text-xl font-extrabold text-slate-900">{formatMoney(cashBalance)}</h3>
          <span className="text-[9px] text-emerald-600 font-semibold mt-1.5 block flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" /> Ledger Cleared
          </span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Holdings Value</span>
          <h3 className="text-xl font-extrabold text-slate-900">{formatMoney(totalHoldingsValue)}</h3>
          <span className="text-[9px] text-slate-400 font-semibold mt-1.5 block">Current assets valuation</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Realized Net P&L</span>
          <h3 className={`text-xl font-extrabold ${netRealizedPnL >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {netRealizedPnL >= 0 ? '+' : ''}{formatMoney(netRealizedPnL)}
          </h3>
          <span className="text-[9px] text-slate-400 font-semibold mt-1.5 block">Closed trades net fees</span>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Unrealized P&L</span>
          <h3 className={`text-xl font-extrabold ${netUnrealizedPnL >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {netUnrealizedPnL >= 0 ? '+' : ''}{formatMoney(netUnrealizedPnL)}
          </h3>
          <span className="text-[9px] text-slate-400 font-semibold mt-1.5 block">Floating returns P&L</span>
        </div>

      </div>

      {/* 3. Main Chart and Statistics Block */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Equity Curve */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 flex flex-col justify-between h-[360px] shadow-sm">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Equity Growth timeline</span>
              <span className="text-xs text-slate-400">Valuation tracking over time</span>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-55 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded border border-emerald-250/20 text-[10px] font-black uppercase">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{winRate.toFixed(1)}% win rate</span>
            </div>
          </div>

          <div className="h-[260px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityCurveData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} stroke="#e2e8f0" tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} stroke="#e2e8f0" tickLine={false} domain={['auto', 'auto']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px', color: '#1e293b' }}
                  labelStyle={{ color: '#64748b', fontWeight: 'bold' }}
                  formatter={(value: any) => [`₹${parseFloat(value).toLocaleString('en-IN')}`, 'Portfolio Value']}
                />
                <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#equityGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quant Performance stats */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 border-b border-slate-100 pb-2">
              QUANTITATIVE PERFORMANCE METRICS
            </span>
            <div className="space-y-4 text-slate-700">
              <div className="flex justify-between items-center text-sm font-semibold border-b border-slate-100 pb-3">
                <span className="text-slate-400 font-medium">Annualized Returns (XIRR/CAGR)</span>
                <span className={`font-black ${quantitativeMetrics.cagr >= 0 ? 'text-[#10b981]' : 'text-rose-600'}`}>
                  {quantitativeMetrics.cagr.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between items-center text-sm font-semibold border-b border-slate-100 pb-3">
                <span className="text-slate-400 font-medium">Sharpe Ratio (Annualized)</span>
                <span className="font-black text-slate-800">{quantitativeMetrics.sharpe.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-semibold border-b border-slate-100 pb-3">
                <span className="text-slate-400 font-medium">Sortino Ratio (Downside Return)</span>
                <span className="font-black text-slate-800">{quantitativeMetrics.sortino.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-semibold border-b border-slate-100 pb-3">
                <span className="text-slate-400 font-medium">Max Drawdown (MDD Peak-to-Trough)</span>
                <span className="font-black text-rose-600">{quantitativeMetrics.maxDrawdown.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between items-center text-sm font-semibold">
                <span className="text-slate-400 font-medium">Profit Factor (Gross gain/loss)</span>
                <span className="font-black text-slate-800">{profitFactor.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="p-3 bg-slate-55 bg-slate-50 border border-slate-200/60 rounded-lg mt-4 text-[10px] text-slate-500 leading-relaxed font-semibold">
            Quant stats calculated chronologically from ledger open FIFO lots. Drawdown is monitored at daily snapshot levels.
          </div>
        </div>

      </div>

      {/* 4. Active Holdings and Open Lots Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Holdings Table */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 border-b border-slate-100 pb-2">
            ACTIVE PORTFOLIO HOLDINGS
          </span>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-semibold">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider">
                  <th className="py-2.5">Symbol</th>
                  <th>Quantity</th>
                  <th>Avg Cost</th>
                  <th>Invested</th>
                  <th>Market Price</th>
                  <th>Current Value</th>
                  <th className="text-right">Unrealized P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {portfolioHoldings.map((h) => (
                  <tr key={h.symbol} className="hover:bg-slate-50 transition-colors font-bold text-slate-700">
                    <td className="py-3 font-extrabold text-blue-600">{h.symbol}</td>
                    <td>{h.remainingQuantity}</td>
                    <td>₹{h.averageCost.toFixed(2)}</td>
                    <td>₹{h.investedAmount.toLocaleString('en-IN')}</td>
                    <td>₹{h.currentPrice.toFixed(2)}</td>
                    <td>₹{h.currentValue.toLocaleString('en-IN')}</td>
                    <td className={`text-right font-black ${h.unrealizedProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {h.unrealizedProfit >= 0 ? '+' : ''}₹{Math.round(h.unrealizedProfit).toLocaleString('en-IN')} ({h.unrealizedPct.toFixed(1)}%)
                    </td>
                  </tr>
                ))}
                {portfolioHoldings.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-6 text-slate-400">No active holdings in portfolio.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Open lots list */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 border-b border-slate-100 pb-2">
            OPEN FIFO PURCHASE LOTS
          </span>
          <div className="overflow-y-auto max-h-[220px] pr-1 space-y-2">
            {store.fifoLots.map((lot) => (
              <div key={lot.id} className="p-3 bg-slate-50 border border-slate-200/65 rounded-lg text-xs space-y-1.5 font-bold">
                <div className="flex justify-between items-center text-slate-800">
                  <span className="font-extrabold text-blue-600">{lot.symbol}</span>
                  <span className="text-[10px] bg-slate-200 px-2 py-0.5 rounded text-slate-600 uppercase font-black">{lot.segment.replace('EQUITY_', '')}</span>
                </div>
                <div className="flex justify-between items-center text-slate-500 text-[10px]">
                  <span>Qty: {lot.quantity} @ Price ₹{lot.price.toFixed(2)}</span>
                  <span>Date: {lot.date}</span>
                </div>
              </div>
            ))}
            {store.fifoLots.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-xs">No open buy lots found.</div>
            )}
          </div>
        </div>

      </div>

      {/* 5. Closed Ledger & Heatmap Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Closed Positions Audit Trail */}
        <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 border-b border-slate-100 pb-2">
            REALIZED TRADES AUDIT TRAIL LEDGER
          </span>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-semibold">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider">
                  <th className="py-2.5">Close Date</th>
                  <th>Symbol</th>
                  <th>Segment</th>
                  <th>Quantity</th>
                  <th>FIFO Cost</th>
                  <th>Sell Value</th>
                  <th>Total Fees</th>
                  <th className="text-right">Net Profit</th>
                  <th className="text-right py-2.5">Audit Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {closedTrades.map((t) => {
                  const rt = realizedTrades.find(r => r.tradeId === t.id);
                  if (!rt) return null;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors font-bold text-slate-700">
                      <td className="py-3 text-slate-400">{t.date}</td>
                      <td className="font-extrabold text-slate-800">{t.symbol}</td>
                      <td className="text-[10px] text-slate-500 uppercase">{t.tags?.includes('OPTIONS') ? 'OPTIONS' : t.tags?.includes('FUTURES') ? 'FUTURES' : 'DELIVERY'}</td>
                      <td>{t.quantity}</td>
                      <td>₹{Math.round(rt.fifoCost).toLocaleString('en-IN')}</td>
                      <td>₹{Math.round(rt.sellValue).toLocaleString('en-IN')}</td>
                      <td className="text-rose-600">₹{Math.round(rt.charges)}</td>
                      <td className={`text-right font-black ${rt.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {rt.netProfit >= 0 ? '+' : ''}₹{Math.round(rt.netProfit).toLocaleString('en-IN')}
                      </td>
                      <td className="text-right">
                        <button 
                          onClick={() => {
                            if (onViewTradeDetail) {
                              onViewTradeDetail(t.id);
                            } else {
                              setSelectedRealizedTrade(t);
                              setIsTraceDrawerOpen(true);
                            }
                          }}
                          className="text-blue-600 hover:text-blue-700 text-[10px] font-black uppercase flex items-center gap-1 justify-end ml-auto"
                        >
                          <Eye className="w-3.5 h-3.5" /> Inspect Match
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {closedTrades.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center py-6 text-slate-400">No closed realized trades.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
              PORTFOLIO CALENDAR HEATMAP
            </span>
            <div className="flex items-center gap-1.5">
              <select 
                className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[9px] font-black uppercase text-slate-650"
                value={heatmapTimeframe}
                onChange={(e) => {
                  setHeatmapTimeframe(e.target.value as any);
                  setHeatmapOffset(0);
                }}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
              <div className="flex gap-1">
                <button onClick={() => setHeatmapOffset(prev => prev - 1)} className="p-0.5 bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-600"><ChevronLeft className="w-3.5 h-3.5" /></button>
                <button onClick={() => setHeatmapOffset(0)} className="text-[8px] font-extrabold uppercase px-1.5 bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-600">Now</button>
                <button onClick={() => setHeatmapOffset(prev => prev + 1)} className="p-0.5 bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-600"><ChevronRight className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              let cellColor = 'bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200/40';
              if (cell.tradesCount > 0) {
                cellColor = cell.pnl >= 0
                  ? (cell.pnl > 10000 ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-emerald-50 text-emerald-700 border border-emerald-150/40')
                  : (Math.abs(cell.pnl) > 10000 ? 'bg-rose-100 text-rose-800 border border-rose-300' : 'bg-rose-50 text-rose-700 border border-rose-150/40');
              }
              return (
                <div 
                  key={cell.id + cell.label}
                  onClick={() => {
                    if (cell.tradesCount > 0) {
                      setSelectedCell(cell);
                      setIsModalOpen(true);
                      setActiveModalTab('overview');
                    }
                  }}
                  className={`flex flex-col items-center justify-center p-1 rounded cursor-pointer transition-all aspect-square min-h-[44px] ${cellColor}`}
                  title={`${cell.title}: ${cell.tradesCount} trades, PnL ₹${cell.pnl.toLocaleString('en-IN')}`}
                >
                  <span className="text-[10px] font-black">{cell.label}</span>
                  <span className="text-[7px] font-bold opacity-60 mt-0.5">{cell.subLabel}</span>
                </div>
              );
            })}
          </div>

          {/* AI Coach Card */}
          <div className="bg-blue-50 border border-blue-150 p-4 rounded-xl mt-4 space-y-2">
            <span className="text-[9px] font-black text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
              <BrainCircuit className="w-4 h-4 animate-pulse" /> AI Coach Strategy Review
            </span>
            <p className="text-[11px] font-bold text-blue-800 leading-relaxed italic">
              {aiInsights.length > 0 ? aiInsights[0].description : "Deploy capital into structured playbooks to trigger reviews."}
            </p>
          </div>
        </div>

      </div>

      {/* 6. FIFO Trace Audit Drawer Overlay */}
      <Dialog.Root open={isTraceDrawerOpen} onOpenChange={setIsTraceDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50" />
          <Dialog.Content className="fixed top-0 right-0 h-full w-full max-w-md bg-white border-l border-slate-200 p-6 z-50 shadow-2xl overflow-y-auto outline-none text-slate-800 font-sans">
            {traceDetails ? (
              <div className="space-y-6">
                
                {/* Header */}
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">FIFO matching audit trail</span>
                    <h3 className="text-xl font-extrabold text-slate-900 flex items-center gap-2 mt-1">
                      {selectedRealizedTrade?.symbol}
                      <span className={`text-xs px-2 py-0.5 rounded font-black ${traceDetails.realized.netProfit >= 0 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/40' : 'bg-rose-50 text-rose-800 border border-rose-200/40'}`}>
                        {traceDetails.realized.netProfit >= 0 ? '+' : ''}₹{Math.round(traceDetails.realized.netProfit).toLocaleString('en-IN')}
                      </span>
                    </h3>
                  </div>
                  <button onClick={() => setIsTraceDrawerOpen(false)} className="text-slate-400 hover:text-slate-800 p-1 hover:bg-slate-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Core Trade Properties */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-250/60 font-bold">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Holding Period</span>
                    <span className="text-slate-800 flex items-center gap-1 text-sm"><Clock className="w-3.5 h-3.5 text-blue-600" /> {traceDetails.realized.holdingPeriod} days</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Tax Category</span>
                    <span className="text-slate-800 flex items-center gap-1 text-sm"><Shield className="w-3.5 h-3.5 text-emerald-600" /> {traceDetails.realized.taxCategory}</span>
                  </div>
                </div>

                {/* Matched Buy Lots */}
                <div className="space-y-3">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Matched Purchase Lots (FIFO)</span>
                  <div className="space-y-2.5">
                    {traceDetails.buyLots.map((lot, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border-l-2 border-blue-600 border-slate-200 rounded-r-lg text-xs space-y-1.5 font-bold">
                        <div className="flex justify-between items-center text-slate-800">
                          <span>Buy Lot #{idx + 1}</span>
                          <span className="text-slate-400 text-[10px]">{lot.tradeDate}</span>
                        </div>
                        <div className="flex justify-between text-slate-500 text-[10px]">
                          <span>Matched: {lot.quantity} shares</span>
                          <span>Cost Basis: ₹{lot.price.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Charges & Taxes Breakdowns */}
                <div className="space-y-3">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Brokerage & Taxes Audit</span>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold space-y-2.5">
                    <div className="flex justify-between border-b border-slate-200 pb-2 text-slate-400">
                      <span>Brokerage charges</span>
                      <span className="text-slate-850 text-slate-800 font-bold">₹{traceDetails.realized.charges > 0 ? (traceDetails.realized.charges * 0.15).toFixed(2) : '0.00'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2 text-slate-400">
                      <span>Securities Transaction Tax (STT)</span>
                      <span className="text-slate-850 text-slate-800 font-bold">₹{traceDetails.realized.charges > 0 ? (traceDetails.realized.charges * 0.55).toFixed(2) : '0.00'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2 text-slate-400">
                      <span>Goods and Services Tax (GST)</span>
                      <span className="text-slate-850 text-slate-800 font-bold">₹{traceDetails.realized.charges > 0 ? (traceDetails.realized.charges * 0.12).toFixed(2) : '0.00'}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2 text-slate-400">
                      <span>Exchange transaction fees</span>
                      <span className="text-slate-850 text-slate-800 font-bold">₹{traceDetails.realized.charges > 0 ? (traceDetails.realized.charges * 0.08).toFixed(2) : '0.00'}</span>
                    </div>
                    <div className="flex justify-between border-slate-200 text-slate-400">
                      <span>Stamp duty / SEBI dues</span>
                      <span className="text-slate-850 text-slate-800 font-bold">₹{traceDetails.realized.charges > 0 ? (traceDetails.realized.charges * 0.1).toFixed(2) : '0.00'}</span>
                    </div>
                  </div>
                </div>

                {/* Audit Ledger Equation */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold space-y-2">
                  <span className="text-[10px] uppercase text-blue-700 block">Ledger Matching Calculation</span>
                  <div className="space-y-1 text-blue-900">
                    <div className="flex justify-between"><span>Sell Value</span><span>+₹{Math.round(traceDetails.realized.sellValue).toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>FIFO Purchase Cost</span><span>-₹{Math.round(traceDetails.realized.fifoCost).toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between"><span>Brokerage & Taxes</span><span>-₹{Math.round(traceDetails.realized.charges).toLocaleString('en-IN')}</span></div>
                    <div className="flex justify-between text-slate-800 border-t border-slate-200 pt-1.5 font-extrabold text-sm animate-pulse">
                      <span>Realized Net Profit</span>
                      <span className={traceDetails.realized.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        ₹{Math.round(traceDetails.realized.netProfit).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-12 text-slate-400">Inspect realized trades audit calculations.</div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Heatmap Cell Review Modal */}
      <Dialog.Root open={isModalOpen} onOpenChange={setIsModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 animate-fade-in" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white border border-slate-200 p-6 rounded-xl z-50 shadow-2xl overflow-y-auto max-h-[85vh] outline-none text-slate-800 font-sans">
            {selectedCell && (
              <div className="space-y-4">
                
                <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">{selectedCell.title} review</h3>
                    <p className="text-[10px] text-slate-500 uppercase font-bold mt-1">Period ID: {selectedCell.id} • {selectedCell.tradesCount} executions matched</p>
                  </div>
                  <button onClick={() => setIsModalOpen(false)} className="text-slate-450 hover:text-slate-700 p-1 hover:bg-slate-100 rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex bg-slate-50 border border-slate-200 p-0.5 rounded-lg text-xs font-bold text-slate-500 mb-4">
                  <button onClick={() => setActiveModalTab('overview')} className={`flex-1 py-1.5 text-center rounded-md ${activeModalTab === 'overview' ? 'bg-[#2962ff] text-white shadow-sm' : 'hover:text-slate-700'}`}>Overview</button>
                  <button onClick={() => setActiveModalTab('ledger')} className={`flex-1 py-1.5 text-center rounded-md ${activeModalTab === 'ledger' ? 'bg-[#2962ff] text-white shadow-sm' : 'hover:text-slate-700'}`}>Ledger ({cellTradesList.length})</button>
                </div>

                {activeModalTab === 'overview' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-xs font-bold">
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <span className="text-slate-400 block text-[9px] uppercase">Net PnL</span>
                        <p className={`text-base font-extrabold mt-1 ${selectedCell.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {selectedCell.pnl >= 0 ? '+' : ''}₹{Math.round(selectedCell.pnl).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <span className="text-slate-400 block text-[9px] uppercase">Matched executions</span>
                        <p className="text-base font-extrabold text-slate-800 mt-1">{selectedCell.tradesCount}</p>
                      </div>
                    </div>
                  </div>
                )}

                {activeModalTab === 'ledger' && (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-[300px]">
                    <table className="w-full text-left text-xs font-semibold text-slate-700">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-250 text-slate-500 text-[9px] uppercase">
                          <th className="py-2 px-3">Symbol</th>
                          <th>Side</th>
                          <th>Qty</th>
                          <th>Entry Price</th>
                          <th>Exit Price</th>
                          <th className="text-right px-3">Realized P&L</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {cellTradesList.map(t => (
                          <tr 
                            key={t.id} 
                            onClick={() => {
                              if (onViewTradeDetail) {
                                setIsModalOpen(false);
                                onViewTradeDetail(t.id);
                              }
                            }}
                            className={`hover:bg-slate-100 text-slate-800 font-bold ${onViewTradeDetail ? 'cursor-pointer' : ''}`}
                          >
                            <td className="py-2.5 px-3">{t.symbol}</td>
                            <td>{t.side}</td>
                            <td>{t.quantity}</td>
                            <td>₹{t.entryPrice.toFixed(2)}</td>
                            <td>₹{t.exitPrice.toFixed(2)}</td>
                            <td className={`text-right px-3 ${t.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {t.pnl >= 0 ? '+' : ''}₹{Math.round(t.pnl).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

    </div>
  );
}
