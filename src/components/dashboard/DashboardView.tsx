'use intelligence';

import React, { useState } from 'react';
import { 
  TrendingUp, 
  Percent, 
  Activity, 
  Target, 
  AlertTriangle, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  BrainCircuit, 
  Sparkles,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { useStore, getFilteredTrades, getFilteredBrokers } from '@/lib/store';

export default function DashboardView() {
  const store = useStore();
  const { bankAccounts, goals, aiInsights, selectedBrokerId } = store;

  // Filter trades based on selected broker
  const activeTrades = getFilteredTrades(store);
  const filteredBrokers = getFilteredBrokers(store);

  // 1. Calculate Metrics
  const closedTrades = activeTrades.filter(t => t.status === 'CLOSED');
  const winRate = closedTrades.length > 0 
    ? (closedTrades.filter(t => (t.pnl || 0) > 0).length / closedTrades.length) * 100 
    : 0;

  const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  
  const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
  const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0);
  
  const avgWinner = winningTrades.length > 0 
    ? winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) / winningTrades.length 
    : 0;
  const avgLoser = losingTrades.length > 0 
    ? losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0) / losingTrades.length 
    : 0;

  // Profit Factor = Gross Profits / Gross Losses
  const grossProfits = winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const grossLosses = losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0);
  const profitFactor = grossLosses > 0 ? (grossProfits / grossLosses) : grossProfits > 0 ? 99.9 : 0;

  // Expectancy = (Win Rate * Avg Winner) - (Loss Rate * Avg Loser)
  const winRateFrac = winRate / 100;
  const lossRateFrac = 1 - winRateFrac;
  const expectancy = (winRateFrac * avgWinner) - (lossRateFrac * avgLoser);

  // Active Capital across selected brokers
  const activeCapital = filteredBrokers
    .filter(b => selectedBrokerId === 'all' || b.id === selectedBrokerId)
    .reduce((sum, b) => sum + b.currentCapital, 0);

  // 2. Generate Equity Curve data
  const chartData = closedTrades
    .slice()
    .reverse() // chronologically
    .reduce((acc: { date: string; pnl: number; cumulative: number }[], trade) => {
      const prevPnL = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
      const cumulative = prevPnL + (trade.pnl || 0);
      const formattedDate = new Date(trade.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      acc.push({
        date: formattedDate,
        pnl: trade.pnl || 0,
        cumulative: cumulative
      });
      return acc;
    }, []);

  if (chartData.length === 0) {
    chartData.push({ date: 'No trades', pnl: 0, cumulative: 0 });
  }

  // 3. Generate Timeframe Heatmap Data
  const [heatmapTimeframe, setHeatmapTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'>('daily');
  const [heatmapOffset, setHeatmapOffset] = useState<number>(0);

  const getStartOfWeek = (d: Date) => {
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(d);
    start.setDate(diff);
    start.setHours(0,0,0,0);
    return start;
  };

  const calendarCells = React.useMemo(() => {
    switch (heatmapTimeframe) {
      case 'weekly': {
        const currentWeekStart = getStartOfWeek(new Date());
        const baseStart = new Date(currentWeekStart);
        baseStart.setDate(baseStart.getDate() + (heatmapOffset * 12 * 7));
        
        return Array.from({ length: 12 }).map((_, index) => {
          const weekStart = new Date(baseStart);
          weekStart.setDate(baseStart.getDate() - (11 - index) * 7);
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);
          weekEnd.setHours(23, 59, 59, 999);
          
          const weekTrades = closedTrades.filter(t => {
            const tTime = new Date(t.date).getTime();
            return tTime >= weekStart.getTime() && tTime <= weekEnd.getTime();
          });
          const weekPnL = weekTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            label: `W${index + 1}`,
            subLabel: weekStart.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
            title: `Week of ${weekStart.toLocaleDateString('en-IN')} - ${weekEnd.toLocaleDateString('en-IN')}`,
            pnl: weekPnL,
            tradesCount: weekTrades.length
          };
        });
      }
      case 'monthly': {
        const baseMonth = new Date();
        baseMonth.setMonth(baseMonth.getMonth() + (heatmapOffset * 12));
        
        return Array.from({ length: 12 }).map((_, index) => {
          const d = new Date(baseMonth.getFullYear(), baseMonth.getMonth() - (11 - index), 1);
          const monthStart = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
          const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
          
          const monthTrades = closedTrades.filter(t => {
            const tTime = new Date(t.date).getTime();
            return tTime >= monthStart.getTime() && tTime <= monthEnd.getTime();
          });
          const monthPnL = monthTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            label: d.toLocaleDateString('en-IN', { month: 'short' }),
            subLabel: String(d.getFullYear()),
            title: `${d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`,
            pnl: monthPnL,
            tradesCount: monthTrades.length
          };
        });
      }
      case 'quarterly': {
        const baseQuarterDate = new Date();
        const currentQuarter = Math.floor(baseQuarterDate.getMonth() / 3);
        const totalQuarterOffset = currentQuarter + (heatmapOffset * 8);
        
        return Array.from({ length: 8 }).map((_, index) => {
          const targetQIdx = totalQuarterOffset - (7 - index);
          const year = baseQuarterDate.getFullYear() + Math.floor(targetQIdx / 4);
          let q = targetQIdx % 4;
          if (q < 0) q += 4;
          
          const qStartMonth = q * 3;
          const qStart = new Date(year, qStartMonth, 1, 0, 0, 0, 0);
          const qEnd = new Date(year, qStartMonth + 3, 0, 23, 59, 59, 999);
          
          const qTrades = closedTrades.filter(t => {
            const tTime = new Date(t.date).getTime();
            return tTime >= qStart.getTime() && tTime <= qEnd.getTime();
          });
          const qPnL = qTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            label: `Q${q + 1}`,
            subLabel: String(year),
            title: `${year} Q${q + 1} (${qStart.toLocaleDateString('en-IN', { month: 'short' })} - ${qEnd.toLocaleDateString('en-IN', { month: 'short' })})`,
            pnl: qPnL,
            tradesCount: qTrades.length
          };
        });
      }
      case 'yearly': {
        const baseYear = new Date().getFullYear() + (heatmapOffset * 5);
        return Array.from({ length: 5 }).map((_, index) => {
          const year = baseYear - (4 - index);
          const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);
          const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);
          
          const yearTrades = closedTrades.filter(t => {
            const tTime = new Date(t.date).getTime();
            return tTime >= yearStart.getTime() && tTime <= yearEnd.getTime();
          });
          const yearPnL = yearTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            label: String(year),
            subLabel: 'Year',
            title: `${year} Performance`,
            pnl: yearPnL,
            tradesCount: yearTrades.length
          };
        });
      }
      case 'daily':
      default: {
        const today = new Date();
        return Array.from({ length: 28 }).map((_, index) => {
          const d = new Date();
          d.setDate(today.getDate() - (27 - index) + (heatmapOffset * 28));
          const dateStr = d.toISOString().split('T')[0];
          
          const dayTrades = closedTrades.filter(t => t.date.startsWith(dateStr));
          const dayPnL = dayTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          
          return {
            label: String(d.getDate()),
            subLabel: d.toLocaleDateString('en-IN', { month: 'short' }),
            title: `${d.toLocaleDateString('en-IN')}`,
            pnl: dayPnL,
            tradesCount: dayTrades.length
          };
        });
      }
    }
  }, [closedTrades, heatmapTimeframe, heatmapOffset]);

  const getGridColsClass = () => {
    switch (heatmapTimeframe) {
      case 'daily': return 'grid-cols-7';
      case 'weekly':
      case 'monthly': return 'grid-cols-4 md:grid-cols-6 lg:grid-cols-12';
      case 'quarterly': return 'grid-cols-4 lg:grid-cols-8';
      case 'yearly': return 'grid-cols-5';
      default: return 'grid-cols-7';
    }
  };

  const getCellColor = (cell: any) => {
    if (cell.tradesCount === 0) {
      return 'bg-gray-100 text-gray-400 hover:bg-gray-200/60 border border-gray-200/40';
    }
    if (cell.pnl === 0) {
      return 'bg-blue-50 hover:bg-blue-100 text-blue-750 border border-blue-200 shadow-xs font-semibold';
    }
    if (cell.pnl > 0) {
      return cell.pnl > 20000 
        ? 'bg-emerald-700 hover:bg-emerald-800 text-emerald-50 border border-emerald-850/20 shadow-sm shadow-emerald-700/5 font-extrabold'
        : 'bg-emerald-400 hover:bg-emerald-500 text-emerald-950 border border-emerald-500/20 font-bold';
    } else {
      return Math.abs(cell.pnl) > 20000
        ? 'bg-red-700 hover:bg-red-800 text-red-50 border border-red-850/20 shadow-sm shadow-red-700/5 font-extrabold'
        : 'bg-red-400 hover:bg-red-500 text-red-950 border border-red-500/20 font-bold';
    }
  };

  return (
    <div className="space-y-6">
      {/* ================== HERO CAPITAL CARD (BENTO TOP) ================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6 flex flex-col justify-between h-[360px]">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Performance Curve</span>
              <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">
                {totalPnL >= 0 ? '+' : ''}₹{totalPnL.toLocaleString('en-IN')}
              </h2>
              <span className="text-xs font-semibold text-gray-400 mt-1 block">Cumulative Net Profit</span>
            </div>
            
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200/40 text-[10px] font-black uppercase">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{winRate.toFixed(1)}% Win Rate</span>
            </div>
          </div>

          <div className="h-[210px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="#9ca3af" tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9 }} stroke="#9ca3af" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e5e7eb', fontSize: '11px', fontWeight: 'bold' }}
                  formatter={(value: any) => [`₹${parseFloat(value).toLocaleString('en-IN')}`, 'Profit']}
                />
                <Area type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPnL)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bento Stats Stack */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Profit Factor</span>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-800">{profitFactor.toFixed(2)}</div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Gross Profit / Gross Loss</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Avg Winner</span>
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-emerald-600">₹{Math.round(avgWinner).toLocaleString('en-IN')}</div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Average winning trade</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Avg Loser</span>
              <ArrowDownRight className="w-4 h-4 text-red-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-red-600">-₹{Math.round(avgLoser).toLocaleString('en-IN')}</div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Average losing trade</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Expectancy</span>
              <BrainCircuit className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-800">
                {expectancy >= 0 ? '+' : ''}₹{Math.round(expectancy).toLocaleString('en-IN')}
              </div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Average net return per trade</p>
            </div>
          </div>

          <div className="col-span-2 bg-emerald-600 text-white rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-center text-emerald-100">
              <span className="text-[10px] font-bold uppercase tracking-wider">Active Capital</span>
              <Wallet className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-white">₹{activeCapital.toLocaleString('en-IN')}</div>
              <p className="text-[10px] text-emerald-100 mt-1 font-semibold">Allocated across brokers</p>
            </div>
          </div>
        </div>
      </div>

      {/* ================== ROW 2: HEATMAP CALENDAR & GOAL CHECKLIST ================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Heatmap calendar */}
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b border-gray-200/50 pb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600 animate-pulse" />
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Performance Heatmap</h3>
            </div>
            
            <div className="flex items-center flex-wrap gap-2">
              {/* Timeframe selector */}
              <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 text-[10px] font-bold">
                {(['daily', 'weekly', 'monthly', 'quarterly', 'yearly'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => {
                      setHeatmapTimeframe(tf);
                      setHeatmapOffset(0);
                    }}
                    className={`px-2.5 py-1 rounded-md transition-all uppercase ${
                      heatmapTimeframe === tf ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setHeatmapOffset(prev => prev - 1)}
                  className="p-1 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-all shadow-xs"
                  title="Shift backward"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setHeatmapOffset(0)}
                  className="px-2 py-1 text-[9px] font-extrabold rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 transition-all shadow-xs"
                >
                  Reset
                </button>
                <button
                  onClick={() => setHeatmapOffset(prev => prev + 1)}
                  className="p-1 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-all shadow-xs"
                  title="Shift forward"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className={`grid ${getGridColsClass()} gap-3`}>
            {calendarCells.map((cell) => {
              const colorClass = getCellColor(cell);
              return (
                <div 
                  key={cell.title + cell.label}
                  className={`heatmap-cell flex flex-col items-center justify-center p-2 rounded-xl cursor-pointer transition-all aspect-square min-h-[58px] ${colorClass}`}
                  title={`${cell.title}: PnL ₹${cell.pnl.toLocaleString('en-IN')} (${cell.tradesCount} trades)`}
                >
                  <span className="text-[11px] font-black leading-none">
                    {cell.label}
                  </span>
                  <span className="text-[8px] font-extrabold opacity-60 mt-1 uppercase leading-none tracking-wide text-center">
                    {cell.subLabel}
                  </span>
                  {cell.tradesCount > 0 && (
                    <span className="text-[8px] font-black mt-1 leading-none">
                      {cell.pnl === 0 
                        ? '₹0' 
                        : (cell.pnl > 0 
                            ? `+₹${Math.abs(cell.pnl) >= 1000 ? `${Math.round(cell.pnl/1000)}k` : cell.pnl}` 
                            : `-₹${Math.abs(cell.pnl) >= 1000 ? `${Math.round(Math.abs(cell.pnl)/1000)}k` : Math.abs(cell.pnl)}`
                          )
                      }
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Goal progress widget */}
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-600" />
              Goal Target Checklist
            </h3>
            
            <div className="space-y-4">
              {goals.slice(0, 3).map((g) => {
                const percent = Math.min(Math.round((g.currentValue / g.targetValue) * 100), 100);
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-gray-700">
                      <span>{g.title}</span>
                      <span className="font-bold text-gray-900">{percent}%</span>
                    </div>
                    <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                      <div 
                        style={{ width: `${percent}%` }} 
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200/40 text-center mt-4">
            <span className="text-[10px] font-bold text-emerald-800 uppercase flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Consistency index at 85% this month
            </span>
          </div>
        </div>
      </div>

      {/* ================== ROW 3: AI COACH WIDGET & RECENT ACTIVITY ================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* AI Insight widget */}
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 flex flex-col justify-between col-span-1">
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-emerald-600" />
              AI Coach Insights
            </h3>
            
            <div className="space-y-4">
              {aiInsights.slice(0, 2).map((insight) => (
                <div key={insight.id} className="p-3 bg-white border border-gray-200/80 rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-gray-800">
                    <span className="flex items-center gap-1 text-emerald-700 font-extrabold">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      {insight.title}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-500 leading-relaxed font-semibold">{insight.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center mt-4">
            <span className="text-[10px] font-bold text-gray-400">Insights update daily based on rules audit.</span>
          </div>
        </div>

        {/* Recent activity log */}
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4">Recent Closed Positions</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-600">
              <thead>
                <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[9px] font-bold">
                  <th className="py-2">Date</th>
                  <th>Symbol</th>
                  <th>Setup</th>
                  <th>Side</th>
                  <th>Quantity</th>
                  <th className="text-right">PnL (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {closedTrades.slice(0, 4).map((t) => (
                  <tr key={t.id} className="hover:bg-gray-100/50 transition-colors">
                    <td className="py-3 text-gray-400">{new Date(t.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</td>
                    <td className="font-extrabold text-gray-800">{t.symbol}</td>
                    <td>{t.setup}</td>
                    <td>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        t.side === 'BUY' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                      }`}>
                        {t.side}
                      </span>
                    </td>
                    <td className="font-bold">{t.quantity}</td>
                    <td className={`text-right font-bold ${t.pnl !== null ? (t.pnl >= 0 ? 'text-emerald-600' : 'text-red-600') : ''}`}>
                      {t.pnl !== null ? `${t.pnl >= 0 ? '+' : ''}₹${t.pnl.toLocaleString('en-IN')}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
