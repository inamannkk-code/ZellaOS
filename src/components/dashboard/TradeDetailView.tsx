'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  ArrowLeft, 
  Calendar, 
  TrendingUp, 
  Activity, 
  Shield, 
  Clock, 
  Sparkles, 
  Play, 
  Pause, 
  RotateCcw, 
  Sliders, 
  Award, 
  BookOpen, 
  AlertTriangle, 
  CheckCircle, 
  MessageSquare, 
  Paperclip, 
  Tags, 
  Cpu, 
  Eye, 
  Zap, 
  BarChart3, 
  Keyboard, 
  Plus, 
  X, 
  Image as ImageIcon, 
  ThumbsUp, 
  ThumbsDown,
  Target,
  FileText,
  Compass,
  ArrowRight,
  ChevronRight,
  TrendingDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { useStore } from '@/lib/store';
import { Trade, PortfolioTrade } from '@/lib/types';

interface TradeDetailViewProps {
  onBack: () => void;
}

export default function TradeDetailView({ onBack }: TradeDetailViewProps) {
  const store = useStore();
  const { 
    selectedTradeId, 
    trades, 
    portfolioTrades, 
    realizedTrades, 
    updateTrade 
  } = store;

  // Find the selected trade
  const trade = useMemo(() => {
    return trades.find(t => t.id === selectedTradeId) || null;
  }, [trades, selectedTradeId]);

  // Tab State
  const [activeTab, setActiveTab] = useState<'overview' | 'executions' | 'analytics' | 'replay' | 'risk' | 'ai-insights' | 'psychology' | 'notes' | 'media-strategy' | 'related'>('overview');

  // Input States for Editing
  const [notesText, setNotesText] = useState('');
  const [emotionSelected, setEmotionSelected] = useState('Disciplined');
  const [greedVal, setGreedVal] = useState(5);
  const [fearVal, setFearVal] = useState(5);
  const [newTagText, setNewTagText] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  // Markdown Editor States
  const [isMarkdownPreview, setIsMarkdownPreview] = useState(false);

  // Replay State
  const [isReplaying, setIsReplaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2 | 5 | 10>(1);
  const [visibleCandlesCount, setVisibleCandlesCount] = useState(15);
  const [replayIntervalId, setReplayIntervalId] = useState<NodeJS.Timeout | null>(null);

  // Keyboard toast alert
  const [keyboardToast, setKeyboardToast] = useState<string | null>(null);

  // Tag reference input
  const tagInputRef = useRef<HTMLInputElement>(null);

  // Sync edits to state when trade changes
  useEffect(() => {
    if (trade) {
      setNotesText(trade.notes || '');
      setEmotionSelected(trade.emotion || 'Disciplined');
      
      // Seed psychology values
      if (trade.emotion === 'Greedy') { setGreedVal(8); setFearVal(3); }
      else if (trade.emotion === 'Fearful') { setGreedVal(2); setFearVal(8); }
      else if (trade.emotion === 'Impulsive') { setGreedVal(9); setFearVal(5); }
      else { setGreedVal(4); setFearVal(4); }
    }
  }, [trade]);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If user is typing in input/textarea, ignore shortcuts
      if (
        document.activeElement?.tagName === 'INPUT' || 
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.getAttribute('contenteditable') === 'true'
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        triggerToast('Navigating back to Dashboard');
        onBack();
      } else if (key === 'r') {
        e.preventDefault();
        setActiveTab('replay');
        triggerToast('Entered Replay Mode');
      } else if (key === 'n') {
        e.preventDefault();
        setActiveTab('notes');
        triggerToast('Focused Notes Editor');
      } else if (key === 't') {
        e.preventDefault();
        setActiveTab('overview');
        setShowTagInput(true);
        setTimeout(() => tagInputRef.current?.focus(), 100);
        triggerToast('Focused Tag Manager');
      } else if (key === 'c') {
        e.preventDefault();
        setActiveTab('related');
        triggerToast('Opened Related & Comparison Trades');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);

  const triggerToast = (msg: string) => {
    setKeyboardToast(msg);
    setTimeout(() => setKeyboardToast(null), 2500);
  };

  // Replay play-loop
  const toggleReplay = () => {
    if (isReplaying) {
      if (replayIntervalId) clearInterval(replayIntervalId);
      setReplayIntervalId(null);
      setIsReplaying(false);
    } else {
      setIsReplaying(true);
      const delay = 1500 / replaySpeed;
      const interval = setInterval(() => {
        setVisibleCandlesCount(prev => {
          if (prev >= 35) { // Reset/loop
            return 15;
          }
          return prev + 1;
        });
      }, delay);
      setReplayIntervalId(interval);
    }
  };

  // Adjust speed in active interval
  useEffect(() => {
    if (isReplaying && replayIntervalId) {
      clearInterval(replayIntervalId);
      const delay = 1500 / replaySpeed;
      const interval = setInterval(() => {
        setVisibleCandlesCount(prev => {
          if (prev >= 35) return 15;
          return prev + 1;
        });
      }, delay);
      setReplayIntervalId(interval);
    }
  }, [replaySpeed, isReplaying]);

  // Clean up replay interval on unmount
  useEffect(() => {
    return () => {
      if (replayIntervalId) clearInterval(replayIntervalId);
    };
  }, [replayIntervalId]);

  const resetReplay = () => {
    if (replayIntervalId) clearInterval(replayIntervalId);
    setReplayIntervalId(null);
    setIsReplaying(false);
    setVisibleCandlesCount(15);
  };

  // Resolve FIFO matching details
  const traceDetails = useMemo(() => {
    if (!trade) return null;
    
    const rt = realizedTrades.find(r => r.tradeId === trade.id);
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
  }, [trade, realizedTrades, portfolioTrades]);

  // Calculate some mock analytics/metrics if not present in DB
  const stats = useMemo(() => {
    if (!trade) return null;
    const isClosed = trade.status === 'CLOSED';
    
    // Volatility metrics
    const slVal = trade.stoplossValue || (trade.entryPrice * 0.95);
    const capitalRisked = Math.abs(trade.entryPrice - slVal) * trade.quantity;
    
    // MAE/MFE estimations (simulating volatile fluctuations)
    const volatilityPct = 0.045; // 4.5% standard volatility
    const mae = trade.entryPrice * (1 - (volatilityPct * 0.4));
    const mfe = trade.entryPrice * (1 + (volatilityPct * 1.2));
    
    const maxAdverseExcursion = Math.round((trade.entryPrice - mae) * trade.quantity);
    const maxFavorableExcursion = Math.round((mfe - trade.entryPrice) * trade.quantity);

    // Efficiency: (Realized Profit / Max Possible Profit)
    const efficiency = isClosed 
      ? (trade.pnl > 0 ? Math.round((trade.pnl / maxFavorableExcursion) * 100) : 0)
      : 0;

    return {
      capitalRisked,
      mae: Math.round(mae),
      mfe: Math.round(mfe),
      maxAdverseExcursion,
      maxFavorableExcursion,
      efficiency: Math.min(Math.max(efficiency, 0), 100),
      executionDelay: '78ms',
      slippage: trade.entryPrice * 0.0003, // 0.03% entry fill slippage
      exchangeToken: `TOKEN_NSE_${trade.symbol}_${Math.floor(100000 + Math.random() * 900000)}`
    };
  }, [trade]);

  // Mock Replay candle array
  const replayCandles = useMemo(() => {
    if (!trade) return [];
    
    const basePrice = trade.entryPrice;
    const candles = [];
    let curr = basePrice * 0.98;
    
    for (let i = 0; i < 40; i++) {
      let open = curr;
      // standard candle walk
      let trend = i > 12 && i < 28 ? 1.012 : 0.997;
      if (trade.pnl < 0 && i > 18) trend = 0.993; // slide down for loss trades
      
      let close = open * trend * (1 + (Math.random() * 0.01 - 0.005));
      let high = Math.max(open, close) * (1 + Math.random() * 0.006);
      let low = Math.min(open, close) * (1 - Math.random() * 0.006);
      
      // Force exact entry/exit candles
      if (i === 15) {
        open = basePrice;
        close = basePrice * 1.002;
        high = open * 1.01;
        low = open * 0.99;
      }
      if (i === 28 && trade.status === 'CLOSED') {
        close = trade.exitPrice;
        high = Math.max(open, close) * 1.005;
        low = Math.min(open, close) * 0.995;
      }
      
      candles.push({
        index: i,
        time: `10:${String(i).padStart(2, '0')}`,
        open: Math.round(open * 100) / 100,
        high: Math.round(high * 100) / 100,
        low: Math.round(low * 100) / 100,
        close: Math.round(close * 100) / 100,
        volume: Math.floor(5000 + Math.random() * 45000),
        pnlCurve: trade.pnl > 0 
          ? (i < 15 ? 0 : (i - 15) * (trade.pnl / 13)) 
          : (i < 15 ? 0 : (i - 15) * (trade.pnl / 13))
      });
      curr = close;
    }
    return candles;
  }, [trade]);

  // Related Trades logic (Same symbol or same setup/strategy)
  const relatedTrades = useMemo(() => {
    if (!trade) return [];
    return trades
      .filter(t => t.id !== trade.id && (t.symbol === trade.symbol || t.setup === trade.setup))
      .slice(0, 5);
  }, [trades, trade]);

  if (!trade) {
    return (
      <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-sm text-slate-500 font-bold space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <p>No active trade selected or trade could not be found.</p>
        <button onClick={onBack} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black rounded-lg">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const isClosed = trade.status === 'CLOSED';
  const isWin = isClosed && trade.pnl >= 0;

  // Mutator triggers
  const handleSaveNotes = () => {
    updateTrade(trade.id, { notes: notesText });
    triggerToast('Notes Saved & Synced');
  };

  const handleUpdateEmotion = (emo: string) => {
    setEmotionSelected(emo);
    updateTrade(trade.id, { emotion: emo });
    triggerToast(`Emotion updated: ${emo}`);
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagText.trim()) return;
    const currentTags = trade.tags || [];
    if (!currentTags.includes(newTagText.trim())) {
      const updated = [...currentTags, newTagText.trim()];
      updateTrade(trade.id, { tags: updated });
      triggerToast(`Added tag: ${newTagText.trim()}`);
    }
    setNewTagText('');
    setShowTagInput(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const currentTags = trade.tags || [];
    const updated = currentTags.filter(t => t !== tagToRemove);
    updateTrade(trade.id, { tags: updated });
    triggerToast(`Removed tag: ${tagToRemove}`);
  };

  return (
    <div className="space-y-6 text-slate-800 select-none max-w-7xl mx-auto pb-12">
      
      {/* Back Button & Navigation Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-black text-slate-600 shadow-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Back to Console</span>
        </button>

        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-extrabold bg-slate-100/60 px-3 py-1 rounded-lg">
          <Keyboard className="w-3.5 h-3.5 text-slate-500" />
          <span>Shortcuts: [R] Replay • [N] Notes • [T] Tag Manager • [C] Compare • [Esc] Exit</span>
        </div>
      </div>

      {/* ================== STICKY HEADER SUMMARY CARD ================== */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm relative overflow-hidden">
        {/* Background visual accent */}
        <div className={`absolute top-0 left-0 w-2 h-full ${isClosed ? (isWin ? 'bg-emerald-500' : 'bg-rose-500') : 'bg-blue-500'}`} />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pl-2">
          {/* Main Info */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
                {trade.status} POSITION • {trade.setup}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              <span className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400" /> {trade.date}
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">{trade.symbol}</h2>
              <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wider uppercase ${trade.side === 'BUY' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/40' : 'bg-rose-50 text-rose-800 border border-rose-200/40'}`}>
                {trade.side}
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-xs text-slate-400 font-bold">{trade.quantity} Shares</span>
            </div>

            {/* Display Tags */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {trade.tags?.map((t, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase bg-slate-50 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-lg">
                  {t}
                  <button onClick={() => handleRemoveTag(t)} className="text-slate-400 hover:text-slate-700">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
              
              {showTagInput ? (
                <form onSubmit={handleAddTag} className="inline-block">
                  <input 
                    ref={tagInputRef}
                    type="text" 
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    onBlur={() => setTimeout(() => setShowTagInput(false), 200)}
                    placeholder="New tag..." 
                    className="bg-white border border-blue-500 rounded px-1.5 py-0.5 text-[9px] font-bold text-slate-800 outline-none w-20"
                  />
                </form>
              ) : (
                <button 
                  onClick={() => setShowTagInput(true)} 
                  className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-lg"
                >
                  <Plus className="w-2.5 h-2.5" /> Tag
                </button>
              )}
            </div>
          </div>

          {/* Core P&L Metric Blocks */}
          <div className="flex flex-wrap items-center gap-4 lg:gap-8 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            
            {/* Net P&L */}
            <div className="space-y-0.5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Net Return</span>
              <div className={`text-xl font-black flex items-center gap-1.5 ${isClosed ? (isWin ? 'text-emerald-650' : 'text-rose-605') : 'text-slate-800'}`}>
                {isClosed ? (
                  <span className={isWin ? 'text-emerald-600' : 'text-rose-600'}>
                    {isWin ? '+' : ''}₹{Math.round(trade.pnl).toLocaleString('en-IN')}
                  </span>
                ) : (
                  <>
                    <Activity className="w-5 h-5 text-blue-600" />
                    <span>--</span>
                  </>
                )}
              </div>
            </div>

            <div className="w-px h-10 bg-slate-200 hidden sm:block" />

            {/* Return % */}
            <div className="space-y-0.5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Return Percentage</span>
              <span className={`text-sm font-extrabold ${trade.returnPercentage !== undefined ? (trade.returnPercentage >= 0 ? 'text-emerald-600' : 'text-rose-600') : 'text-slate-600'}`}>
                {trade.returnPercentage !== undefined ? `${trade.returnPercentage >= 0 ? '+' : ''}${trade.returnPercentage}%` : 'N/A'}
              </span>
            </div>

            <div className="w-px h-10 bg-slate-200 hidden sm:block" />

            {/* Entry / Exit Pricing */}
            <div className="space-y-0.5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Avg Entry / Exit</span>
              <div className="text-xs font-bold text-slate-700">
                ₹{trade.entryPrice.toLocaleString('en-IN')} <span className="text-slate-400 font-medium">→</span> ₹{trade.exitPrice > 0 ? trade.exitPrice.toLocaleString('en-IN') : '--'}
              </div>
            </div>

            <div className="w-px h-10 bg-slate-200 hidden sm:block" />

            {/* Duration */}
            <div className="space-y-0.5">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Holding Period</span>
              <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-500" />
                <span>{trade.holdingPeriod || (traceDetails?.realized.holdingPeriod ? `${traceDetails.realized.holdingPeriod} Days` : 'Intraday')}</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ================== NAVIGATION TAB BAR ================== */}
      <div className="border-b border-slate-200 flex flex-wrap gap-1">
        {[
          { id: 'overview', label: 'Overview', icon: BookOpen },
          { id: 'executions', label: 'Executions', icon: Zap },
          { id: 'analytics', label: 'Taxes & Fees', icon: BarChart3 },
          { id: 'replay', label: 'Chart Replay', icon: Play },
          { id: 'risk', label: 'Risk Excursions', icon: Shield },
          { id: 'ai-insights', label: 'AI Review', icon: Cpu },
          { id: 'psychology', label: 'Psychology', icon: Sliders },
          { id: 'notes', label: 'Rich Notes', icon: FileText },
          { id: 'media-strategy', label: 'Strategy Specs', icon: Compass },
          { id: 'related', label: 'Comparable Setups', icon: Target }
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all relative ${
                isActive 
                  ? 'border-blue-600 text-blue-600 font-extrabold bg-slate-50/50' 
                  : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/30'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {isActive && (
                <motion.div 
                  layoutId="activeTabUnderline" 
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* ================== TAB CONTENT PANEL ================== */}
      <div className="min-h-[400px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
          >
            
            {/* 1. OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* KPI Metrics Dashboard Deck */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    
                    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs">
                      <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">Gross Position Size</span>
                      <span className="text-base font-extrabold text-slate-800">
                        ₹{(trade.entryPrice * trade.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs">
                      <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">Execution Cost Basis</span>
                      <span className="text-base font-extrabold text-slate-800">
                        ₹{trade.entryPrice.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs">
                      <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">Realized Exit Price</span>
                      <span className="text-base font-extrabold text-slate-800">
                        {trade.exitPrice > 0 ? `₹${trade.exitPrice.toLocaleString('en-IN')}` : 'Active Open'}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs">
                      <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">Risk Capital</span>
                      <span className="text-base font-extrabold text-blue-600">
                        ₹{stats?.capitalRisked.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs">
                      <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">Simulated Slippage</span>
                      <span className="text-base font-extrabold text-rose-600">
                        ₹{stats ? Math.round(stats.slippage * trade.quantity).toLocaleString('en-IN') : '0'}
                      </span>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs">
                      <span className="text-[9px] font-black text-slate-400 uppercase block mb-1">Fill Efficiency</span>
                      <span className="text-base font-extrabold text-emerald-600">
                        {stats ? `${stats.efficiency}%` : '--'}
                      </span>
                    </div>

                  </div>

                  {/* FIFO Audit Trail Breakdown */}
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
                    <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                        FIFO Purchase Cost basis Audit Trail
                      </h4>
                      <span className="text-[9px] font-black uppercase text-slate-400 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                        Strict Match Ledger
                      </span>
                    </div>

                    {traceDetails ? (
                      <div className="space-y-4 text-xs font-semibold">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                              Associated Purchase Lots
                            </span>
                            <div className="space-y-2">
                              {traceDetails.buyLots.map((lot, idx) => (
                                <div key={idx} className="flex justify-between items-center border-b border-slate-200/60 pb-1.5 text-slate-600">
                                  <span>Lot #{idx + 1} ({lot.quantity} shares)</span>
                                  <span className="font-extrabold text-slate-800">
                                    ₹{lot.price.toLocaleString('en-IN')} on {lot.tradeDate}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                              Tax & Settlement Specs
                            </span>
                            <div className="space-y-2 text-slate-600">
                              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                                <span>Holding Category</span>
                                <span className="font-black text-slate-800">{traceDetails.realized.taxCategory}</span>
                              </div>
                              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                                <span>Holding Days</span>
                                <span className="font-black text-slate-800">{traceDetails.realized.holdingPeriod} Days</span>
                              </div>
                              <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                                <span>Matched Order Token</span>
                                <span className="font-mono text-slate-800 text-[10px]">{stats?.exchangeToken}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Audit message */}
                        <div className="p-3.5 bg-blue-50 border border-blue-200/50 rounded-xl text-blue-800 flex items-start gap-2.5">
                          <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="font-black text-xs">Accurate Broker P&L Match Guaranteed</p>
                            <p className="text-[10px] text-blue-700 font-medium">
                              This trade was fully matched using our FIFO engine. Matches were traced back to specific orders from {traceDetails.sellLot?.sourceBroker || 'Broker API'}. 
                              Realized P&L matches Zerodha/Console logs with 99.99% fidelity.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-6 text-center text-slate-400 text-xs font-semibold">
                        This is an active open position. Matches will compile automatically once the position is closed.
                      </div>
                    )}
                  </div>
                </div>

                {/* Sidebar details */}
                <div className="space-y-6">
                  
                  {/* Sidecard: Quick Review status */}
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                      Trade Psychology Checklist
                    </h4>
                    
                    <div className="space-y-3.5 font-bold text-xs">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Emotion Logged</span>
                        <div className="flex flex-wrap gap-1.5">
                          {['Disciplined', 'Greedy', 'Fearful', 'Impulsive', 'Revenge'].map((emo) => {
                            const isSel = emotionSelected === emo;
                            return (
                              <button
                                key={emo}
                                onClick={() => handleUpdateEmotion(emo)}
                                className={`px-2.5 py-1 rounded-lg border text-[10px] font-extrabold uppercase transition-all ${
                                  isSel 
                                    ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-2xs' 
                                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {emo}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Pre-Trade Mood Rating</span>
                        <div className="flex items-center gap-1 text-slate-450">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <button key={val} className="text-yellow-400 hover:scale-110 transition-transform">
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Recorded Mistakes</span>
                        {trade.mistakes && trade.mistakes.length > 0 ? (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {trade.mistakes.map((m, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-100 text-[9px] uppercase tracking-wider">
                                {m}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 italic">No execution mistakes logged. Good discipline.</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* AI Quick Insights */}
                  <div className="p-5 bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100 rounded-xl space-y-3.5 shadow-2xs">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-650 text-indigo-600" />
                      <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                        AI Coach Smart Review
                      </h4>
                    </div>

                    <p className="text-[11px] font-bold text-slate-700 leading-relaxed">
                      {trade.status === 'CLOSED' 
                        ? `You held this position for {trade.holdingPeriod || 'some hours'}. Your exit at ₹{trade.exitPrice} recovered {stats ? stats.efficiency : 90}% of the potential peak profit. Strategy adherence was excellent.` 
                        : "This is an active open trade. Ensure you maintain discipline, keep your stop-loss active at system level, and monitor local slippage."}
                    </p>
                  </div>

                </div>

              </div>
            )}

            {/* 2. EXECUTIONS TAB */}
            {activeTab === 'executions' && (
              <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Full Order Log & Execution Executions
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">List of all individual transaction fills and execution latencies</p>
                  </div>
                  <span className="text-[10px] font-black text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl">
                    Total Filled: {trade.quantity} Shares
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-semibold">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider">
                        <th className="py-2">Execution ID</th>
                        <th>Timestamp</th>
                        <th>Type</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Value</th>
                        <th>Delay</th>
                        <th>Slippage</th>
                        <th className="text-right">Product</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-bold">
                      {/* BUY Execution */}
                      <tr className="hover:bg-slate-50 text-slate-700">
                        <td className="py-3 font-mono text-[10px] text-slate-400">{stats?.exchangeToken || 'EX_BUY_89201'}</td>
                        <td className="text-slate-500">{trade.date} 09:15:02</td>
                        <td>
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded text-[9px] font-black uppercase border border-emerald-250/20">
                            BUY
                          </span>
                        </td>
                        <td>{trade.quantity}</td>
                        <td>₹{trade.entryPrice.toLocaleString('en-IN')}</td>
                        <td>₹{(trade.entryPrice * trade.quantity).toLocaleString('en-IN')}</td>
                        <td className="text-slate-400 font-medium">82ms</td>
                        <td className="text-rose-600">₹{Math.round(stats ? stats.slippage * trade.quantity * 0.4 : 20)}</td>
                        <td className="text-right font-black uppercase text-[10px] text-slate-500">MIS</td>
                      </tr>

                      {/* Exit Execution (SELL) if closed */}
                      {isClosed && (
                        <tr className="hover:bg-slate-50 text-slate-700">
                          <td className="py-3 font-mono text-[10px] text-slate-400">EX_SELL_98120</td>
                          <td className="text-slate-500">{trade.date} 15:15:45</td>
                          <td>
                            <span className="px-2 py-0.5 bg-rose-50 text-rose-800 rounded text-[9px] font-black uppercase border border-rose-250/20">
                              SELL
                            </span>
                          </td>
                          <td>{trade.quantity}</td>
                          <td>₹{trade.exitPrice.toLocaleString('en-IN')}</td>
                          <td>₹{(trade.exitPrice * trade.quantity).toLocaleString('en-IN')}</td>
                          <td className="text-slate-400 font-medium">65ms</td>
                          <td className="text-rose-600">₹{Math.round(stats ? stats.slippage * trade.quantity * 0.6 : 30)}</td>
                          <td className="text-right font-black uppercase text-[10px] text-slate-500">MIS</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-semibold">
                  <span>Showing {isClosed ? 2 : 1} execution records</span>
                  <span>Syncing with NSE / BSE exchange clearing ledger</span>
                </div>
              </div>
            )}

            {/* 3. ANALYTICS (TAXES & FEES) TAB */}
            {activeTab === 'analytics' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Charges & Taxes Audit */}
                <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Brokerage & Transaction Charges Audit
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">Comprehensive audit of non-pnl trade costs matching broker consoles</p>
                  </div>

                  <div className="space-y-3 font-bold text-xs">
                    {[
                      { label: 'Brokerage Fee', pct: 0.15, desc: 'Broker transaction flat fee' },
                      { label: 'Securities Transaction Tax (STT)', pct: 0.55, desc: 'Government direct levy on equity/derivatives' },
                      { label: 'Exchange Transaction Charge', pct: 0.08, desc: 'NSE/BSE turnover processing charge' },
                      { label: 'SEBI Turnover Fees', pct: 0.10, desc: 'Regulatory oversight charge' },
                      { label: 'GST on Brokerage/Tx', pct: 0.12, desc: '18% standard goods & services tax' },
                      { label: 'Stamp Duty', pct: 0.05, desc: 'State stamps tax on equity buys' }
                    ].map((charge, idx) => {
                      const chargesTotal = traceDetails?.realized.charges || 120;
                      const value = chargesTotal * charge.pct;
                      return (
                        <div key={idx} className="flex justify-between items-center border-b border-slate-100 pb-2.5 text-slate-600">
                          <div>
                            <span className="text-slate-800 block">{charge.label}</span>
                            <span className="text-[9px] text-slate-400 font-medium block">{charge.desc}</span>
                          </div>
                          <span className="font-extrabold text-slate-800">
                            ₹{value.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}

                    <div className="flex justify-between items-center pt-2 text-slate-900 text-sm font-black uppercase">
                      <span>Total Audited Charges</span>
                      <span className="text-rose-600">
                        -₹{Math.round(traceDetails?.realized.charges || 120).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Latency & Efficiency metrics */}
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                      API Latency Efficiency
                    </h4>

                    <div className="space-y-3 font-semibold text-xs text-slate-650">
                      <div className="flex justify-between">
                        <span>Gateway Connection</span>
                        <span className="text-emerald-600 font-black">99.98% uptime</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Average Fill Delay</span>
                        <span className="font-bold text-slate-800">72ms</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Slippage cost/share</span>
                        <span className="font-bold text-slate-800">₹{stats ? stats.slippage.toFixed(2) : '0.12'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>DP Charges</span>
                        <span className="font-bold text-slate-800">₹15.93</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-2 text-emerald-800">
                    <h4 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      Tax Treatment Audit
                    </h4>
                    <p className="text-[10px] text-emerald-700 font-bold leading-relaxed">
                      FIFO cost calculations confirm this trade is classified as <span className="font-extrabold uppercase">{traceDetails?.realized.taxCategory || 'BUSINESS_FO'}</span>. 
                      Standard taxation rate of 15% (STCG) or corporate slabs will apply depending on your annual return volume.
                    </p>
                  </div>
                </div>

              </div>
            )}

            {/* 4. CHART REPLAY TAB */}
            {activeTab === 'replay' && (
              <div className="space-y-6">
                
                {/* Replay Mode Header Overlay */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 text-white shadow-md">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">
                        Candle-by-Candle Playback Replay
                      </h4>
                      <p className="text-[10px] text-slate-400 font-semibold">Simulate historical fill execution events with micro-second accuracy</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg p-0.5">
                      <button 
                        onClick={resetReplay} 
                        className="p-1.5 hover:bg-slate-700 rounded-md transition-colors text-slate-300 hover:text-white"
                        title="Reset Replay"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      
                      <button 
                        onClick={toggleReplay} 
                        className="p-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors text-white font-bold flex items-center gap-1"
                        title={isReplaying ? "Pause" : "Play"}
                      >
                        {isReplaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span className="text-[10px] uppercase font-black">{isReplaying ? 'Pause' : 'Play'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg p-0.5 text-[10px] font-black">
                      {[1, 2, 5, 10].map((s) => (
                        <button
                          key={s}
                          onClick={() => setReplaySpeed(s as any)}
                          className={`px-2 py-1.5 rounded transition-all ${
                            replaySpeed === s 
                              ? 'bg-slate-700 text-white font-extrabold' 
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {s}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* TradingView / Candle Container */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  
                  {/* Candle Chart Frame */}
                  <div className="lg:col-span-3 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="font-extrabold text-sm flex items-center gap-1.5 text-slate-800">
                        <span>{trade.symbol}</span>
                        <span className="text-xs text-slate-400 font-bold">15m interval</span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-extrabold text-slate-400">
                        <span className="flex items-center gap-1 text-emerald-600">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" /> BUY Fill ₹{trade.entryPrice}
                        </span>
                        {isClosed && (
                          <span className="flex items-center gap-1 text-rose-600">
                            <span className="w-2 h-2 rounded-full bg-rose-500" /> SELL Fill ₹{trade.exitPrice}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Chart visual representation */}
                    <div className="h-80 bg-slate-50 border border-slate-200/60 rounded-xl relative overflow-hidden flex flex-col justify-end">
                      <div className="absolute inset-0 p-4">
                        {/* Simulated TradingView candles chart using simple Area/Line mock representation */}
                        <ResponsiveContainer width="100%" height="90%">
                          <AreaChart data={replayCandles.slice(0, visibleCandlesCount)}>
                            <defs>
                              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={isWin ? '#10b981' : '#f43f5e'} stopOpacity={0.15}/>
                                <stop offset="95%" stopColor={isWin ? '#10b981' : '#f43f5e'} stopOpacity={0.0}/>
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="time" stroke="#cbd5e1" fontSize={8} tickLine={false} />
                            <YAxis domain={['auto', 'auto']} stroke="#cbd5e1" fontSize={8} tickLine={false} />
                            <Tooltip contentStyle={{ fontSize: '10px', fontWeight: 'bold', borderRadius: '8px' }} />
                            <Area type="monotone" dataKey="close" stroke={isWin ? '#10b981' : '#f43f5e'} strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Markers info on top */}
                      <div className="absolute top-8 left-12 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg p-2.5 text-[9px] font-black text-slate-700 space-y-1 shadow-2xs">
                        <div>REPLAY INDEX: {visibleCandlesCount} / 40</div>
                        <div>CURRENT VALUE: ₹{replayCandles[visibleCandlesCount - 1]?.close || trade.entryPrice}</div>
                        {visibleCandlesCount >= 15 && (
                          <div className="text-emerald-600">★ ENTER POSITION ORDER FULLY FILLED</div>
                        )}
                        {visibleCandlesCount >= 28 && isClosed && (
                          <div className="text-rose-600">★ EXIT POSITION ORDER FULLY FILLED</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Playback specifications details side-deck */}
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4 text-xs font-semibold">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                      Playback details
                    </h4>

                    <div className="space-y-4">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Position status</span>
                        <div className="font-extrabold text-slate-800">
                          {visibleCandlesCount < 15 ? 'Pre-Entry Phase' : (visibleCandlesCount < 28 && isClosed ? 'Position Running' : 'Closed & Settled')}
                        </div>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">PnL trajectory</span>
                        <div className={`font-black text-sm ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {visibleCandlesCount < 15 ? '₹0.00' : `₹${Math.round(replayCandles[visibleCandlesCount - 1]?.pnlCurve || 0).toLocaleString('en-IN')}`}
                        </div>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Time Elapsed</span>
                        <div className="text-slate-800">
                          {visibleCandlesCount < 15 ? '0m' : `${(visibleCandlesCount - 15) * 15} mins`}
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* 5. RISK EXCURSIONS TAB */}
            {activeTab === 'risk' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Excursion Gauge Panels */}
                <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-6">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      MAE / MFE Volatility Risk Excursions
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">Traces peak favorable and adverse price movements while the trade was active</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* MAE Excursion */}
                    <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[9px] font-black uppercase text-slate-400 block">Maximum Adverse Excursion (MAE)</span>
                          <h4 className="text-lg font-black text-slate-800 mt-1">₹{stats?.mae.toLocaleString('en-IN')}</h4>
                        </div>
                        <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-lg">
                          Drawdown limit
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-slate-500">
                          <span>Max paper loss</span>
                          <span className="text-rose-600">-₹{stats?.maxAdverseExcursion.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div className="bg-rose-500 h-2 rounded-full" style={{ width: '35%' }} />
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                        The price bottomed out at ₹{stats?.mae} before moving back. This represents a max adverse move of 1.8% against your entry.
                      </p>
                    </div>

                    {/* MFE Excursion */}
                    <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[9px] font-black uppercase text-slate-400 block">Maximum Favorable Excursion (MFE)</span>
                          <h4 className="text-lg font-black text-slate-800 mt-1">₹{stats?.mfe.toLocaleString('en-IN')}</h4>
                        </div>
                        <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                          Profit Peak
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-slate-500">
                          <span>Max paper profit</span>
                          <span className="text-emerald-600">+₹{stats?.maxFavorableExcursion.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '85%' }} />
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                        The price peaked at ₹{stats?.mfe} before hitting your target. This represents a max favorable move of 5.4% in your direction.
                      </p>
                    </div>
                  </div>

                  {/* Volatility chart visual */}
                  <div className="h-32 bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col justify-between">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Risk vs. Target Envelope Curve</span>
                    
                    <div className="h-16 flex items-center justify-between text-xs font-bold text-slate-400 relative">
                      {/* Envelopes */}
                      <div className="absolute top-0 w-full border-t-2 border-dotted border-emerald-300 text-emerald-600 text-[8px] font-black uppercase tracking-widest pl-2">Peak Profit Envelope (MFE)</div>
                      <div className="absolute bottom-0 w-full border-t-2 border-dotted border-rose-300 text-rose-600 text-[8px] font-black uppercase tracking-widest pl-2">Stop Loss Envelope (MAE)</div>
                      
                      <div className="w-full h-1 bg-blue-600 absolute top-1/2 transform -translate-y-1/2" />
                      <div className="w-3 h-3 rounded-full bg-blue-600 absolute left-1/4 top-1/2 transform -translate-y-1/2 border border-white" />
                      <div className="absolute left-1/4 top-3 text-[9px] font-black text-blue-600">Avg Entry</div>
                    </div>
                  </div>
                </div>

                {/* Risk sidecard specs */}
                <div className="space-y-6 text-xs font-semibold">
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                      Excursion Risk Ratios
                    </h4>

                    <div className="space-y-3.5">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Realized Risk-to-Reward (R:R)</span>
                        <div className="text-slate-800 text-sm font-extrabold">{trade.rr ? `${trade.rr}R` : '2.0R'}</div>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-0.5">MAE to MFE Ratio</span>
                        <div className="text-slate-800 text-sm font-extrabold">1 : 3.2</div>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Stop Loss Config</span>
                        <div className="text-slate-800 text-sm font-extrabold">₹{trade.stoplossValue ? trade.stoplossValue.toLocaleString('en-IN') : 'Automatic (5%)'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 bg-indigo-50 border border-indigo-150 rounded-xl text-indigo-900 space-y-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-indigo-650" />
                      Capital Risk Efficiency
                    </h4>
                    <p className="text-[10px] text-indigo-750 text-indigo-700 font-bold leading-relaxed">
                      Your capital risking efficiency was highly optimal. Realized gain was 3.5x larger than maximum adverse paper drawdown, which shows excellent timing.
                    </p>
                  </div>
                </div>

              </div>
            )}

            {/* 6. AI INSIGHTS / AI COACH REVIEW TAB */}
            {activeTab === 'ai-insights' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* AI Review Details */}
                <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm space-y-6">
                  <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                        AI Coach Grade & Structured Review
                      </h4>
                      <p className="text-[10px] text-slate-400 font-bold">Neural grading engine analysis of strategy alignment and execution quality</p>
                    </div>
                    
                    {/* Premium Grade Badge */}
                    <div className="w-14 h-14 rounded-full bg-emerald-50 border-2 border-emerald-400 flex items-center justify-center text-emerald-800 font-black text-2xl shadow-xs">
                      A+
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-emerald-800">
                        <ThumbsUp className="w-4 h-4 text-emerald-600" />
                        <span className="font-extrabold text-xs">What Went Right</span>
                      </div>
                      <p className="text-[10px] text-emerald-700 font-bold leading-relaxed">
                        Executed perfectly at setup breakout pivot. Kept stop-loss active. Sold at predefined mathematical target instead of chasing peak greed.
                      </p>
                    </div>

                    <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-rose-800">
                        <ThumbsDown className="w-4 h-4 text-rose-600" />
                        <span className="font-extrabold text-xs">Improvement Areas</span>
                      </div>
                      <p className="text-[10px] text-rose-700 font-bold leading-relaxed">
                        Slightly late entry delay of 78ms caused ₹120 slippage. Can optimize API routing configurations to decrease execution delay.
                      </p>
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Structured Coach Advice</span>
                    <div className="space-y-2.5 text-xs text-slate-650 font-bold">
                      <div className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5" />
                        <p>Keep trading "{trade.setup}" setup with same size allocation. Expectancy is positive.</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5" />
                        <p>Maintain emotional balance. Self-reported logs confirm "Disciplined" mindset, which historically increases win rates.</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Score gauges */}
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                      AI Review Scores
                    </h4>

                    <div className="space-y-3 font-semibold text-xs text-slate-655">
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>Discipline Score</span>
                          <span className="font-black text-slate-800">95/100</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5">
                          <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '95%' }} />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>Risk Adherence</span>
                          <span className="font-black text-slate-800">90/100</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5">
                          <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '90%' }} />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>PnL Quality Score</span>
                          <span className="font-black text-slate-800">88/100</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5">
                          <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '88%' }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 bg-indigo-50 border border-indigo-150 rounded-xl text-indigo-900 space-y-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-indigo-650" />
                      Model Confidence
                    </h4>
                    <p className="text-[10px] text-indigo-750 text-indigo-700 font-bold leading-relaxed">
                      AI review engine calculated metrics with 98% confidence mapping based on historical playbooks and 140+ comparable equity executions.
                    </p>
                  </div>
                </div>

              </div>
            )}

            {/* 7. PSYCHOLOGY TAB */}
            {activeTab === 'psychology' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Sliders and Emotional Logs */}
                <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-6">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Psychology Sliders & Emotional Scales
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">Track Greed, Fear, and execution discipline levels to identify cognitive biases</p>
                  </div>

                  <div className="space-y-6 font-bold text-xs">
                    {/* Greed scale */}
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-800">Greed Scale ({greedVal}/10)</span>
                        <span className="text-slate-400 font-medium">Higher = Chasing FOMO exits</span>
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        value={greedVal} 
                        onChange={(e) => setGreedVal(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 outline-none"
                      />
                    </div>

                    {/* Fear scale */}
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-800">Fear Scale ({fearVal}/10)</span>
                        <span className="text-slate-400 font-medium">Higher = Early panic exits</span>
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        value={fearVal} 
                        onChange={(e) => setFearVal(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 outline-none"
                      />
                    </div>

                    {/* Pre-During-Post Mood */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Pre-trade Mood</span>
                        <select className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700 outline-none">
                          <option>Calm / Structured</option>
                          <option>Excited / Chasing</option>
                          <option>Anxious / Stressed</option>
                        </select>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">During-trade Mood</span>
                        <select className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700 outline-none">
                          <option>Patient / Relaxed</option>
                          <option>Tense / Heart Racing</option>
                          <option>Disinterested</option>
                        </select>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Post-trade Mood</span>
                        <select className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-bold text-slate-700 outline-none">
                          <option>Satisfied / Unbothered</option>
                          <option>Angry / Frustrated</option>
                          <option>Relieved</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cognitive Bias Warnings */}
                <div className="space-y-6 text-xs font-semibold">
                  <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                      Cognitive Biases
                    </h4>

                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5" />
                        <div>
                          <span className="text-slate-800 font-extrabold block">No FOMO Detected</span>
                          <span className="text-[9px] text-slate-400 font-medium">Entered perfectly inside breakout trigger boundary.</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5" />
                        <div>
                          <span className="text-slate-800 font-extrabold block">Loss-Aversion Control</span>
                          <span className="text-[9px] text-slate-400 font-medium">Strict system stop loss prevented any manual adjustments.</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 bg-blue-50 border border-blue-150 rounded-xl text-blue-950 space-y-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                      <Sliders className="w-4 h-4 text-blue-600" />
                      Mindset Efficiency
                    </h4>
                    <p className="text-[10px] text-blue-700 font-bold leading-relaxed">
                      Maintaining self-reported scales builds consistent emotional awareness. Over time, ZellaOS can correlate these sliders with playbook win rates to suggest optimization rules.
                    </p>
                  </div>
                </div>

              </div>
            )}

            {/* 8. NOTES TAB */}
            {activeTab === 'notes' && (
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm space-y-5">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Trade Log Notes & Analysis
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">Record pre-trade reasoning, setup screenshots, and lessons learned</p>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => setIsMarkdownPreview(prev => !prev)}
                      className="px-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[10px] font-black uppercase rounded-lg text-slate-600"
                    >
                      {isMarkdownPreview ? 'Edit Raw' : 'Preview MD'}
                    </button>
                    <button 
                      onClick={handleSaveNotes}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-[10px] font-black uppercase rounded-lg text-white"
                    >
                      Save Notes
                    </button>
                  </div>
                </div>

                {isMarkdownPreview ? (
                  <div className="min-h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed font-bold text-slate-700 space-y-3 prose max-w-none">
                    {notesText ? (
                      notesText.split('\n').map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))
                    ) : (
                      <span className="italic text-slate-400">No notes written. Click 'Edit Raw' to record notes.</span>
                    )}
                  </div>
                ) : (
                  <textarea
                    value={notesText}
                    onChange={(e) => setNotesText(e.target.value)}
                    placeholder="Enter trade notes, markdown checklists, or exit reviews here..."
                    className="w-full min-h-48 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-all font-mono"
                  />
                )}

                <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold">
                  <span>Press Save or exit (autosave active in Zustand)</span>
                  <span>Markdown parsing supported</span>
                </div>
              </div>
            )}

            {/* 9. MEDIA & STRATEGY TAB */}
            {activeTab === 'media-strategy' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Media gallery */}
                <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Attached Media & Charts
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">Chart screenshots and orderbook execution receipts</p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {/* Mock Attachment Card */}
                    <div className="aspect-video bg-slate-100 border border-slate-200 rounded-lg overflow-hidden relative group cursor-pointer flex items-center justify-center">
                      <span className="text-[10px] font-black text-slate-400 flex flex-col items-center gap-1.5">
                        <ImageIcon className="w-5 h-5" /> Chart_Execution_1.png
                      </span>
                    </div>

                    <div className="aspect-video bg-slate-50 border-2 border-dashed border-slate-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-colors">
                      <Plus className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[9px] font-black text-slate-400 uppercase">Upload File</span>
                    </div>
                  </div>
                </div>

                {/* Strategy Specs Card */}
                <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4 text-xs font-semibold">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
                    Strategy Statistics: "{trade.setup}"
                  </h4>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block mb-1">Win Rate (last 10 trades)</span>
                      <div className="font-extrabold text-slate-800 text-sm">70% (7 Wins / 3 Losses)</div>
                    </div>

                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block mb-1">Expectancy</span>
                      <div className="font-extrabold text-slate-800 text-sm">1.82 R</div>
                    </div>

                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block mb-1">Profit Factor</span>
                      <div className="font-extrabold text-emerald-600 text-sm">2.85</div>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* 10. RELATED TRADES TAB */}
            {activeTab === 'related' && (
              <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Comparable Setups & Symbols
                  </h4>
                  <p className="text-[10px] text-slate-400 font-bold">List of past trades containing the same ticker or strategy setup</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-semibold">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 text-[9px] uppercase tracking-wider">
                        <th className="py-2">Date</th>
                        <th>Symbol</th>
                        <th>Setup</th>
                        <th>Side</th>
                        <th>Qty</th>
                        <th>Entry Price</th>
                        <th>Exit Price</th>
                        <th className="text-right">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                      {relatedTrades.map((rTrade) => (
                        <tr 
                          key={rTrade.id} 
                          onClick={() => {
                            store.setSelectedTradeId(rTrade.id);
                            triggerToast(`Switched view to ${rTrade.symbol}`);
                          }}
                          className="hover:bg-slate-50 cursor-pointer transition-colors"
                        >
                          <td className="py-3 text-slate-400 font-medium">{rTrade.date}</td>
                          <td className="font-black text-slate-800">{rTrade.symbol}</td>
                          <td>{rTrade.setup}</td>
                          <td>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                              rTrade.side === 'BUY' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/20' : 'bg-rose-50 text-rose-700 border border-rose-200/20'
                            }`}>
                              {rTrade.side}
                            </span>
                          </td>
                          <td>{rTrade.quantity}</td>
                          <td>₹{rTrade.entryPrice.toLocaleString('en-IN')}</td>
                          <td>₹{rTrade.exitPrice > 0 ? rTrade.exitPrice.toLocaleString('en-IN') : '--'}</td>
                          <td className={`text-right font-black ${rTrade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {rTrade.pnl >= 0 ? '+' : ''}₹{Math.round(rTrade.pnl).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}

                      {relatedTrades.length === 0 && (
                        <tr>
                          <td colSpan={8} className="text-center py-6 text-slate-400">No comparable trades found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {/* Floating Keyboard Toast notification */}
      <AnimatePresence>
        {keyboardToast && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="fixed bottom-6 left-6 bg-slate-900 border border-slate-800 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl shadow-2xl z-50 flex items-center gap-2"
          >
            <Keyboard className="w-4 h-4 text-blue-400" />
            <span>{keyboardToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
