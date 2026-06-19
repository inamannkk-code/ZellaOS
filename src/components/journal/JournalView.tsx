'use intelligence';

import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Filter, 
  SlidersHorizontal, 
  Eye, 
  Calendar, 
  Tag, 
  Smile, 
  AlertTriangle, 
  BookOpenCheck, 
  X,
  Edit2,
  Check
} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { useStore } from '@/lib/store';
import { Trade } from '@/lib/types';

export default function JournalView() {
  const { trades, brokers, updateTrade, selectedBrokerId, setSelectedBrokerId } = useStore();

  // Filter states
  const [symbolSearch, setSymbolSearch] = useState('');
  const [setupFilter, setSetupFilter] = useState('all');
  const [outcomeFilter, setOutcomeFilter] = useState('all'); // 'all' | 'profit' | 'loss'

  // Selected trade for details modal
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [notesEdit, setNotesEdit] = useState('');
  const [emotionEdit, setEmotionEdit] = useState('');
  const [lessonsEdit, setLessonsEdit] = useState('');

  // 1. Filter trades
  const filteredTrades = trades.filter((t) => {
    const matchSymbol = t.symbol.toLowerCase().includes(symbolSearch.toLowerCase());
    const matchBroker = selectedBrokerId === 'all' || t.brokerId === selectedBrokerId;
    const matchSetup = setupFilter === 'all' || t.setup === setupFilter;
    const matchOutcome = 
      outcomeFilter === 'all' || 
      (outcomeFilter === 'profit' && t.pnl > 0) || 
      (outcomeFilter === 'loss' && t.pnl < 0);
    return matchSymbol && matchBroker && matchSetup && matchOutcome;
  });

  // Extract unique setups for filter dropdown
  const uniqueSetups = Array.from(new Set(trades.map(t => t.setup)));

  // Open trade details modal
  const handleOpenDetails = (trade: Trade) => {
    setSelectedTrade(trade);
    setNotesEdit(trade.notes || '');
    setEmotionEdit(trade.emotion || 'Disciplined');
    setLessonsEdit(trade.lessonsLearned || '');
    setIsEditing(false);
  };

  const handleSaveReview = () => {
    if (!selectedTrade) return;
    updateTrade(selectedTrade.id, {
      notes: notesEdit,
      emotion: emotionEdit,
      lessonsLearned: lessonsEdit
    });
    
    // Refresh modal local state
    setSelectedTrade((prev) => prev ? {
      ...prev,
      notes: notesEdit,
      emotion: emotionEdit,
      lessonsLearned: lessonsEdit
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

      {/* ================== JOURNAL TABLE ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Trading Ledger Journal</h3>
          <span className="text-[10px] text-gray-400 font-semibold">{filteredTrades.length} positions matched</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 font-medium">
            <thead>
              <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[9px] font-bold">
                <th className="py-2">Date</th>
                <th>Symbol</th>
                <th>Setup</th>
                <th>Side</th>
                <th>Qty</th>
                <th>Entry (₹)</th>
                <th>Exit (₹)</th>
                <th>PnL (₹)</th>
                <th>R:R</th>
                <th>Emotion</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTrades.map((t) => (
                <tr key={t.id} className="hover:bg-gray-100/50 transition-colors">
                  <td className="py-3">{new Date(t.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</td>
                  <td className="font-extrabold text-gray-800">{t.symbol}</td>
                  <td className="text-gray-500">{t.setup}</td>
                  <td>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      t.side === 'BUY' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {t.side}
                    </span>
                  </td>
                  <td>{t.quantity}</td>
                  <td>₹{t.entryPrice.toLocaleString('en-IN')}</td>
                  <td>₹{t.exitPrice?.toLocaleString('en-IN') || '-'}</td>
                  <td className={`font-bold ${t.pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {t.pnl >= 0 ? '+' : ''}₹{t.pnl.toLocaleString('en-IN')}
                  </td>
                  <td className="font-bold text-gray-700">{t.rr}R</td>
                  <td>
                    <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                      {t.emotion || 'Disciplined'}
                    </span>
                  </td>
                  <td className="text-center">
                    <button 
                      onClick={() => handleOpenDetails(t)}
                      className="p-1 hover:bg-gray-100 text-gray-400 hover:text-emerald-600 rounded"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================== PREMIUM GLASSMOPHISM TRADE DETAILS MODAL ================== */}
      <Dialog.Root open={!!selectedTrade} onOpenChange={(open) => !open && setSelectedTrade(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-xl glass-modal p-6 rounded-xl z-50 shadow-2xl overflow-y-auto max-h-[90vh] outline-none">
            {selectedTrade && (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-start border-b border-gray-200/80 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-gray-800">{selectedTrade.symbol}</h3>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        selectedTrade.side === 'BUY' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {selectedTrade.side}
                      </span>
                      <span className="text-xs text-gray-400 font-semibold">{selectedTrade.setup}</span>
                    </div>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(selectedTrade.date).toLocaleString('en-IN')}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {!isEditing ? (
                      <button 
                        onClick={() => setIsEditing(true)}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-all font-bold"
                      >
                        <Edit2 className="w-3 h-3 text-emerald-600" /> Edit Review
                      </button>
                    ) : (
                      <button 
                        onClick={handleSaveReview}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-all font-bold"
                      >
                        <Check className="w-3 h-3" /> Save Changes
                      </button>
                    )}
                    <button onClick={() => setSelectedTrade(null)} className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100/50 rounded-lg">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Grid details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold border-b border-gray-100 pb-4">
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Quantity</span>
                    <p className="text-sm font-black text-gray-800 mt-0.5">{selectedTrade.quantity}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Entry Price</span>
                    <p className="text-sm font-black text-gray-800 mt-0.5">₹{selectedTrade.entryPrice}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Exit Price</span>
                    <p className="text-sm font-black text-gray-800 mt-0.5">₹{selectedTrade.exitPrice}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Trade PnL</span>
                    <p className={`text-sm font-black mt-0.5 ${selectedTrade.pnl >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      ₹{selectedTrade.pnl.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {/* Screenshot view placeholder */}
                <div className="border border-gray-200 bg-gray-50 rounded-xl aspect-video flex flex-col items-center justify-center p-4 text-center cursor-pointer hover:border-emerald-500/30 transition-all select-none">
                  <Eye className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-xs font-bold text-gray-700">Simulated Chart Markup Screenshot</span>
                  <span className="text-[10px] text-gray-400 mt-0.5">Click to upload markup JPG/PNG</span>
                </div>

                {/* Editable review blocks */}
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Trade Notes / Execution Details</label>
                    {isEditing ? (
                      <textarea 
                        className="w-full p-2.5 border border-gray-200 rounded-lg glass-input text-xs h-20 resize-none"
                        value={notesEdit}
                        onChange={(e) => setNotesEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-600 leading-relaxed bg-gray-50/50 p-2.5 rounded-lg border border-gray-100">
                        {selectedTrade.notes || 'No review notes written for this position.'}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Emotion State</label>
                      {isEditing ? (
                        <select 
                          className="w-full p-2 border border-gray-200 rounded-lg bg-white text-xs"
                          value={emotionEdit}
                          onChange={(e) => setEmotionEdit(e.target.value)}
                        >
                          <option value="Disciplined">Disciplined</option>
                          <option value="Fearful">Fearful</option>
                          <option value="Greedy">Greedy</option>
                          <option value="Impulsive">Impulsive</option>
                          <option value="Revengeful">Revengeful</option>
                        </select>
                      ) : (
                        <div className="flex items-center gap-1.5 text-gray-600 font-bold bg-gray-50 p-2 rounded-lg border border-gray-100">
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
                            <span key={m} className="px-2 py-0.5 bg-red-50 text-red-600 border border-red-100 rounded text-[9px] font-bold flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {m}
                            </span>
                          ))
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold flex items-center gap-1">
                            <BookOpenCheck className="w-3 h-3" />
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
                        className="w-full p-2.5 border border-gray-200 rounded-lg glass-input text-xs h-16 resize-none"
                        value={lessonsEdit}
                        onChange={(e) => setLessonsEdit(e.target.value)}
                      />
                    ) : (
                      <p className="text-gray-600 leading-relaxed bg-gray-50/50 p-2.5 rounded-lg border border-gray-100">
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
