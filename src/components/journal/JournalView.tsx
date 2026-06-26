'use intelligence';

import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Calendar, 
  Tag, 
  Smile, 
  AlertTriangle, 
  BookOpenCheck, 
  X,
  Edit2,
  Check,
  TrendingUp,
  Clock,
  Coins,
  Shield,
  Activity,
  FileText,
  Sparkles,
  ExternalLink,
  ArrowRightLeft
} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { useStore, getFilteredTrades, getFilteredLedger } from '@/lib/store';
import { Trade } from '@/lib/types';

interface JournalViewProps {
  onViewTradeDetail?: (tradeId: string) => void;
}

export default function JournalView({ onViewTradeDetail }: JournalViewProps = {}) {
  const store = useStore();
  const { brokers, updateTrade, selectedBrokerId, setSelectedBrokerId } = store;

  // Filter states
  const [symbolSearch, setSymbolSearch] = useState('');
  const [setupFilter, setSetupFilter] = useState('all');
  const [outcomeFilter, setOutcomeFilter] = useState('all'); // 'all' | 'profit' | 'loss'
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');

  // Selected trade for details modal
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [notesEdit, setNotesEdit] = useState('');
  const [emotionEdit, setEmotionEdit] = useState('');
  const [lessonsEdit, setLessonsEdit] = useState('');
  const [analysisEdit, setAnalysisEdit] = useState('');
  const [holdingPeriodEdit, setHoldingPeriodEdit] = useState('');
  const [returnPercentageEdit, setReturnPercentageEdit] = useState('');
  const [chartLinkEdit, setChartLinkEdit] = useState('');
  const [stoplossValueEdit, setStoplossValueEdit] = useState('');

  // 1. Filter trades
  const activeTrades = getFilteredTrades(store);
  const filteredTrades = activeTrades.filter((t) => {
    const matchSymbol = t.symbol.toLowerCase().includes(symbolSearch.toLowerCase());
    const matchSetup = setupFilter === 'all' || t.setup === setupFilter;
    const matchOutcome = 
      outcomeFilter === 'all' || 
      (outcomeFilter === 'profit' && (t.pnl || 0) > 0) || 
      (outcomeFilter === 'loss' && (t.pnl || 0) < 0);
    return matchSymbol && matchSetup && matchOutcome;
  });

  // Extract unique setups for filter dropdown
  const uniqueSetups = Array.from(new Set(store.trades.map(t => t.setup)));

  // Helper to extract exit date from trade notes (common for imported statements)
  const getExitDate = (t: Trade) => {
    if (t.notes) {
      const match = t.notes.match(/Exit Date:\s*([^\s,]+)/);
      if (match && match[1]) {
        const parsed = new Date(match[1]);
        if (!isNaN(parsed.getTime())) return parsed.toISOString();
      }
      const matchSell = t.notes.match(/SELL:\s*([^\s,]+)/);
      if (matchSell && matchSell[1]) {
        const parsed = new Date(matchSell[1]);
        if (!isNaN(parsed.getTime())) return parsed.toISOString();
      }
    }
    return t.date;
  };

  // 2. Interleave events for chronological Apple-style vertical timeline
  const timelineEvents = React.useMemo(() => {
    const events: any[] = [];
    
    // Trade Entries & Exits
    filteredTrades.forEach((t) => {
      // Entry Event
      events.push({
        id: `entry-${t.id}`,
        type: 'ENTRY',
        date: new Date(t.date),
        title: `Entered ${t.symbol}`,
        description: `${t.side} ${t.quantity} shares @ ₹${t.entryPrice.toLocaleString('en-IN')}`,
        badge: t.side,
        badgeColor: t.side === 'BUY' ? 'bg-emerald-500 text-white shadow-emerald-500/10' : 'bg-red-500 text-white shadow-red-500/10',
        metadata: t
      });
      
      // Exit Event (if CLOSED)
      if (t.status === 'CLOSED' && t.exitPrice) {
        const exitDateStr = getExitDate(t);
        events.push({
          id: `exit-${t.id}`,
          type: 'EXIT',
          date: new Date(exitDateStr),
          title: `Closed ${t.symbol}`,
          description: `Exited @ ₹${t.exitPrice.toLocaleString('en-IN')} | Return: ${t.returnPercentage ? `${t.returnPercentage}%` : 'calculated on exit'}`,
          badge: (t.pnl || 0) >= 0 ? 'PROFIT' : 'LOSS',
          badgeColor: (t.pnl || 0) >= 0 ? 'bg-emerald-600 text-white shadow-emerald-600/15' : 'bg-red-600 text-white shadow-red-600/15',
          metadata: t
        });
      }
      
      // Notes/Reflections Event if exist
      if (t.analysis || t.notes) {
        events.push({
          id: `note-${t.id}`,
          type: 'NOTE',
          date: new Date(t.date), // Grouped with entry date
          title: `Reflected on ${t.symbol}`,
          description: t.analysis || t.notes,
          badge: 'NOTE',
          badgeColor: 'bg-indigo-500 text-white shadow-indigo-500/10',
          metadata: t
        });
      }
    });
    
    // Capital Transfers
    const ledger = getFilteredLedger(store);
    ledger.forEach((l) => {
      events.push({
        id: `transfer-${l.id}`,
        type: 'TRANSFER',
        date: new Date(l.date),
        title: `Capital Transfer`,
        description: `Transferred ₹${l.amount.toLocaleString('en-IN')} from ${l.fromAccountName} to ${l.toAccountName}`,
        badge: 'TRANSFER',
        badgeColor: 'bg-amber-500 text-white shadow-amber-500/10',
        metadata: l
      });
    });
    
    // Sort descending (newest first)
    return events.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [filteredTrades, store.ledger]);

  // Open trade details modal
  const handleOpenDetails = (trade: Trade) => {
    if (onViewTradeDetail) {
      onViewTradeDetail(trade.id);
      return;
    }
    setSelectedTrade(trade);
    setNotesEdit(trade.notes || '');
    setEmotionEdit(trade.emotion || 'Disciplined');
    setLessonsEdit(trade.lessonsLearned || '');
    setAnalysisEdit(trade.analysis || '');
    setHoldingPeriodEdit(trade.holdingPeriod || '');
    setReturnPercentageEdit(trade.returnPercentage ? String(trade.returnPercentage) : '');
    setChartLinkEdit(trade.chartLink || '');
    setStoplossValueEdit(trade.stoplossValue ? String(trade.stoplossValue) : '');
    setIsEditing(false);
  };

  const handleSaveReview = () => {
    if (!selectedTrade) return;
    updateTrade(selectedTrade.id, {
      notes: notesEdit,
      emotion: emotionEdit,
      lessonsLearned: lessonsEdit,
      analysis: analysisEdit,
      holdingPeriod: holdingPeriodEdit,
      returnPercentage: returnPercentageEdit ? parseFloat(returnPercentageEdit) : undefined,
      chartLink: chartLinkEdit,
      stoplossValue: stoplossValueEdit ? parseFloat(stoplossValueEdit) : undefined
    });
    
    // Refresh modal local state
    setSelectedTrade((prev) => prev ? {
      ...prev,
      notes: notesEdit,
      emotion: emotionEdit,
      lessonsLearned: lessonsEdit,
      analysis: analysisEdit,
      holdingPeriod: holdingPeriodEdit,
      returnPercentage: returnPercentageEdit ? parseFloat(returnPercentageEdit) : undefined,
      chartLink: chartLinkEdit,
      stoplossValue: stoplossValueEdit ? parseFloat(stoplossValueEdit) : undefined
    } : null);
    
    setIsEditing(false);
  };

  return (
    <div className="space-y-6">
      {/* ================== FILTERS PANEL ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-xs">
        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search symbol (e.g. RELIANCE)"
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg glass-input bg-white"
            value={symbolSearch}
            onChange={(e) => setSymbolSearch(e.target.value)}
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Broker Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Broker:</span>
            <select
              className="px-2 py-1.5 text-xs rounded-lg border border-gray-200 bg-white font-medium text-gray-700 outline-none focus:border-emerald-500"
              value={selectedBrokerId}
              onChange={(e) => setSelectedBrokerId(e.target.value)}
            >
              <option value="all">All Brokers</option>
              {brokers.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Setup Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Setup:</span>
            <select
              className="px-2 py-1.5 text-xs rounded-lg border border-gray-200 bg-white font-medium text-gray-700 outline-none focus:border-emerald-500"
              value={setupFilter}
              onChange={(e) => setSetupFilter(e.target.value)}
            >
              <option value="all">All Setups</option>
              {uniqueSetups.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Outcome Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Outcome:</span>
            <select
              className="px-2 py-1.5 text-xs rounded-lg border border-gray-200 bg-white font-medium text-gray-700 outline-none focus:border-emerald-500"
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
            >
              <option value="all">All Outcomes</option>
              <option value="profit">Green (Profit)</option>
              <option value="loss">Red (Loss)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ================== TAB NAVIGATION ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-200/50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('table')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                viewMode === 'table' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
              }`}
            >
              Table Ledger
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                viewMode === 'timeline' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
              }`}
            >
              Chronological Timeline
            </button>
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{filteredTrades.length} Trades Listed</span>
        </div>

        {viewMode === 'table' ? (
          /* ================== JOURNAL TABLE ================== */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-600 font-medium">
              <thead>
                <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[9px] font-bold">
                  <th className="py-3 pl-2">Date</th>
                  <th>Symbol</th>
                  <th>Setup</th>
                  <th>Side</th>
                  <th>Qty</th>
                  <th>Entry Price</th>
                  <th>Exit Price</th>
                  <th>PnL</th>
                  <th>R:R</th>
                  <th>Return %</th>
                  <th className="pr-2">Emotion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTrades.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-gray-400 font-semibold">
                      No trades matched the selected filters. Try adjusting search or filters.
                    </td>
                  </tr>
                ) : (
                  filteredTrades.map((t) => (
                    <tr 
                      key={t.id} 
                      onClick={() => handleOpenDetails(t)}
                      className="hover:bg-emerald-50/40 cursor-pointer transition-colors group"
                    >
                      <td className="py-4 pl-2 text-gray-400">
                        {new Date(t.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="font-extrabold text-gray-800 group-hover:text-emerald-700 transition-colors">
                        {t.symbol}
                      </td>
                      <td className="text-gray-500 font-semibold">{t.setup}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.side === 'BUY' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          {t.side}
                        </span>
                      </td>
                      <td className="font-bold text-gray-700">{t.quantity}</td>
                      <td className="text-gray-700">₹{t.entryPrice.toLocaleString('en-IN')}</td>
                      <td className="text-gray-700">₹{t.exitPrice?.toLocaleString('en-IN') || '-'}</td>
                      <td className={`font-black ${t.pnl !== null ? (t.pnl >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-gray-500'}`}>
                        {t.pnl !== null ? `${t.pnl >= 0 ? '+' : ''}₹${t.pnl.toLocaleString('en-IN')}` : 'OPEN'}
                      </td>
                      <td className="font-bold text-gray-500">{t.rr ? `${t.rr}R` : '-'}</td>
                      <td className={`font-semibold ${t.returnPercentage !== undefined ? (t.returnPercentage >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-gray-400'}`}>
                        {t.returnPercentage !== undefined ? `${t.returnPercentage >= 0 ? '+' : ''}${t.returnPercentage}%` : '-'}
                      </td>
                      <td className="pr-2">
                        <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded font-bold">
                          {t.emotion || 'Disciplined'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* ================== CHRONOLOGICAL TIMELINE VIEW ================== */
          <div className="relative border-l border-gray-200 ml-4 pl-8 space-y-8 py-4">
            {timelineEvents.length === 0 ? (
              <div className="text-center text-gray-400 font-semibold py-8 -ml-8">
                No events logged in the selected date range.
              </div>
            ) : (
              timelineEvents.map((event) => (
                <div key={event.id} className="relative group">
                  {/* Timeline Dot */}
                  <span className={`absolute -left-[41px] top-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white ring-4 ring-gray-50 text-[10px] font-black ${event.badgeColor}`}>
                    {event.type[0]}
                  </span>
                  
                  {/* Event Details Card */}
                  <div 
                    onClick={() => {
                      if (event.type !== 'TRANSFER') {
                        handleOpenDetails(event.metadata);
                      }
                    }}
                    className={`p-4 rounded-xl border border-gray-200/80 bg-white shadow-xs transition-all ${
                      event.type !== 'TRANSFER' ? 'cursor-pointer hover:border-emerald-500/30 hover:shadow-md hover:shadow-emerald-500/2' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                          {event.title}
                          {event.badge && (
                            <span className="text-[9px] px-1 rounded bg-gray-100 text-gray-500 font-bold uppercase">
                              {event.badge}
                            </span>
                          )}
                        </h4>
                        <p className="text-[11px] text-gray-500 mt-1 font-medium">{event.description}</p>
                      </div>
                      <span className="text-[10px] text-gray-400 font-bold">
                        {event.date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* Show quick stats or tags inside event card */}
                    {event.type !== 'TRANSFER' && (
                      <div className="flex items-center gap-4 mt-3 pt-2.5 border-t border-gray-100 text-[10px] text-gray-400 font-semibold">
                        <span className="flex items-center gap-1">
                          <Tag className="w-3 h-3 text-indigo-500" /> {event.metadata.setup}
                        </span>
                        {event.metadata.emotion && (
                          <span className="flex items-center gap-1">
                            <Smile className="w-3 h-3 text-emerald-500" /> {event.metadata.emotion}
                          </span>
                        )}
                        {event.metadata.holdingPeriod && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-500" /> {event.metadata.holdingPeriod}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ================== PREMIUM GLASSMOPHISM TRADE DETAILS MODAL ================== */}
      <Dialog.Root open={!!selectedTrade} onOpenChange={(open) => !open && setSelectedTrade(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-xl glass-modal p-6 rounded-2xl z-50 shadow-2xl overflow-y-auto max-h-[90vh] outline-none">
            {selectedTrade && (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-start border-b border-gray-200/80 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-black text-gray-800">{selectedTrade.symbol}</h3>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        selectedTrade.side === 'BUY' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                      }`}>
                        {selectedTrade.side}
                      </span>
                      <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-bold">{selectedTrade.setup}</span>
                    </div>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1.5 font-bold uppercase tracking-wide">
                      <Calendar className="w-3.5 h-3.5" />
                      Entered {new Date(selectedTrade.date).toLocaleString('en-IN')}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {!isEditing ? (
                      <button 
                        onClick={() => setIsEditing(true)}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-all font-bold shadow-xs"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit Details
                      </button>
                    ) : (
                      <button 
                        onClick={handleSaveReview}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all font-bold shadow-md shadow-emerald-600/10"
                      >
                        <Check className="w-3.5 h-3.5" /> Save Changes
                      </button>
                    )}
                    <button onClick={() => setSelectedTrade(null)} className="text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-100/50 rounded-xl">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold border-b border-gray-100 pb-5">
                  <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                    <span className="text-[9px] text-gray-400 uppercase font-bold flex items-center gap-1">
                      <Coins className="w-3 h-3 text-emerald-600" /> Capital Used
                    </span>
                    <p className="text-sm font-black text-gray-800 mt-1">
                      ₹{(selectedTrade.quantity * selectedTrade.entryPrice).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                    <span className="text-[9px] text-gray-400 uppercase font-bold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-500" /> Holding Period
                    </span>
                    {isEditing ? (
                      <input 
                        type="text"
                        className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 mt-0.5 text-xs"
                        value={holdingPeriodEdit}
                        onChange={(e) => setHoldingPeriodEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-sm font-black text-gray-800 mt-1">{selectedTrade.holdingPeriod || 'Intraday'}</p>
                    )}
                  </div>
                  <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                    <span className="text-[9px] text-gray-400 uppercase font-bold flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-indigo-500" /> Return %
                    </span>
                    {isEditing ? (
                      <input 
                        type="text"
                        className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 mt-0.5 text-xs"
                        value={returnPercentageEdit}
                        onChange={(e) => setReturnPercentageEdit(e.target.value)}
                      />
                    ) : (
                      <p className={`text-sm font-black mt-1 ${selectedTrade.returnPercentage !== undefined ? (selectedTrade.returnPercentage >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-gray-800'}`}>
                        {selectedTrade.returnPercentage !== undefined ? `${selectedTrade.returnPercentage >= 0 ? '+' : ''}${selectedTrade.returnPercentage}%` : '-'}
                      </p>
                    )}
                  </div>
                  <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                    <span className="text-[9px] text-gray-400 uppercase font-bold flex items-center gap-1">
                      <Shield className="w-3 h-3 text-red-500" /> Stoploss
                    </span>
                    {isEditing ? (
                      <input 
                        type="text"
                        className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 mt-0.5 text-xs"
                        value={stoplossValueEdit}
                        onChange={(e) => setStoplossValueEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-sm font-black text-gray-800 mt-1">
                        {selectedTrade.stoplossValue ? `₹${selectedTrade.stoplossValue}` : 'None'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Core trade parameters details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold pb-4">
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase font-bold">Quantity Traded</span>
                    <p className="text-sm font-black text-gray-800 mt-0.5">{selectedTrade.quantity}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase font-bold">Entry Price</span>
                    <p className="text-sm font-black text-gray-800 mt-0.5">₹{selectedTrade.entryPrice.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase font-bold">Exit Price</span>
                    <p className="text-sm font-black text-gray-800 mt-0.5">
                      {selectedTrade.exitPrice ? `₹${selectedTrade.exitPrice.toLocaleString('en-IN')}` : '-'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase font-bold">Net PnL</span>
                    <p className={`text-sm font-black mt-0.5 ${selectedTrade.pnl !== null ? (selectedTrade.pnl >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-gray-500'}`}>
                      {selectedTrade.pnl !== null ? `₹${selectedTrade.pnl.toLocaleString('en-IN')}` : 'OPEN'}
                    </p>
                  </div>
                </div>

                {/* Screenshot / Chart Markup Section */}
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2">Live Technical Chart</label>
                  {isEditing ? (
                    <input 
                      type="text"
                      placeholder="https://tradingview.com/x/..."
                      className="w-full p-2 border border-gray-200 rounded-lg text-xs"
                      value={chartLinkEdit}
                      onChange={(e) => setChartLinkEdit(e.target.value)}
                    />
                  ) : (
                    selectedTrade.chartLink ? (
                      <a 
                        href={selectedTrade.chartLink} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center justify-between p-3 rounded-xl border border-emerald-500/20 bg-emerald-50/20 text-emerald-800 hover:bg-emerald-50/50 hover:shadow-xs transition-all font-bold text-xs"
                      >
                        <span className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
                          <span>View Live Interactive Chart (TradingView)</span>
                        </span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <div className="border border-gray-200 bg-gray-50 rounded-xl aspect-video flex flex-col items-center justify-center p-4 text-center cursor-pointer hover:border-emerald-500/30 transition-all select-none">
                        <FileText className="w-8 h-8 text-gray-400 mb-2" />
                        <span className="text-xs font-bold text-gray-700">No Interactive Chart Linked</span>
                        <span className="text-[10px] text-gray-400 mt-0.5">Edit review to add interactive TradingView chart URL</span>
                      </div>
                    )
                  )}
                </div>

                {/* Editable review blocks */}
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Trade Analysis & Setup Reasoning</label>
                    {isEditing ? (
                      <textarea 
                        className="w-full p-2.5 border border-gray-200 rounded-xl bg-white text-xs h-20 resize-none outline-none focus:border-emerald-500"
                        value={analysisEdit}
                        onChange={(e) => setAnalysisEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-600 leading-relaxed bg-gray-50/50 p-3 rounded-xl border border-gray-100/60 font-medium">
                        {selectedTrade.analysis || 'No detailed analysis written yet. Explain why this setup was selected.'}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Trade Notes / General Log</label>
                    {isEditing ? (
                      <textarea 
                        className="w-full p-2.5 border border-gray-200 rounded-xl bg-white text-xs h-16 resize-none outline-none focus:border-emerald-500"
                        value={notesEdit}
                        onChange={(e) => setNotesEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-600 leading-relaxed bg-gray-50/50 p-3 rounded-xl border border-gray-100/60 font-medium">
                        {selectedTrade.notes || 'No review notes written for this position.'}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Psychological State</label>
                      {isEditing ? (
                        <select 
                          className="w-full p-2 border border-gray-200 rounded-xl bg-white text-xs"
                          value={emotionEdit}
                          onChange={(e) => setEmotionEdit(e.target.value)}
                        >
                          <option value="Disciplined">Disciplined</option>
                          <option value="Fearful">Fearful</option>
                          <option value="Greedy">Greedy</option>
                          <option value="Impulsive">Impulsive</option>
                          <option value="Revenge Trading">Revenge Trading</option>
                        </select>
                      ) : (
                        <div className="flex items-center gap-1.5 text-gray-600 font-bold bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                          <Smile className="w-4 h-4 text-emerald-600" />
                          <span>{selectedTrade.emotion || 'Disciplined'}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Commitment Mistakes</label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedTrade.mistakes && selectedTrade.mistakes.length > 0 ? (
                          selectedTrade.mistakes.map((m) => (
                            <span key={m} className="px-2 py-1 bg-red-50 text-red-600 border border-red-100 rounded text-[9px] font-bold flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-red-500" />
                              {m}
                            </span>
                          ))
                        ) : (
                          <span className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold flex items-center gap-1">
                            <BookOpenCheck className="w-3 h-3 text-emerald-600" />
                            No mistakes committed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Lessons Learned</label>
                    {isEditing ? (
                      <textarea 
                        className="w-full p-2.5 border border-gray-200 rounded-xl bg-white text-xs h-16 resize-none outline-none focus:border-emerald-500"
                        value={lessonsEdit}
                        onChange={(e) => setLessonsEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-600 leading-relaxed bg-gray-50/50 p-3 rounded-xl border border-gray-100/60 font-medium">
                        {selectedTrade.lessonsLearned || 'No key lessons logged yet. Click Edit to add reflection.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
