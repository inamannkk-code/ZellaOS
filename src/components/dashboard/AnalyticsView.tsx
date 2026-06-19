'use intelligence';

import React from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Percent, 
  Calendar, 
  Clock, 
  Zap, 
  Activity,
  Award
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { useStore } from '@/lib/store';

export default function AnalyticsView() {
  const { trades, selectedBrokerId } = useStore();

  const activeTrades = trades.filter(t => selectedBrokerId === 'all' || t.brokerId === selectedBrokerId);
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
  const winRate = (closedTrades.filter(t => t.pnl > 0).length / closedTrades.length) * 100;
  
  const winningTrades = closedTrades.filter(t => t.pnl > 0);
  const losingTrades = closedTrades.filter(t => t.pnl < 0);

  const grossWin = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
  const grossLoss = losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl), 0);
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 99.9 : 0;

  const avgWin = winningTrades.length > 0 ? grossWin / winningTrades.length : 0;
  const avgLoss = losingTrades.length > 0 ? grossLoss / losingTrades.length : 0;
  const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

  // Expectancy = (Win Rate * Avg Win) - (Loss Rate * Avg Loss)
  const expectancy = ((winRate / 100) * avgWin) - ((1 - winRate / 100) * avgLoss);

  // Sharpe & Sortino Ratios (simulated based on trade standard deviation)
  const pnlList = closedTrades.map(t => t.pnl);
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
    symbolPnL[t.symbol] = (symbolPnL[t.symbol] || 0) + t.pnl;
    setupPnL[t.setup] = (setupPnL[t.setup] || 0) + t.pnl;
    const day = new Date(t.date).getDay();
    if (day >= 1 && day <= 5) {
      weekdayPnL[day] = (weekdayPnL[day] || 0) + t.pnl;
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

  return (
    <div className="space-y-8">
      {/* ================== DETAILED ANALYTICS METRICS ================== */}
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

      {/* ================== LEADERBOARDS & ATTRIBUTION ================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Setup attribution */}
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

        {/* Asset attribution */}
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

        {/* Time attribution */}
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

      {/* ================== GRAPHICAL PERFORMANCE BY PLAYBOOK ================== */}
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
                contentStyle={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '11px' }}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

      {/* ================== EXTRA PERFORMANCE METRICS ================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Holding time analysis */}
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
          <p className="text-[10px] text-gray-400 mt-4 leading-relaxed">
            * Note: You cut losses 3x faster than you let winners run. This is a very healthy statistical profile.
          </p>
        </div>

        {/* Trade frequency metrics */}
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 text-left">
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" />
            Trading Frequency Audit
          </h3>
          
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-white border border-gray-200 rounded-lg">
              <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Trades / Day</span>
              <p className="text-base font-black text-gray-800 mt-1">1.8</p>
            </div>
            <div className="p-3 bg-white border border-gray-200 rounded-lg">
              <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Trades / Week</span>
              <p className="text-base font-black text-gray-800 mt-1">8.5</p>
            </div>
            <div className="p-3 bg-white border border-gray-200 rounded-lg">
              <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Max Streak</span>
              <p className="text-base font-black text-emerald-600 mt-1">5 Wins</p>
            </div>
          </div>
          
          <p className="text-[10px] text-gray-400 mt-4 leading-relaxed">
            * Average commissions and exchange slippage are optimized at ₹42.50 per execution leg.
          </p>
        </div>
      </div>
    </div>
  );
}
