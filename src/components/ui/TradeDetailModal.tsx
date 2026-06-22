'use client';

import React, { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { 
  X, Edit2, Check, Calendar, Activity, ExternalLink, Smile, AlertTriangle, BookOpen,
  Clock, TrendingUp, Shield, Coins, Tag, Plus, MessageSquare, Image, BarChart2,
  History, Award, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import { Trade } from '@/lib/types';
import { useStore } from '@/lib/store';

interface TradeDetailModalProps {
  trade: Trade | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function TradeDetailModal({ trade, isOpen, onClose }: TradeDetailModalProps) {
  const store = useStore();
  const { brokers, updateTrade } = store;
  
  const [isEditing, setIsEditing] = useState(false);
  const [notesEdit, setNotesEdit] = useState('');
  const [emotionEdit, setEmotionEdit] = useState('');
  const [lessonsEdit, setLessonsEdit] = useState('');
  const [analysisEdit, setAnalysisEdit] = useState('');
  const [holdingPeriodEdit, setHoldingPeriodEdit] = useState('');
  const [returnPercentageEdit, setReturnPercentageEdit] = useState('');
  const [chartLinkEdit, setChartLinkEdit] = useState('');
  const [stoplossValueEdit, setStoplossValueEdit] = useState('');
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>([]);
  
  const broker = brokers.find(b => b.id === trade?.brokerId);

  useEffect(() => {
    if (trade) {
      setNotesEdit(trade.notes || '');
      setEmotionEdit(trade.emotion || 'Disciplined');
      setLessonsEdit(trade.lessonsLearned || '');
      setAnalysisEdit(trade.analysis || '');
      setHoldingPeriodEdit(trade.holdingPeriod || '');
      setReturnPercentageEdit(trade.returnPercentage !== undefined ? String(trade.returnPercentage) : '');
      setChartLinkEdit(trade.chartLink || '');
      setStoplossValueEdit(trade.stoplossValue !== undefined ? String(trade.stoplossValue) : '');
      setSelectedMistakes(trade.mistakes || []);
      setIsEditing(false);
    }
  }, [trade]);

  if (!trade) return null;

  const handleSaveReview = () => {
    updateTrade(trade.id, {
      notes: notesEdit,
      emotion: emotionEdit,
      lessonsLearned: lessonsEdit,
      analysis: analysisEdit,
      holdingPeriod: holdingPeriodEdit,
      returnPercentage: returnPercentageEdit ? parseFloat(returnPercentageEdit) : undefined,
      chartLink: chartLinkEdit,
      stoplossValue: stoplossValueEdit ? parseFloat(stoplossValueEdit) : undefined,
      mistakes: selectedMistakes
    });
    setIsEditing(false);
  };

  const toggleMistake = (mistake: string) => {
    if (selectedMistakes.includes(mistake)) {
      setSelectedMistakes(selectedMistakes.filter(m => m !== mistake));
    } else {
      setSelectedMistakes([...selectedMistakes, mistake]);
    }
  };

  const mistakesOptions = [
    'FOMO', 'Chasing Price', 'Overleveraged', 'No Stop Loss', 
    'Early Exit', 'Revenge Trading', 'Averaging Down'
  ];

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/45 backdrop-blur-sm z-50 animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white border border-gray-100 p-6 rounded-2xl z-50 shadow-2xl overflow-y-auto max-h-[90vh] outline-none animate-scale-up">
          <div className="space-y-6">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-gray-150 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-gray-800">{trade.symbol}</h3>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    trade.side === 'BUY' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                  }`}>
                    {trade.side}
                  </span>
                  <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-bold">{trade.setup}</span>
                  <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded font-semibold uppercase">{broker?.name || 'Broker'}</span>
                </div>
                <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-1.5 font-bold uppercase tracking-wide">
                  <Calendar className="w-3.5 h-3.5" />
                  Entered {new Date(trade.date).toLocaleString('en-IN')}
                </span>
              </div>
              
              <div className="flex items-center gap-3">
                {!isEditing ? (
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl transition-all font-bold shadow-xs"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Edit Review
                  </button>
                ) : (
                  <button 
                    onClick={handleSaveReview}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all font-bold shadow-md"
                  >
                    <Check className="w-3.5 h-3.5" /> Save Changes
                  </button>
                )}
                <button onClick={onClose} className="text-gray-400 hover:text-gray-650 p-1.5 hover:bg-gray-100/50 rounded-xl">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Core Trade Data Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold border-b border-gray-100 pb-5">
              <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                <span className="text-[9px] text-gray-450 uppercase font-bold flex items-center gap-1">
                  <Coins className="w-3 h-3 text-emerald-600" /> Capital Used
                </span>
                <p className="text-sm font-black text-gray-800 mt-1">
                  ₹{(trade.quantity * trade.entryPrice).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                <span className="text-[9px] text-gray-455 uppercase font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-500" /> Holding Period
                </span>
                {isEditing ? (
                  <input 
                    type="text"
                    className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 mt-1 text-xs"
                    value={holdingPeriodEdit}
                    onChange={(e) => setHoldingPeriodEdit(e.target.value)}
                  />
                ) : (
                  <p className="text-sm font-black text-gray-800 mt-1">{trade.holdingPeriod || 'Intraday'}</p>
                )}
              </div>
              <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                <span className="text-[9px] text-gray-455 uppercase font-bold flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-indigo-500" /> Return %
                </span>
                {isEditing ? (
                  <input 
                    type="text"
                    className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 mt-1 text-xs"
                    value={returnPercentageEdit}
                    onChange={(e) => setReturnPercentageEdit(e.target.value)}
                  />
                ) : (
                  <p className={`text-sm font-black mt-1 ${trade.returnPercentage !== undefined ? (trade.returnPercentage >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-gray-800'}`}>
                    {trade.returnPercentage !== undefined ? `${trade.returnPercentage >= 0 ? '+' : ''}${trade.returnPercentage}%` : '-'}
                  </p>
                )}
              </div>
              <div className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                <span className="text-[9px] text-gray-455 uppercase font-bold flex items-center gap-1">
                  <Shield className="w-3 h-3 text-red-500" /> Stoploss
                </span>
                {isEditing ? (
                  <input 
                    type="text"
                    className="w-full bg-white border border-gray-200 rounded px-1.5 py-0.5 mt-1 text-xs"
                    value={stoplossValueEdit}
                    onChange={(e) => setStoplossValueEdit(e.target.value)}
                  />
                ) : (
                  <p className="text-sm font-black text-gray-800 mt-1">
                    {trade.stoplossValue ? `₹${trade.stoplossValue}` : 'None'}
                  </p>
                )}
              </div>
            </div>

            {/* Additional parameters */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold border-b border-gray-100 pb-5">
              <div>
                <span className="text-[9px] text-gray-455 uppercase font-bold">Quantity</span>
                <p className="text-sm font-black text-gray-800 mt-0.5">{trade.quantity}</p>
              </div>
              <div>
                <span className="text-[9px] text-gray-455 uppercase font-bold">Entry Price</span>
                <p className="text-sm font-black text-gray-800 mt-0.5">₹{trade.entryPrice.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[9px] text-gray-455 uppercase font-bold">Exit Price</span>
                <p className="text-sm font-black text-gray-800 mt-0.5">
                  {trade.exitPrice ? `₹${trade.exitPrice.toLocaleString('en-IN')}` : '-'}
                </p>
              </div>
              <div>
                <span className="text-[9px] text-gray-455 uppercase font-bold">Net PnL</span>
                <p className={`text-sm font-black mt-0.5 ${trade.pnl !== null ? (trade.pnl >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-gray-500'}`}>
                  {trade.pnl !== null ? `${trade.pnl >= 0 ? '+' : ''}₹${trade.pnl.toLocaleString('en-IN')}` : 'OPEN'}
                </p>
              </div>
            </div>

            {/* TradingView Chart Link Section */}
            <div>
              <label className="block text-[10px] font-bold text-gray-455 uppercase mb-2">Live Technical Chart</label>
              {isEditing ? (
                <input 
                  type="text"
                  placeholder="https://tradingview.com/x/..."
                  className="w-full p-2 border border-gray-200 rounded-lg text-xs"
                  value={chartLinkEdit}
                  onChange={(e) => setChartLinkEdit(e.target.value)}
                />
              ) : (
                trade.chartLink ? (
                  <a 
                    href={trade.chartLink} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center justify-between p-3 rounded-xl border border-emerald-500/25 bg-emerald-50/20 text-emerald-800 hover:bg-emerald-50/40 hover:shadow-xs transition-all font-bold text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
                      <span>View Live Interactive Chart (TradingView)</span>
                    </span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <div className="border border-gray-200 bg-gray-50 rounded-xl aspect-video flex flex-col items-center justify-center p-4 text-center cursor-pointer hover:border-emerald-500/20 transition-all select-none">
                    <Activity className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-xs font-bold text-gray-700">No Technical Chart Attached</span>
                    <span className="text-[10px] text-gray-455 mt-0.5">Click edit to add a live TradingView snapshot link</span>
                  </div>
                )
              )}
            </div>

            {/* Screenshots Display */}
            {trade.screenshots && trade.screenshots.length > 0 && (
              <div>
                <label className="block text-[10px] font-bold text-gray-455 uppercase mb-2">Screenshots</label>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {trade.screenshots.map((s, idx) => (
                    <a key={idx} href={s} target="_blank" rel="noreferrer" className="block relative border border-gray-250 rounded-xl overflow-hidden h-20 w-32 shrink-0 group">
                      <img src={s} alt={`screenshot_${idx}`} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ExternalLink className="w-4 h-4 text-white" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Edit actions & log */}
            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-455 uppercase mb-1.5">Trade Analysis & Setup Reasoning</label>
                {isEditing ? (
                  <textarea 
                    className="w-full p-2.5 border border-gray-250 rounded-xl bg-white text-xs h-20 resize-none outline-none focus:border-emerald-500"
                    value={analysisEdit}
                    onChange={(e) => setAnalysisEdit(e.target.value)}
                  />
                ) : (
                  <p className="text-gray-655 leading-relaxed bg-gray-50/50 p-3 rounded-xl border border-gray-100 font-medium">
                    {trade.analysis || 'No detailed setup analysis logged yet.'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-455 uppercase mb-1.5">Trade Notes / Journal Log</label>
                {isEditing ? (
                  <textarea 
                    className="w-full p-2.5 border border-gray-255 rounded-xl bg-white text-xs h-16 resize-none outline-none focus:border-emerald-500"
                    value={notesEdit}
                    onChange={(e) => setNotesEdit(e.target.value)}
                  />
                ) : (
                  <p className="text-gray-655 leading-relaxed bg-gray-50/50 p-3 rounded-xl border border-gray-100 font-medium">
                    {trade.notes || 'No notes logged.'}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-455 uppercase mb-1.5">Psychological Emotion</label>
                  {isEditing ? (
                    <select 
                      className="w-full p-2 border border-gray-250 rounded-xl bg-white text-xs"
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
                    <div className="flex items-center gap-2 text-gray-600 font-bold bg-gray-50 p-2.5 rounded-xl border border-gray-105">
                      <Smile className="w-4 h-4 text-emerald-600 animate-bounce" />
                      <span>{trade.emotion || 'Disciplined'}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-455 uppercase mb-1.5">Commitment Mistakes</label>
                  {isEditing ? (
                    <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 border border-gray-200 rounded-xl">
                      {mistakesOptions.map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => toggleMistake(m)}
                          className={`px-2 py-1 rounded text-[9px] font-bold border transition-colors ${
                            selectedMistakes.includes(m)
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-white text-gray-555 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {trade.mistakes && trade.mistakes.length > 0 ? (
                        trade.mistakes.map((m) => (
                          <span key={m} className="px-2 py-1 bg-red-50 text-red-605 border border-red-100 rounded text-[9px] font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-red-500 animate-pulse" />
                            {m}
                          </span>
                        ))
                      ) : (
                        <span className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold flex items-center gap-1">
                          <Award className="w-3 h-3 text-emerald-600 animate-spin-slow" />
                          No mistakes committed
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-455 uppercase mb-1.5">Lessons Learned</label>
                {isEditing ? (
                  <textarea 
                    className="w-full p-2.5 border border-gray-250 rounded-xl bg-white text-xs h-16 resize-none outline-none focus:border-emerald-500"
                    value={lessonsEdit}
                    onChange={(e) => setLessonsEdit(e.target.value)}
                  />
                ) : (
                  <p className="text-gray-655 leading-relaxed bg-gray-50/50 p-3 rounded-xl border border-gray-100 font-medium">
                    {trade.lessonsLearned || 'No key lessons logged.'}
                  </p>
                )}
              </div>
            </div>

            {/* History timeline & Previous reviews */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-100 pt-5 text-xs">
              <div>
                <h4 className="font-extrabold text-gray-700 uppercase text-[9px] tracking-wider mb-3 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-gray-400" />
                  Execution History
                </h4>
                <div className="space-y-3.5 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100 pl-6">
                  <div className="relative">
                    <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white ring-2 ring-emerald-100" />
                    <p className="font-bold text-gray-800 leading-none">Position Entered</p>
                    <p className="text-[9px] text-gray-450 mt-1">{new Date(trade.date).toLocaleString('en-IN')}</p>
                  </div>
                  {trade.exitPrice && (
                    <div className="relative">
                      <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white ring-2 ring-amber-100" />
                      <p className="font-bold text-gray-800 leading-none">Position Liquidated / Paired</p>
                      <p className="text-[9px] text-gray-450 mt-1">Exit Price: ₹{trade.exitPrice.toLocaleString('en-IN')}</p>
                    </div>
                  )}
                  <div className="relative">
                    <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-indigo-500 border-2 border-white ring-2 ring-indigo-100" />
                    <p className="font-bold text-gray-800 leading-none">AI Coach Analysis Committed</p>
                    <p className="text-[9px] text-gray-450 mt-1">Calculated Day Review score</p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-extrabold text-gray-700 uppercase text-[9px] tracking-wider mb-3 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-gray-400" />
                  Previous Reviews & Audits
                </h4>
                <div className="space-y-3 bg-gray-50/50 border border-gray-100 p-3 rounded-xl">
                  <div className="border-b border-gray-200/50 pb-2">
                    <div className="flex justify-between font-bold text-[10px] text-gray-700">
                      <span>Initial Import Audit</span>
                      <span className="text-gray-400 font-medium">Automatic</span>
                    </div>
                    <p className="text-[9px] text-gray-450 mt-0.5">Broker statement paired successfully via FIFO engine.</p>
                  </div>
                  <div>
                    <div className="flex justify-between font-bold text-[10px] text-gray-700">
                      <span>Trader Self Reflection</span>
                      <span className="text-emerald-600 font-extrabold">Active</span>
                    </div>
                    <p className="text-[9px] text-gray-450 mt-0.5">
                      {trade.notes ? 'Review notes committed to store.' : 'Waiting for trader notes review.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
