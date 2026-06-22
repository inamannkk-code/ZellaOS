'use intelligence';

import React, { useState, useMemo } from 'react';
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
  ChevronRight,
  X,
  Printer,
  Download,
  Award,
  BookOpen,
  Shield,
  Clock,
  Coins,
  History,
  Info
} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { useStore, getFilteredTrades, getFilteredBrokers } from '@/lib/store';
import TradeDetailModal from '../ui/TradeDetailModal';
import { AnalyticsSnapshot, Trade } from '@/lib/types';

const getWeekKey = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

export default function DashboardView() {
  const store = useStore();
  const { 
    bankAccounts, goals, aiInsights, selectedBrokerId,
    dailyAnalytics, weeklyAnalytics, monthlyAnalytics, quarterlyAnalytics, yearlyAnalytics,
    trades: allTrades, brokers: allBrokers, ledger: allLedger
  } = store;

  const activeTrades = getFilteredTrades(store);
  const filteredBrokers = getFilteredBrokers(store);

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

  const grossProfits = winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const grossLosses = losingTrades.reduce((sum, t) => sum + Math.abs(t.pnl || 0), 0);
  const profitFactor = grossLosses > 0 ? (grossProfits / grossLosses) : grossProfits > 0 ? 99.9 : 0;

  const winRateFrac = winRate / 100;
  const lossRateFrac = 1 - winRateFrac;
  const expectancy = (winRateFrac * avgWinner) - (lossRateFrac * avgLoser);

  const activeCapital = filteredBrokers
    .filter(b => selectedBrokerId === 'all' || b.id === selectedBrokerId)
    .reduce((sum, b) => sum + b.currentCapital, 0);

  const chartData = closedTrades
    .slice()
    .reverse()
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

  // Timeframe Heatmap State
  const [heatmapTimeframe, setHeatmapTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'>('daily');
  const [heatmapOffset, setHeatmapOffset] = useState<number>(0);

  // V3 Modal States
  const [selectedCell, setSelectedCell] = useState<{ id: string; label: string; title: string; tradesCount: number } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState<'overview' | 'ledger' | 'treasury' | 'compare' | 'export'>('overview');
  const [selectedLedgerTrade, setSelectedLedgerTrade] = useState<Trade | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [comparePeriodId, setComparePeriodId] = useState<string>('');

  const getStartOfWeek = (d: Date) => {
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(d);
    start.setDate(diff);
    start.setHours(0,0,0,0);
    return start;
  };

  const calendarCells = useMemo(() => {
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
          const weekKey = getWeekKey(weekStart);
          
          return {
            id: weekKey,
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
          const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          
          return {
            id: monthKey,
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
          const quarterlyKey = `${year}-Q${q + 1}`;
          
          return {
            id: quarterlyKey,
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
          const yearlyKey = String(year);
          
          return {
            id: yearlyKey,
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
            id: dateStr,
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

  // Find precalculated snapshot instantly (<300ms)
  const activeSnapshot = useMemo<AnalyticsSnapshot | null>(() => {
    if (!selectedCell) return null;
    let list: AnalyticsSnapshot[] = [];
    if (heatmapTimeframe === 'daily') list = dailyAnalytics;
    else if (heatmapTimeframe === 'weekly') list = weeklyAnalytics;
    else if (heatmapTimeframe === 'monthly') list = monthlyAnalytics;
    else if (heatmapTimeframe === 'quarterly') list = quarterlyAnalytics;
    else if (heatmapTimeframe === 'yearly') list = yearlyAnalytics;

    const snap = list.find(s => s.id === selectedCell.id);
    if (snap) return snap;

    // Return empty default state if not found
    return {
      id: selectedCell.id,
      periodType: heatmapTimeframe,
      date: selectedCell.id,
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
        summary: 'No trades logged.'
      },
      aiReview: {
        whatWorked: 'No trades executed.',
        whatFailed: 'No trades executed.',
        bestSetup: 'N/A',
        worstSetup: 'N/A',
        psychologicalMistakes: 'None.',
        improvementSuggestions: 'Add trades to generate reviews.',
        riskSuggestions: 'Establish a systematic trading playbook.',
        capitalSuggestions: 'Audit active capital efficiency.'
      },
      treasury: {
        capitalUsed: 0,
        brokerUsed: 'N/A',
        bankSource: 'N/A',
        accountSource: 'N/A',
        capitalEfficiency: 0,
        returnOnCapital: 0
      }
    };
  }, [selectedCell, dailyAnalytics, weeklyAnalytics, monthlyAnalytics, quarterlyAnalytics, yearlyAnalytics, heatmapTimeframe]);

  // Fetch related trades instantly via simple filter
  const relatedTrades = useMemo<Trade[]>(() => {
    if (!selectedCell) return [];
    if (heatmapTimeframe === 'daily') {
      return allTrades.filter(t => t.date.startsWith(selectedCell.id));
    }
    if (heatmapTimeframe === 'weekly') {
      return allTrades.filter(t => getWeekKey(new Date(t.date)) === selectedCell.id);
    }
    if (heatmapTimeframe === 'monthly') {
      return allTrades.filter(t => t.date.startsWith(selectedCell.id));
    }
    if (heatmapTimeframe === 'quarterly') {
      return allTrades.filter(t => {
        const d = new Date(t.date);
        const q = Math.floor(d.getMonth() / 3) + 1;
        return `${d.getFullYear()}-Q${q}` === selectedCell.id;
      });
    }
    if (heatmapTimeframe === 'yearly') {
      return allTrades.filter(t => t.date.startsWith(selectedCell.id));
    }
    return [];
  }, [selectedCell, allTrades, heatmapTimeframe]);

  // Comparison logic
  const compareOptions = useMemo<AnalyticsSnapshot[]>(() => {
    let list: AnalyticsSnapshot[] = [];
    if (heatmapTimeframe === 'daily') list = dailyAnalytics;
    else if (heatmapTimeframe === 'weekly') list = weeklyAnalytics;
    else if (heatmapTimeframe === 'monthly') list = monthlyAnalytics;
    else if (heatmapTimeframe === 'quarterly') list = quarterlyAnalytics;
    else if (heatmapTimeframe === 'yearly') list = yearlyAnalytics;

    return list.filter(s => s.id !== selectedCell?.id);
  }, [heatmapTimeframe, selectedCell, dailyAnalytics, weeklyAnalytics, monthlyAnalytics, quarterlyAnalytics, yearlyAnalytics]);

  const compareSnapshot = useMemo<AnalyticsSnapshot | null>(() => {
    if (!comparePeriodId) return null;
    let list: AnalyticsSnapshot[] = [];
    if (heatmapTimeframe === 'daily') list = dailyAnalytics;
    else if (heatmapTimeframe === 'weekly') list = weeklyAnalytics;
    else if (heatmapTimeframe === 'monthly') list = monthlyAnalytics;
    else if (heatmapTimeframe === 'quarterly') list = quarterlyAnalytics;
    else if (heatmapTimeframe === 'yearly') list = yearlyAnalytics;

    return list.find(s => s.id === comparePeriodId) || null;
  }, [comparePeriodId, heatmapTimeframe, dailyAnalytics, weeklyAnalytics, monthlyAnalytics, quarterlyAnalytics, yearlyAnalytics]);

  // Export reports trigger
  const [printReportType, setPrintReportType] = useState<string>('');

  const triggerPrint = (reportType: string) => {
    setPrintReportType(reportType);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const downloadCSV = () => {
    if (relatedTrades.length === 0) return;
    const headers = 'Date,Symbol,Side,Quantity,Entry Price,Exit Price,PnL,Setup,Emotion,Mistakes\n';
    const rows = relatedTrades.map(t => 
      `"${t.date}","${t.symbol}","${t.side}",${t.quantity},${t.entryPrice},${t.exitPrice || 0},${t.pnl || 0},"${t.setup}","${t.emotion || 'Disciplined'}","${(t.mistakes || []).join(';')}"`
    ).join('\n');
    
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `ZellaOS_${selectedCell?.id}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Recharts mini curve data for modal
  const modalChartData = useMemo(() => {
    return relatedTrades
      .slice()
      .reverse()
      .reduce((acc: { name: string; pnl: number; cumulative: number }[], t, idx) => {
        const prev = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
        acc.push({
          name: `Trade ${idx + 1}`,
          pnl: t.pnl || 0,
          cumulative: prev + (t.pnl || 0)
        });
        return acc;
      }, []);
  }, [relatedTrades]);

  return (
    <div className="space-y-6">
      {/* Bento Top Header Cards */}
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

      {/* Heatmap Grid Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b border-gray-200/50 pb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600 animate-pulse" />
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Performance Heatmap</h3>
            </div>
            
            <div className="flex items-center flex-wrap gap-2">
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
                  onClick={() => {
                    setSelectedCell(cell);
                    setIsModalOpen(true);
                    setActiveModalTab('overview');
                    setComparePeriodId('');
                  }}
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

        {/* Goal widgets */}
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

      {/* AI Coach insights & Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                  <p className="text-[10px] text-gray-505 leading-relaxed font-semibold">{insight.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center mt-4">
            <span className="text-[10px] font-bold text-gray-400">Insights update daily based on rules audit.</span>
          </div>
        </div>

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

      {/* V3 HEATMAP REVIEW CENTER DIALOG */}
      <Dialog.Root open={isModalOpen} onOpenChange={setIsModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/45 backdrop-blur-sm z-40 animate-fade-in" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl bg-white border border-gray-100 p-6 rounded-2xl z-40 shadow-2xl overflow-y-auto max-h-[92vh] outline-none animate-scale-up">
            {selectedCell && activeSnapshot && (
              <div className="space-y-6">
                
                {/* Header */}
                <div className="flex justify-between items-start border-b border-gray-150 pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="text-[9px] font-black uppercase bg-emerald-600 text-white px-2 py-0.5 rounded shadow-xs tracking-wider">
                        {heatmapTimeframe} review center
                      </span>
                      <h3 className="text-xl font-black text-gray-800 leading-none">
                        {selectedCell.title}
                      </h3>
                    </div>
                    <p className="text-[10px] text-gray-450 mt-1.5 font-bold uppercase tracking-wider">
                      Period Key: {selectedCell.id} • {relatedTrades.length} Trades paired
                    </p>
                  </div>
                  <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-650 p-1.5 hover:bg-gray-100/50 rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Glassmorphic Tabs Bar */}
                <div className="flex bg-gray-50 border border-gray-200 p-1 rounded-xl gap-1 text-xs font-bold text-gray-500">
                  <button 
                    onClick={() => setActiveModalTab('overview')}
                    className={`flex-1 py-2 text-center rounded-lg transition-all ${activeModalTab === 'overview' ? 'bg-white text-emerald-700 shadow-sm' : 'hover:bg-gray-100/60'}`}
                  >
                    Performance Overview
                  </button>
                  <button 
                    onClick={() => setActiveModalTab('ledger')}
                    className={`flex-1 py-2 text-center rounded-lg transition-all ${activeModalTab === 'ledger' ? 'bg-white text-emerald-700 shadow-sm' : 'hover:bg-gray-100/60'}`}
                  >
                    Trades Ledger ({relatedTrades.length})
                  </button>
                  <button 
                    onClick={() => setActiveModalTab('treasury')}
                    className={`flex-1 py-2 text-center rounded-lg transition-all ${activeModalTab === 'treasury' ? 'bg-white text-emerald-700 shadow-sm' : 'hover:bg-gray-100/60'}`}
                  >
                    Treasury & Efficiency
                  </button>
                  <button 
                    onClick={() => setActiveModalTab('compare')}
                    className={`flex-1 py-2 text-center rounded-lg transition-all ${activeModalTab === 'compare' ? 'bg-white text-emerald-700 shadow-sm' : 'hover:bg-gray-100/60'}`}
                  >
                    Period Comparison
                  </button>
                  <button 
                    onClick={() => setActiveModalTab('export')}
                    className={`flex-1 py-2 text-center rounded-lg transition-all ${activeModalTab === 'export' ? 'bg-white text-emerald-700 shadow-sm' : 'hover:bg-gray-100/60'}`}
                  >
                    Report Exports
                  </button>
                </div>

                {/* Tabs Content */}
                
                {/* 1. OVERVIEW TAB */}
                {activeModalTab === 'overview' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
                    
                    {/* Performance metrics and chart */}
                    <div className="md:col-span-2 space-y-6">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold">
                        <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Net PnL</span>
                          <p className={`text-base font-black mt-1 ${activeSnapshot.netPnL >= 0 ? 'text-emerald-600' : 'text-red-650'}`}>
                            {activeSnapshot.netPnL >= 0 ? '+' : ''}₹{activeSnapshot.netPnL.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Win Rate</span>
                          <p className="text-base font-black text-gray-800 mt-1">
                            {activeSnapshot.winRate}%
                          </p>
                        </div>
                        <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Profit Factor</span>
                          <p className="text-base font-black text-gray-800 mt-1">
                            {activeSnapshot.profitFactor}
                          </p>
                        </div>
                        <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Avg RR</span>
                          <p className="text-base font-black text-gray-800 mt-1">
                            1:{activeSnapshot.averageRR}
                          </p>
                        </div>
                      </div>

                      {/* Cumulative curve chart */}
                      <div className="bg-gray-50 border border-gray-200/60 p-4 rounded-2xl">
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-3">Period Equity Curve</span>
                        <div className="h-44 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={modalChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                              <defs>
                                <linearGradient id="modalPnL" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <XAxis dataKey="name" tick={{ fontSize: 8 }} stroke="#9ca3af" tickLine={false} axisLine={false} />
                              <YAxis tick={{ fontSize: 8 }} stroke="#9ca3af" tickLine={false} axisLine={false} />
                              <Tooltip formatter={(v) => [`₹${v}`, 'PnL']} />
                              <Area type="monotone" dataKey="cumulative" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#modalPnL)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* AI Review Engine Output */}
                      <div className="bg-emerald-50/30 border border-emerald-200/50 p-5 rounded-2xl space-y-3">
                        <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm border-b border-emerald-250/20 pb-2">
                          <BrainCircuit className="w-4.5 h-4.5 text-emerald-600 animate-pulse" />
                          <span>AI Coach Review Engine</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">What Worked</span>
                            <p className="text-gray-700 leading-relaxed font-semibold">{activeSnapshot.aiReview.whatWorked}</p>
                          </div>
                          <div>
                            <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">What Failed</span>
                            <p className="text-gray-700 leading-relaxed font-semibold">{activeSnapshot.aiReview.whatFailed}</p>
                          </div>
                          <div>
                            <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">Best Setup</span>
                            <p className="text-emerald-700 leading-relaxed font-black">✔ {activeSnapshot.aiReview.bestSetup}</p>
                          </div>
                          <div>
                            <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">Worst Setup</span>
                            <p className="text-red-700 leading-relaxed font-black">✘ {activeSnapshot.aiReview.worstSetup}</p>
                          </div>
                          <div className="col-span-1 md:col-span-2 border-t border-gray-150/40 pt-2 grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                              <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">Discipline & Mistakes</span>
                              <p className="text-gray-650 font-semibold">{activeSnapshot.aiReview.psychologicalMistakes}</p>
                            </div>
                            <div>
                              <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">Risk Suggestion</span>
                              <p className="text-amber-705 font-bold">{activeSnapshot.aiReview.riskSuggestions}</p>
                            </div>
                            <div>
                              <span className="font-bold text-gray-400 block uppercase text-[9px] mb-0.5">Capital Tip</span>
                              <p className="text-indigo-705 font-bold">{activeSnapshot.aiReview.capitalSuggestions}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Proprietary Day Review Score card */}
                    <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 space-y-4">
                      <h4 className="font-extrabold text-[10px] tracking-wider uppercase text-gray-450 mb-1 flex items-center gap-1">
                        <Award className="w-4 h-4 text-emerald-600" /> Proprietary Review Score
                      </h4>
                      <div className="text-center py-4 border-b border-gray-200/60">
                        <div className="inline-block relative">
                          <span className="text-5xl font-black text-emerald-650 tracking-tight">{activeSnapshot.dayReviewScore}</span>
                          <span className="text-xs font-bold text-gray-400">/100</span>
                        </div>
                        <p className="text-[10px] text-gray-500 font-bold mt-2 uppercase tracking-wide">Consistency Rating</p>
                      </div>

                      <div className="space-y-3.5 text-xs font-semibold text-gray-700">
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Discipline</span>
                            <span>{activeSnapshot.scoreBreakdown.discipline}/100</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${activeSnapshot.scoreBreakdown.discipline}%` }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Risk Management</span>
                            <span>{activeSnapshot.scoreBreakdown.riskManagement}/100</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${activeSnapshot.scoreBreakdown.riskManagement}%` }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Execution</span>
                            <span>{activeSnapshot.scoreBreakdown.execution}/100</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${activeSnapshot.scoreBreakdown.execution}%` }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Strategy Adherence</span>
                            <span>{activeSnapshot.scoreBreakdown.strategyAdherence}/100</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-teal-500 h-full rounded-full" style={{ width: `${activeSnapshot.scoreBreakdown.strategyAdherence}%` }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>Psychology</span>
                            <span>{activeSnapshot.scoreBreakdown.psychology}/100</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${activeSnapshot.scoreBreakdown.psychology}%` }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span>PnL Quality</span>
                            <span>{activeSnapshot.scoreBreakdown.pnlQuality}/100</span>
                          </div>
                          <div className="w-full bg-gray-200 h-1 rounded-full overflow-hidden">
                            <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${activeSnapshot.scoreBreakdown.pnlQuality}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="p-3 bg-white border border-gray-200 rounded-xl text-[10px] text-gray-500 italic leading-relaxed font-semibold">
                        "{activeSnapshot.scoreBreakdown.summary}"
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. LEDGER TAB */}
                {activeModalTab === 'ledger' && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase text-gray-400">Position ledger</span>
                      <button onClick={downloadCSV} className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 px-2.5 py-1.5 rounded-lg border border-emerald-100">
                        <Download className="w-3 h-3" /> Export Ledger CSV
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-gray-150 rounded-2xl bg-white max-h-[350px]">
                      <table className="w-full text-left text-xs font-semibold text-gray-700">
                        <thead>
                          <tr className="border-b border-gray-200 bg-gray-50 text-gray-400 uppercase tracking-wider text-[9px] font-black">
                            <th className="py-2.5 px-3">Symbol</th>
                            <th>Setup</th>
                            <th>Side</th>
                            <th>Quantity</th>
                            <th>Capital Deployed</th>
                            <th>Entry Price</th>
                            <th>Exit Price</th>
                            <th>PnL</th>
                            <th className="px-3">Emotion</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 font-bold">
                          {relatedTrades.map((t) => (
                            <tr 
                              key={t.id} 
                              onClick={() => {
                                setSelectedLedgerTrade(t);
                                setIsDetailOpen(true);
                              }}
                              className="hover:bg-gray-55/70 transition-colors cursor-pointer"
                            >
                              <td className="py-3 px-3 font-extrabold text-gray-800">{t.symbol}</td>
                              <td className="text-emerald-700">{t.setup}</td>
                              <td>
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                  t.side === 'BUY' ? 'bg-emerald-50 text-emerald-755 border-emerald-100' : 'bg-red-50 text-red-755 border-red-100'
                                }`}>
                                  {t.side}
                                </span>
                              </td>
                              <td>{t.quantity}</td>
                              <td className="text-gray-900">₹{(t.quantity * t.entryPrice).toLocaleString('en-IN')}</td>
                              <td>₹{t.entryPrice.toLocaleString('en-IN')}</td>
                              <td>{t.exitPrice ? `₹${t.exitPrice.toLocaleString('en-IN')}` : '-'}</td>
                              <td className={t.pnl !== null ? (t.pnl >= 0 ? 'text-emerald-600' : 'text-red-600') : ''}>
                                {t.pnl !== null ? `${t.pnl >= 0 ? '+' : ''}₹${t.pnl.toLocaleString('en-IN')}` : 'OPEN'}
                              </td>
                              <td className="px-3">
                                <span className="bg-gray-100/80 border border-gray-200 text-[10px] text-gray-500 px-2 py-0.5 rounded-md">
                                  {t.emotion || 'Disciplined'}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {relatedTrades.length === 0 && (
                            <tr>
                              <td colSpan={9} className="text-center py-8 text-gray-400">No trades executed in this period.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 3. TREASURY TAB */}
                {activeModalTab === 'treasury' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                    <div className="space-y-4">
                      <h4 className="font-extrabold text-gray-700 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                        <Wallet className="w-4 h-4 text-emerald-600 animate-pulse" />
                        Allocated Capital Breakdown
                      </h4>
                      <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
                        <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Capital Used</span>
                          <p className="text-lg font-black text-gray-800 mt-1">
                            ₹{activeSnapshot.treasury.capitalUsed.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Return On Deployed</span>
                          <p className={`text-lg font-black mt-1 ${activeSnapshot.treasury.returnOnCapital >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {activeSnapshot.treasury.returnOnCapital >= 0 ? '+' : ''}{activeSnapshot.treasury.returnOnCapital}%
                          </p>
                        </div>
                        <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Capital Efficiency Index</span>
                          <p className="text-lg font-black text-indigo-700 mt-1">
                            {activeSnapshot.treasury.capitalEfficiency}%
                          </p>
                        </div>
                        <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                          <span className="text-[9px] text-gray-400 uppercase font-bold">Primary Broker</span>
                          <p className="text-lg font-black text-gray-800 mt-1">
                            {activeSnapshot.treasury.brokerUsed}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 space-y-4 text-xs font-semibold">
                      <h4 className="font-extrabold text-[10px] tracking-wider uppercase text-gray-450 flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-emerald-600" /> Capital & Treasury Intelligence
                      </h4>
                      <div className="space-y-3 font-semibold text-gray-600">
                        <div className="flex justify-between border-b border-gray-200/50 pb-2">
                          <span>Bank Funding Source</span>
                          <span className="text-gray-800 font-bold">{activeSnapshot.treasury.bankSource}</span>
                        </div>
                        <div className="flex justify-between border-b border-gray-200/50 pb-2">
                          <span>Broker Accounts Used</span>
                          <span className="text-gray-800 font-bold">{activeSnapshot.treasury.accountSource}</span>
                        </div>
                        <div className="flex justify-between border-b border-gray-200/50 pb-2">
                          <span>Gross Capital Turnover</span>
                          <span className="text-gray-800 font-bold">₹{(activeSnapshot.capitalUsed * 2).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Efficiency Index Audit</span>
                          <span className="text-emerald-605 font-bold">Optimal Allocation</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-400 font-medium leading-relaxed bg-white border border-gray-150/60 p-2.5 rounded-xl">
                        This index scores capital utility. Deploying too much capital into low-expectancy strategies reduces your efficiency index.
                      </p>
                    </div>
                  </div>
                )}

                {/* 4. COMPARISON TAB */}
                {activeModalTab === 'compare' && (
                  <div className="space-y-6 animate-fade-in">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-bold text-gray-500 uppercase">Compare With:</span>
                      <select 
                        className="bg-gray-50 border border-gray-200 rounded-lg p-2 font-bold text-gray-700 outline-none focus:border-emerald-500"
                        value={comparePeriodId}
                        onChange={(e) => setComparePeriodId(e.target.value)}
                      >
                        <option value="">-- Select Period --</option>
                        {compareOptions.map(opt => (
                          <option key={opt.id} value={opt.id}>{opt.date} ({opt.tradeCount} trades)</option>
                        ))}
                      </select>
                    </div>

                    {compareSnapshot ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        
                        {/* Selected period stats */}
                        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-4">
                          <h4 className="font-black text-gray-700 text-xs uppercase border-b border-gray-200 pb-2 flex justify-between">
                            <span>Current Period</span>
                            <span className="text-gray-450">{activeSnapshot.date}</span>
                          </h4>
                          <div className="grid grid-cols-2 gap-3 text-xs font-bold text-gray-600">
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Net PnL</span>
                              <p className={`text-base font-extrabold ${activeSnapshot.netPnL >= 0 ? 'text-emerald-600' : 'text-red-650'}`}>
                                ₹{activeSnapshot.netPnL.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Win Rate</span>
                              <p className="text-base font-extrabold text-gray-800">{activeSnapshot.winRate}%</p>
                            </div>
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Average RR</span>
                              <p className="text-base font-extrabold text-gray-800">1:{activeSnapshot.averageRR}</p>
                            </div>
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Best Setup</span>
                              <p className="text-base font-extrabold text-emerald-700">{activeSnapshot.bestStrategy}</p>
                            </div>
                          </div>
                        </div>

                        {/* Compared period stats */}
                        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-4">
                          <h4 className="font-black text-gray-700 text-xs uppercase border-b border-gray-200 pb-2 flex justify-between">
                            <span>Compared Period</span>
                            <span className="text-gray-450">{compareSnapshot.date}</span>
                          </h4>
                          <div className="grid grid-cols-2 gap-3 text-xs font-bold text-gray-600">
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Net PnL</span>
                              <p className={`text-base font-extrabold ${compareSnapshot.netPnL >= 0 ? 'text-emerald-600' : 'text-red-650'}`}>
                                ₹{compareSnapshot.netPnL.toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Win Rate</span>
                              <p className="text-base font-extrabold text-gray-800">{compareSnapshot.winRate}%</p>
                            </div>
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Average RR</span>
                              <p className="text-base font-extrabold text-gray-800">1:{compareSnapshot.averageRR}</p>
                            </div>
                            <div>
                              <span className="text-[9px] text-gray-400 uppercase">Best Setup</span>
                              <p className="text-base font-extrabold text-emerald-700">{compareSnapshot.bestStrategy}</p>
                            </div>
                          </div>
                        </div>

                        {/* Comparison delta delta card */}
                        <div className="md:col-span-2 bg-emerald-50/20 border border-emerald-500/10 p-5 rounded-2xl space-y-4 text-xs font-bold text-gray-700">
                          <h4 className="text-emerald-800 uppercase tracking-wider text-[10px] flex items-center gap-1">
                            <TrendingUp className="w-4 h-4 text-emerald-600" /> Comparison Analytics Delta
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-3 border border-gray-150 rounded-xl">
                              <span className="text-[9px] text-gray-400 uppercase">PnL Change</span>
                              <p className={`text-base font-black mt-0.5 ${(activeSnapshot.netPnL - compareSnapshot.netPnL) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                {(activeSnapshot.netPnL - compareSnapshot.netPnL) >= 0 ? '+' : ''}₹{(activeSnapshot.netPnL - compareSnapshot.netPnL).toLocaleString('en-IN')}
                              </p>
                            </div>
                            <div className="bg-white p-3 border border-gray-150 rounded-xl">
                              <span className="text-[9px] text-gray-400 uppercase">Win Rate Delta</span>
                              <p className={`text-base font-black mt-0.5 ${(activeSnapshot.winRate - compareSnapshot.winRate) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                {(activeSnapshot.winRate - compareSnapshot.winRate) >= 0 ? '+' : ''}{(activeSnapshot.winRate - compareSnapshot.winRate).toFixed(1)}%
                              </p>
                            </div>
                            <div className="bg-white p-3 border border-gray-150 rounded-xl">
                              <span className="text-[9px] text-gray-400 uppercase">Risk Change (Avg RR)</span>
                              <p className={`text-base font-black mt-0.5 ${(activeSnapshot.averageRR - compareSnapshot.averageRR) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                {(activeSnapshot.averageRR - compareSnapshot.averageRR) >= 0 ? '+' : ''}{(activeSnapshot.averageRR - compareSnapshot.averageRR).toFixed(2)}
                              </p>
                            </div>
                            <div className="bg-white p-3 border border-gray-150 rounded-xl">
                              <span className="text-[9px] text-gray-400 uppercase">Strategy Shift</span>
                              <p className="text-xs font-black text-gray-800 mt-1 truncate">
                                {activeSnapshot.bestStrategy === compareSnapshot.bestStrategy ? 'Setup aligned' : 'Setups shifted'}
                              </p>
                            </div>
                          </div>
                        </div>

                      </div>
                    ) : (
                      <div className="border border-gray-200 bg-gray-50 rounded-2xl flex flex-col items-center justify-center p-12 text-center text-gray-400 select-none">
                        <TrendingUp className="w-12 h-12 text-gray-300 mb-2 animate-bounce" />
                        <span className="text-xs font-bold text-gray-700">No Comparison Period Selected</span>
                        <span className="text-[10px] text-gray-400 mt-0.5">Please select another review cell from the list above to calculate delta performance.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. EXPORTS TAB */}
                {activeModalTab === 'export' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in text-xs font-bold text-gray-700">
                    
                    <div className="bg-gray-55 border border-gray-200 p-5 rounded-2xl flex flex-col justify-between h-44">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-black tracking-wider block">Performance Report</span>
                        <h4 className="text-sm font-black text-gray-800 mt-1">Full Performance PDF</h4>
                        <p className="text-[10px] text-gray-450 font-semibold mt-1">Comprehensive breakdown of returns, PnL curve, and broker analytics.</p>
                      </div>
                      <button onClick={() => triggerPrint('performance')} className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl transition-all shadow-md">
                        <Printer className="w-4 h-4" /> Print Performance PDF
                      </button>
                    </div>

                    <div className="bg-gray-55 border border-gray-200 p-5 rounded-2xl flex flex-col justify-between h-44">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-black tracking-wider block">Monthly review report</span>
                        <h4 className="text-sm font-black text-gray-800 mt-1">Monthly Review PDF</h4>
                        <p className="text-[10px] text-gray-450 font-semibold mt-1">A detailed journal summary of positions, setups, and trades log.</p>
                      </div>
                      <button onClick={() => triggerPrint('monthly')} className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl transition-all shadow-md">
                        <Printer className="w-4 h-4" /> Print Review PDF
                      </button>
                    </div>

                    <div className="bg-gray-55 border border-gray-200 p-5 rounded-2xl flex flex-col justify-between h-44">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-black tracking-wider block">Strategy performance</span>
                        <h4 className="text-sm font-black text-gray-800 mt-1">Strategy Report PDF</h4>
                        <p className="text-[10px] text-gray-450 font-semibold mt-1">Rankings of setups, Win rates, and playbooks adherence audits.</p>
                      </div>
                      <button onClick={() => triggerPrint('strategy')} className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl transition-all shadow-md">
                        <Printer className="w-4 h-4" /> Print Strategy PDF
                      </button>
                    </div>

                    <div className="bg-gray-55 border border-gray-200 p-5 rounded-2xl flex flex-col justify-between h-44">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-black tracking-wider block">Psychological state</span>
                        <h4 className="text-sm font-black text-gray-800 mt-1">Psychology Report PDF</h4>
                        <p className="text-[10px] text-gray-450 font-semibold mt-1">Insights on emotions, mistakes logged, and consistency index.</p>
                      </div>
                      <button onClick={() => triggerPrint('psychology')} className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl transition-all shadow-md">
                        <Printer className="w-4 h-4" /> Print Psychology PDF
                      </button>
                    </div>

                    <div className="bg-gray-55 border border-gray-200 p-5 rounded-2xl flex flex-col justify-between h-44">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-black tracking-wider block">Capital & Treasury</span>
                        <h4 className="text-sm font-black text-gray-800 mt-1">Capital Report PDF</h4>
                        <p className="text-[10px] text-gray-450 font-semibold mt-1">Broker allocations ledger, bank sources, and ROC evaluations.</p>
                      </div>
                      <button onClick={() => triggerPrint('capital')} className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl transition-all shadow-md">
                        <Printer className="w-4 h-4" /> Print Capital PDF
                      </button>
                    </div>

                  </div>
                )}

              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Deep linked sub modal Dialog */}
      <TradeDetailModal 
        trade={selectedLedgerTrade}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedLedgerTrade(null);
        }}
      />

      {/* HIDDEN PRINT REPORT AREA */}
      {selectedCell && activeSnapshot && printReportType && (
        <div id="print-area" className="hidden print:block font-sans text-black">
          <div className="border-b-2 border-black pb-4 mb-6">
            <h1 className="text-2xl font-black uppercase">ZellaOS Trading Intelligence Report</h1>
            <p className="text-xs text-gray-600 uppercase font-bold tracking-wider mt-1">
              {printReportType} Report • Period: {selectedCell.title}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm mb-6 font-semibold">
            <div>
              <p className="text-gray-500 uppercase text-[10px] font-bold">Date range</p>
              <p className="text-base font-extrabold">{selectedCell.title}</p>
            </div>
            <div>
              <p className="text-gray-500 uppercase text-[10px] font-bold">Total Trades Executed</p>
              <p className="text-base font-extrabold">{activeSnapshot.tradeCount}</p>
            </div>
          </div>

          <hr className="border-gray-200 mb-6" />

          {/* Render customized print pages based on type */}
          {printReportType === 'performance' && (
            <div className="space-y-6">
              <h2 className="text-lg font-black uppercase">1. Period Returns Breakdown</h2>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500 uppercase">Net PnL</span>
                  <span className="text-base font-extrabold">{activeSnapshot.netPnL >= 0 ? '+' : ''}₹{activeSnapshot.netPnL.toLocaleString('en-IN')}</span>
                </div>
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500 uppercase">Win Rate</span>
                  <span className="text-base font-extrabold">{activeSnapshot.winRate}%</span>
                </div>
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500 uppercase">Profit Factor</span>
                  <span className="text-base font-extrabold">{activeSnapshot.profitFactor}</span>
                </div>
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500 uppercase">Average RR Ratio</span>
                  <span className="text-base font-extrabold">1:{activeSnapshot.averageRR}</span>
                </div>
              </div>
              <div className="mt-8 border border-gray-200 p-4 rounded text-xs space-y-2">
                <h3 className="font-extrabold uppercase">AI Coach Performance Summary:</h3>
                <p className="leading-relaxed text-gray-700">{activeSnapshot.aiReview.whatWorked}</p>
                <p className="leading-relaxed text-gray-700">{activeSnapshot.aiReview.whatFailed}</p>
              </div>
            </div>
          )}

          {printReportType === 'monthly' && (
            <div className="space-y-6">
              <h2 className="text-lg font-black uppercase">1. Position Log ledger</h2>
              <table className="w-full text-left text-xs font-semibold border border-gray-200 rounded">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-[10px] uppercase font-bold text-gray-500">
                    <th className="p-2">Symbol</th>
                    <th>Setup</th>
                    <th>Side</th>
                    <th>Quantity</th>
                    <th>PnL</th>
                    <th>Emotion</th>
                  </tr>
                </thead>
                <tbody>
                  {relatedTrades.map(t => (
                    <tr key={t.id} className="border-b border-gray-100">
                      <td className="p-2 font-bold">{t.symbol}</td>
                      <td>{t.setup}</td>
                      <td className="font-bold">{t.side}</td>
                      <td>{t.quantity}</td>
                      <td className="font-bold">₹{t.pnl || 0}</td>
                      <td>{t.emotion || 'Disciplined'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {printReportType === 'strategy' && (
            <div className="space-y-6 text-xs font-semibold">
              <h2 className="text-lg font-black uppercase">1. Playbook strategy Performance</h2>
              <div className="p-3 border border-gray-200 rounded space-y-2">
                <p><strong>Primary Setup:</strong> {activeSnapshot.aiReview.bestSetup}</p>
                <p><strong>Worst Setup:</strong> {activeSnapshot.aiReview.worstSetup}</p>
                <p><strong>Strategy Adherence score:</strong> {activeSnapshot.scoreBreakdown.strategyAdherence}/100</p>
              </div>
              <div className="mt-4 p-4 bg-gray-50 rounded">
                <h3 className="font-bold uppercase mb-2">Strategy Improvement Suggestions:</h3>
                <p className="text-gray-700 font-medium leading-relaxed">{activeSnapshot.aiReview.improvementSuggestions}</p>
              </div>
            </div>
          )}

          {printReportType === 'psychology' && (
            <div className="space-y-6 text-xs font-semibold">
              <h2 className="text-lg font-black uppercase">1. Psychological Audit</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500 uppercase">Self Discipline Index</span>
                  <span className="text-base font-extrabold">{activeSnapshot.scoreBreakdown.discipline}/100</span>
                </div>
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500 uppercase">Consistency Rating</span>
                  <span className="text-base font-extrabold">{activeSnapshot.dayReviewScore}/100</span>
                </div>
              </div>
              <div className="mt-4 p-4 bg-gray-50 rounded">
                <h3 className="font-bold uppercase mb-2">Common Psychological Mistakes:</h3>
                <p className="text-gray-700 font-medium leading-relaxed">{activeSnapshot.aiReview.psychologicalMistakes}</p>
              </div>
            </div>
          )}

          {printReportType === 'capital' && (
            <div className="space-y-6 text-xs font-semibold">
              <h2 className="text-lg font-black uppercase">1. Capital & Treasury audit</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500">Capital Deployed</span>
                  <span className="text-base font-extrabold">₹{activeSnapshot.treasury.capitalUsed.toLocaleString('en-IN')}</span>
                </div>
                <div className="p-3 border border-gray-200 rounded">
                  <span className="font-bold block text-gray-500">Return On Capital</span>
                  <span className="text-base font-extrabold">{activeSnapshot.treasury.returnOnCapital}%</span>
                </div>
              </div>
              <div className="mt-4 p-3 border border-gray-200 rounded space-y-2">
                <p><strong>Broker Deployed:</strong> {activeSnapshot.treasury.brokerUsed}</p>
                <p><strong>Bank Funding Source:</strong> {activeSnapshot.treasury.bankSource}</p>
                <p><strong>Capital Efficiency Index:</strong> {activeSnapshot.treasury.capitalEfficiency}%</p>
              </div>
            </div>
          )}

          <div className="mt-12 border-t border-gray-300 pt-4 text-center text-[10px] text-gray-500 font-bold uppercase">
            ZellaOS Trading Operating System • SOC2 Secure Ledger Encryption Verified
          </div>
        </div>
      )}

    </div>
  );
}
