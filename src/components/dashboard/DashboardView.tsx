'use intelligence';

import React from 'react';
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
  Calendar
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
    ? (closedTrades.filter(t => t.pnl > 0).length / closedTrades.length) * 100 
    : 0;

  const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  
  const winningTrades = closedTrades.filter(t => t.pnl > 0);
  const losingTrades = closedTrades.filter(t => t.pnl < 0);
  
  const avgWinner = winningTrades.length > 0 
    ? winningTrades.reduce((sum, t) => sum + t.pnl, 0) / winningTrades.length 
    : 0;
  const avgLoser = losingTrades.length > 0 
    ? losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl), 0) / losingTrades.length 
    : 0;

  // Profit Factor = Gross Profits / Gross Losses
  const grossProfits = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
  const grossLosses = losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl), 0);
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
      const cumulative = prevPnL + trade.pnl;
      const formattedDate = new Date(trade.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      acc.push({
        date: formattedDate,
        pnl: trade.pnl,
        cumulative: cumulative
      });
      return acc;
    }, []);

  if (chartData.length === 0) {
    chartData.push({ date: 'No trades', pnl: 0, cumulative: 0 });
  }

  // 3. Generate Calendar Heatmap Data (last 30 days)
  const today = new Date();
  const calendarCells = Array.from({ length: 28 }).map((_, index) => {
    const d = new Date();
    d.setDate(today.getDate() - (27 - index));
    const dateStr = d.toISOString().split('T')[0];
    
    // Find trades on this day
    const dayTrades = closedTrades.filter(t => t.date.startsWith(dateStr));
    const dayPnL = dayTrades.reduce((sum, t) => sum + t.pnl, 0);
    
    return {
      date: dateStr,
      pnl: dayPnL,
      tradesCount: dayTrades.length
    };
  });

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
            
            <div className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+{Math.round((totalPnL / activeCapital) * 1000) / 10}% Yield</span>
            </div>
          </div>

          {/* Recharts Area Curve */}
          <div className="h-52 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={9} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={9} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ background: 'rgba(255,255,255,0.9)', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '11px' }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(val: any) => [val !== undefined ? `₹${Number(val).toLocaleString('en-IN')}` : '₹0', 'Capital PnL']}
                />
                <Area type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPnL)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BENTO RIGHT SIDEBAR: QUICK STATS */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between h-40">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Win Rate</span>
              <Percent className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-800">{Math.round(winRate)}%</div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Closed {closedTrades.length} trades</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between h-40">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Profit Factor</span>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-800">{Math.round(profitFactor * 100) / 100}</div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Gross win vs loss ratio</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between h-40">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Expectancy</span>
              <Target className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-800">
                {expectancy >= 0 ? '+' : ''}₹{Math.round(expectancy).toLocaleString('en-IN')}
              </div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Avg profit per trade</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex flex-col justify-between h-40">
            <div className="flex justify-between items-center text-gray-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Active Capital</span>
              <Wallet className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-800">₹{activeCapital.toLocaleString('en-IN')}</div>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">Allocated across brokers</p>
            </div>
          </div>
        </div>
      </div>

      {/* ================== ROW 2: HEATMAP CALENDAR & CAPITAL ALLOC ================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Heatmap calendar */}
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Daily Performance Heatmap (Last 4 Weeks)</h3>
            </div>
            <span className="text-[10px] font-semibold text-gray-400">Green = Profit | Red = Loss</span>
          </div>

          <div className="grid grid-cols-7 gap-2.5">
            {calendarCells.map((cell) => {
              let color = 'bg-gray-100 hover:bg-gray-200/60';
              if (cell.tradesCount > 0) {
                if (cell.pnl > 0) color = 'bg-emerald-500 hover:bg-emerald-600 text-white';
                else if (cell.pnl < 0) color = 'bg-red-500 hover:bg-red-600 text-white';
              }
              return (
                <div 
                  key={cell.date}
                  className={`heatmap-cell flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer ${color}`}
                  title={`${cell.date}: PnL ₹${cell.pnl.toLocaleString('en-IN')} (${cell.tradesCount} trades)`}
                >
                  <span className="text-[10px] font-bold opacity-60">
                    {new Date(cell.date).getDate()}
                  </span>
                  <span className="text-[8px] font-semibold mt-0.5 scale-90 truncate">
                    {cell.tradesCount > 0 ? (cell.pnl > 0 ? 'W' : 'L') : ''}
                  </span>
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
                    <span className="flex items-center gap-1 text-emerald-700">
                      <Sparkles className="w-3.5 h-3.5" />
                      {insight.title}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-500 leading-relaxed truncate">{insight.description}</p>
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
              <tbody className="divide-y divide-gray-100 font-medium">
                {closedTrades.slice(0, 4).map((t) => (
                  <tr key={t.id} className="hover:bg-gray-100/50 transition-colors">
                    <td className="py-2.5">{new Date(t.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</td>
                    <td className="font-bold text-gray-800">{t.symbol}</td>
                    <td>{t.setup}</td>
                    <td>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        t.side === 'BUY' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {t.side}
                      </span>
                    </td>
                    <td>{t.quantity}</td>
                    <td className={`text-right font-bold ${t.pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {t.pnl >= 0 ? '+' : ''}₹{t.pnl.toLocaleString('en-IN')}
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
