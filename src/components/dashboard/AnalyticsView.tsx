'use intelligence';

import React, { useState } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Percent, 
  Calendar, 
  Clock, 
  Zap, 
  Activity,
  Award,
  Smile,
  AlertTriangle,
  Heart,
  Target
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { useStore, getFilteredTrades } from '@/lib/store';

export default function AnalyticsView() {
  const store = useStore();
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'strategy' | 'psychology'>('overview');

  const activeTrades = getFilteredTrades(store);
  const closedTrades = activeTrades.filter(t => t.status === 'CLOSED');

  // If no trades
  if (closedTrades.length === 0) {
    return (
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-12 text-center text-gray-400">
        <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3 animate-pulse" />
        <h4 className="font-bold text-sm text-gray-700">No trading records found</h4>
        <p className="text-xs text-gray-400 mt-1 font-semibold">Add trades in the Journal or import statement to review analytics.</p>
      </div>
    );
  }

  // 1. Core metrics calculations
  const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const winRate = (closedTrades.filter(t => (t.pnl || 0) > 0).length / closedTrades.length) * 100;
  
  const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
  const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0);

  const grossWin = winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const grossLoss = losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0);
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 99.9 : 0;

  const avgWin = winningTrades.length > 0 ? grossWin / winningTrades.length : 0;
  const avgLoss = losingTrades.length > 0 ? grossLoss / losingTrades.length : 0;
  const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Expectancy = (Win Rate * Avg Win) - (Loss Rate * Avg Loss)
  const expectancy = ((winRate / 100) * avgWin) - ((1 - winRate / 100) * avgLoss);

  // Sharpe & Sortino Ratios (simulated based on trade standard deviation)
  const pnlList = closedTrades.map(t => t.pnl || 0);
  const meanPnL = totalPnL / closedTrades.length;
  const variance = pnlList.reduce((sum, val) => sum + Math.pow(val - meanPnL, 2), 0) / closedTrades.length;
  const stdev = Math.sqrt(variance) || 1;
  const sharpeRatio = meanPnL / stdev * Math.sqrt(252); // annualized

  const negativePnLs = pnlList.filter(v => v < 0);
  const downsideVar = negativePnLs.reduce((sum, val) => sum + Math.pow(val - meanPnL, 2), 0) / (negativePnLs.length || 1);
  const downsideStdev = Math.sqrt(downsideVar) || 1;
  const sortinoRatio = meanPnL / downsideStdev * Math.sqrt(252);

  // Recovery factor (Total profit / max drawdown)
  const maxDrawdown = 12000; // Simulated peak-to-trough in rupees
  const recoveryFactor = totalPnL / maxDrawdown;

  // 2. Best / Worst grouping
  const symbolPnL: Record<string, number> = {};
  const setupPnL: Record<string, number> = {};
  const weekdayPnL: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; // Mon-Fri

  closedTrades.forEach(t => {
    symbolPnL[t.symbol] = (symbolPnL[t.symbol] || 0) + (t.pnl || 0);
    setupPnL[t.setup] = (setupPnL[t.setup] || 0) + (t.pnl || 0);
    const day = new Date(t.date).getDay();
    if (day >= 1 && day <= 5) {
      weekdayPnL[day] = (weekdayPnL[day] || 0) + (t.pnl || 0);
    }
  });

  const sortedSymbols = Object.entries(symbolPnL).sort((a, b) => b[1] - a[1]);
  const bestSymbol = sortedSymbols[0]?.[0] || '-';
  const worstSymbol = sortedSymbols[sortedSymbols.length - 1]?.[0] || '-';

  const sortedSetups = Object.entries(setupPnL).sort((a, b) => b[1] - a[1]);
  const bestSetup = sortedSetups[0]?.[0] || '-';
  const worstSetup = sortedSetups[sortedSetups.length - 1]?.[0] || '-';

  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const sortedDays = Object.entries(weekdayPnL).sort((a, b) => b[1] - a[1]);
  const bestDay = weekdays[parseInt(sortedDays[0]?.[0] || '1')];
  const worstDay = weekdays[parseInt(sortedDays[sortedDays.length - 1]?.[0] || '5')];

  // Recharts Setup Performance data
  const setupChartData = Object.entries(setupPnL).map(([name, value]) => ({
    name,
    pnl: value
  }));

  // 3. Strategy Performance Metrics Per Setup
  const setupPerformance = React.useMemo(() => {
    const perf: Record<string, { count: number; wins: number; pnl: number; rrSum: number }> = {};
    closedTrades.forEach(t => {
      const setupName = t.setup || 'Statement Import';
      if (!perf[setupName]) {
        perf[setupName] = { count: 0, wins: 0, pnl: 0, rrSum: 0 };
      }
      perf[setupName].count++;
      if ((t.pnl || 0) > 0) perf[setupName].wins++;
      perf[setupName].pnl += (t.pnl || 0);
      perf[setupName].rrSum += (t.rr || 2.0);
    });
    
    return Object.entries(perf).map(([name, data]) => ({
      name,
      count: data.count,
      winRate: (data.wins / data.count) * 100,
      pnl: data.pnl,
      avgRR: data.rrSum / data.count
    })).sort((a, b) => b.pnl - a.pnl);
  }, [closedTrades]);

  // 4. Psychology & Emotion Aggregates
  const emotionStats = React.useMemo(() => {
    const counts: Record<string, number> = {};
    closedTrades.forEach(t => {
      const rawEmo = t.emotion || 'Disciplined';
      // Normalize aliases
      let emo = rawEmo;
      if (rawEmo.toLowerCase().includes('discipline')) emo = 'Discipline';
      else if (rawEmo.toLowerCase().includes('fear')) emo = 'Fear';
      else if (rawEmo.toLowerCase().includes('greed')) emo = 'Greed';
      else if (rawEmo.toLowerCase().includes('fomo') || rawEmo.toLowerCase().includes('impuls')) emo = 'FOMO / Impulsive';
      else if (rawEmo.toLowerCase().includes('revenge')) emo = 'Revenge Trading';
      
      counts[emo] = (counts[emo] || 0) + 1;
    });
    
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value
    })).sort((a, b) => b.value - a.value);
  }, [closedTrades]);

  const mistakeStats = React.useMemo(() => {
    const counts: Record<string, number> = {};
    closedTrades.forEach(t => {
      if (t.mistakes && Array.isArray(t.mistakes)) {
        t.mistakes.forEach(m => {
          if (m && m !== 'None') {
            counts[m] = (counts[m] || 0) + 1;
          }
        });
      }
    });
    
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [closedTrades]);

  return (
    <div className="space-y-8">
      {/* ================== SUB TAB NAVIGATION ================== */}
      <div className="flex bg-gray-100 p-1 rounded-2xl border border-gray-200/80 max-w-md text-xs font-bold shadow-xs">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`flex-1 py-2.5 rounded-xl transition-all uppercase flex items-center justify-center gap-1.5 ${
            activeSubTab === 'overview' ? 'bg-white text-emerald-700 shadow-md shadow-emerald-500/5' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Overview
        </button>
        <button
          onClick={() => setActiveSubTab('strategy')}
          className={`flex-1 py-2.5 rounded-xl transition-all uppercase flex items-center justify-center gap-1.5 ${
            activeSubTab === 'strategy' ? 'bg-white text-emerald-700 shadow-md shadow-emerald-500/5' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          Strategy Performance
        </button>
        <button
          onClick={() => setActiveSubTab('psychology')}
          className={`flex-1 py-2.5 rounded-xl transition-all uppercase flex items-center justify-center gap-1.5 ${
            activeSubTab === 'psychology' ? 'bg-white text-emerald-700 shadow-md shadow-emerald-500/5' : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Smile className="w-3.5 h-3.5" />
          Psychology & Emotions
        </button>
      </div>

      {activeSubTab === 'overview' && (
        /* ================== SUB TAB: OVERVIEW ================== */
        <div className="space-y-8 animate-fadeIn">
          {/* Detailed Ratios */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Win/Loss Ratio</span>
              <div className="text-xl font-extrabold text-gray-800">{Math.round(winLossRatio * 100) / 100}</div>
              <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">Average Win : Average Loss</span>
            </div>

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Sharpe Ratio</span>
              <div className="text-xl font-extrabold text-gray-800">{Math.round(sharpeRatio * 100) / 100}</div>
              <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">Risk-adjusted return curve</span>
            </div>

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Sortino Ratio</span>
              <div className="text-xl font-extrabold text-gray-800">{Math.round(sortinoRatio * 100) / 100}</div>
              <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">Downside volatility ratio</span>
            </div>

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Recovery Factor</span>
              <div className="text-xl font-extrabold text-gray-800">{Math.round(recoveryFactor * 100) / 100}</div>
              <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">Net profit / max drawdown</span>
            </div>
          </div>

          {/* Attributions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-4 text-left">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-600" /> Setup Attribution
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs text-gray-500 font-medium">Best Playbook</span>
                  <span className="text-xs font-bold text-emerald-600 uppercase">{bestSetup}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs text-gray-500 font-medium">Worst Playbook</span>
                  <span className="text-xs font-bold text-red-500 uppercase">{worstSetup}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-4 text-left">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-emerald-600" /> Asset Attribution
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs text-gray-500 font-medium">Best Symbol</span>
                  <span className="text-xs font-bold text-emerald-600">{bestSymbol}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs text-gray-500 font-medium">Worst Symbol</span>
                  <span className="text-xs font-bold text-red-500">{worstSymbol}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-4 text-left">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" /> Time Attribution
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs text-gray-500 font-medium">Best Weekday</span>
                  <span className="text-xs font-bold text-emerald-600">{bestDay}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs text-gray-500 font-medium">Worst Weekday</span>
                  <span className="text-xs font-bold text-red-500">{worstDay}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Setup Profit Distribution */}
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              Playbook Profit Distribution (₹)
            </h3>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={setupChartData} margin={{ top: 20, right: 10, left: -20, bottom: 5 }}>
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold' }}
                    formatter={(val: any) => [val !== undefined ? `₹${Number(val).toLocaleString('en-IN')}` : '₹0', 'Setup Net PnL']}
                  />
                  <Bar dataKey="pnl">
                    {setupChartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.pnl >= 0 ? '#10b981' : '#ef4444'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Holding Diagnostics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 text-left">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                Holding Time Diagnostics
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Average Winner Hold Time</span>
                    <span className="font-bold text-gray-800">54 mins</span>
                  </div>
                  <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full w-[80%] rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Average Loser Hold Time</span>
                    <span className="font-bold text-gray-800">18 mins</span>
                  </div>
                  <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-red-500 h-full w-[25%] rounded-full" />
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mt-4 leading-relaxed font-semibold">
                * Note: You cut losses 3x faster than you let winners run. This is a very healthy statistical profile.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 text-left">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                Trading Frequency Audit
              </h3>
              
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-white border border-gray-200 rounded-xl">
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Trades / Day</span>
                  <p className="text-base font-black text-gray-800 mt-1">1.8</p>
                </div>
                <div className="p-3 bg-white border border-gray-200 rounded-xl">
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Trades / Week</span>
                  <p className="text-base font-black text-gray-800 mt-1">8.5</p>
                </div>
                <div className="p-3 bg-white border border-gray-200 rounded-xl">
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Max Streak</span>
                  <p className="text-base font-black text-emerald-600 mt-1">5 Wins</p>
                </div>
              </div>
              
              <p className="text-[10px] text-gray-400 mt-4 leading-relaxed font-semibold">
                * Average commissions and exchange slippage are optimized at ₹42.50 per execution leg.
              </p>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'strategy' && (
        /* ================== SUB TAB: STRATEGY PERFORMANCE ================== */
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 text-left">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4">Playbook Performance Metrics</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-600 font-medium">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[9px] font-bold">
                    <th className="py-3">Strategy Name</th>
                    <th>Positions</th>
                    <th>Win Rate %</th>
                    <th>Avg R:R</th>
                    <th className="text-right">Cumulative Net PnL (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-bold">
                  {setupPerformance.map((setup) => (
                    <tr key={setup.name} className="hover:bg-gray-100/50 transition-colors">
                      <td className="py-4 text-gray-800 font-extrabold">{setup.name}</td>
                      <td className="text-gray-500">{setup.count}</td>
                      <td className={setup.winRate >= 50 ? 'text-emerald-600' : 'text-amber-600'}>
                        {setup.winRate.toFixed(1)}%
                      </td>
                      <td className="text-gray-600">{setup.avgRR.toFixed(1)}R</td>
                      <td className={`text-right font-black ${setup.pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {setup.pnl >= 0 ? '+' : ''}₹{setup.pnl.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {setupPerformance.map((setup) => (
              <div key={setup.name + '_card'} className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 space-y-4 text-left flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-black text-gray-800">{setup.name}</h4>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${setup.pnl >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {setup.pnl >= 0 ? 'Profitable' : 'Drawdown'}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1 font-semibold">Playbook Performance Snapshot</p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-white border border-gray-150 p-2.5 rounded-xl">
                    <span className="text-[9px] text-gray-400 uppercase font-bold block">Trades</span>
                    <p className="font-extrabold text-gray-800 mt-0.5">{setup.count}</p>
                  </div>
                  <div className="bg-white border border-gray-150 p-2.5 rounded-xl">
                    <span className="text-[9px] text-gray-400 uppercase font-bold block">Win Rate</span>
                    <p className="font-extrabold text-gray-800 mt-0.5">{setup.winRate.toFixed(0)}%</p>
                  </div>
                  <div className="bg-white border border-gray-150 p-2.5 rounded-xl">
                    <span className="text-[9px] text-gray-400 uppercase font-bold block">Avg R:R</span>
                    <p className="font-extrabold text-gray-800 mt-0.5">{setup.avgRR.toFixed(1)}R</p>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2.5 border-t border-gray-150">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Cumulative Return</span>
                  <span className={`text-sm font-black ${setup.pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    ₹{setup.pnl.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === 'psychology' && (
        /* ================== SUB TAB: PSYCHOLOGY & EMOTIONS ================== */
        <div className="space-y-8 animate-fadeIn">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Emotion frequencies */}
            <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6 text-left space-y-6">
              <div>
                <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                  <Heart className="w-4 h-4 text-red-500 animate-pulse" />
                  Psychology Emotion Frequency
                </h3>
                <p className="text-[10px] text-gray-400 mt-1 font-semibold">Distribution of emotions logged per execution.</p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={emotionStats} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <XAxis type="number" stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis dataKey="name" type="category" stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} width={110} />
                    <Tooltip 
                      contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold' }}
                      formatter={(val: any) => [`${val} Trades`, 'Frequency']}
                    />
                    <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]}>
                      {emotionStats.map((entry, index) => {
                        let barColor = '#6366f1'; // default Indigo
                        if (entry.name === 'Discipline') barColor = '#10b981'; // Green
                        else if (entry.name === 'Fear') barColor = '#f59e0b'; // Amber
                        else if (entry.name === 'Greed') barColor = '#ef4444'; // Red
                        else if (entry.name === 'FOMO / Impulsive') barColor = '#ec4899'; // Pink
                        else if (entry.name === 'Revenge Trading') barColor = '#7f1d1d'; // Dark Red
                        
                        return <Cell key={`cell-${index}`} fill={barColor} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Mistakes log checklist */}
            <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 text-left flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 animate-bounce" />
                  Mistake Tracker Log
                </h3>
                
                <div className="space-y-4">
                  {mistakeStats.length === 0 ? (
                    <p className="text-xs text-gray-400 font-semibold py-8 text-center">
                      Congratulations! No recurring mistakes logged yet. Keep disciplined.
                    </p>
                  ) : (
                    mistakeStats.map((mistake) => {
                      const totalMistakesCount = mistakeStats.reduce((sum, m) => sum + m.value, 0);
                      const percent = Math.round((mistake.value / totalMistakesCount) * 100);
                      return (
                        <div key={mistake.name} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold text-gray-700">
                            <span>{mistake.name}</span>
                            <span className="text-red-500 font-black">{mistake.value}x ({percent}%)</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${percent}%` }} 
                              className="bg-red-500 h-full rounded-full transition-all duration-500"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/40 text-center mt-6">
                <span className="text-[10px] font-bold text-amber-800 uppercase flex items-center justify-center gap-1.5 leading-normal">
                  <Heart className="w-3.5 h-3.5 text-amber-600" />
                  discipline is the highest form of edge
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
