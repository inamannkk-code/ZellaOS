'use client';

import React, { useState } from 'react';
import { 
  Sparkles, 
  LayoutDashboard, 
  BookOpen, 
  Plus, 
  CheckSquare, 
  Activity, 
  BrainCircuit, 
  ListTodo, 
  TrendingUp, 
  Check, 
  PlayCircle 
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { Trade } from '@/lib/types';
import TradeJournalDashboardView from './TradeJournalDashboardView';
import JournalView from '../journal/JournalView';

interface Journal1ViewProps {
  onViewTradeDetail: (tradeId: string) => void;
}

export default function Journal1View({ onViewTradeDetail }: Journal1ViewProps) {
  const [subTab, setSubTab] = useState<'dashboard' | 'logs'>('dashboard');
  const store = useStore();
  const { addTrade, brokers, playbooks } = store;

  // Local state for the Playbook checklist helper (Good Function)
  const [selectedPlaybookIndex, setSelectedPlaybookIndex] = useState<number>(0);
  const [ruleChecks, setRuleChecks] = useState<Record<string, boolean>>({});

  // Local state for Quick Execution Ticket (Good Function)
  const [quickSymbol, setQuickSymbol] = useState('');
  const [quickQty, setQuickQty] = useState(50);
  const [quickPrice, setQuickPrice] = useState(22000);
  const [quickSL, setQuickSL] = useState(21900);
  const [quickSide, setQuickSide] = useState<'BUY' | 'SELL'>('BUY');
  const [quickSetup, setQuickSetup] = useState('');
  const [ticketStatus, setTicketStatus] = useState<string | null>(null);

  const activePlaybook = playbooks[selectedPlaybookIndex] || null;

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSymbol) {
      alert('Please enter a symbol ticker.');
      return;
    }

    const calculatedPnL = quickSide === 'BUY'
      ? (quickPrice + 100 - quickPrice) * quickQty // Mock closed win
      : (quickPrice - (quickPrice - 100)) * quickQty;

    const newTrade: Omit<Trade, 'id'> = {
      date: new Date().toISOString(),
      symbol: quickSymbol.toUpperCase(),
      setup: quickSetup || activePlaybook?.name || 'Momentum Breakout',
      side: quickSide,
      quantity: quickQty,
      entryPrice: quickPrice,
      exitPrice: quickSide === 'BUY' ? quickPrice + 100 : quickPrice - 100,
      pnl: calculatedPnL,
      rr: 2.0,
      brokerId: brokers[0]?.id || 'manual',
      status: 'CLOSED',
      tags: ['Quick Trade', activePlaybook?.name || 'Manual'],
      emotion: 'Disciplined',
      mistakes: ['None'],
      lessonsLearned: 'Executed via Journal 1 Quick Ticket.',
      returnPercentage: Math.round((calculatedPnL / (quickPrice * quickQty)) * 10000) / 100,
      holdingPeriod: '30 Minutes',
      stoplossValue: quickSL
    };

    addTrade(newTrade);
    setQuickSymbol('');
    setTicketStatus('Trade log executed successfully!');
    setRuleChecks({});
    setTimeout(() => setTicketStatus(null), 3000);
  };

  const handleToggleRule = (rule: string) => {
    setRuleChecks(prev => ({ ...prev, [rule]: !prev[rule] }));
  };

  return (
    <div className="space-y-6 text-left pb-16">
      
      {/* ================= HEADER PANEL ================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-200/80 pb-4">
        <div>
          <h2 className="text-sm font-bold text-gray-800 uppercase tracking-widest flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
            Journal 1 Unified Workspace
          </h2>
          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
            Real-time analytics deck, playbook compliance checklist, and double-click logs sheet in one view
          </p>
        </div>

        {/* Unified Tab Switcher */}
        <div className="flex bg-gray-100 p-1 rounded-xl shadow-inner flex-shrink-0 self-start lg:self-auto">
          <button
            onClick={() => setSubTab('dashboard')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              subTab === 'dashboard'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard V3 Stats</span>
          </button>
          <button
            onClick={() => setSubTab('logs')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              subTab === 'logs'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Spreadsheet & Logs</span>
          </button>
        </div>
      </div>

      {/* ================= COMPLIANCE & QUICK ENTRY PANELS (GOOD FUNCTION ADDITION) ================= */}
      {subTab === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Quick Execution Ticket Form */}
          <div className="bg-gray-50 border border-gray-250 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <PlayCircle className="w-4 h-4 text-emerald-600" />
                Quick Execution Ticket
              </h3>
              <p className="text-[9px] text-gray-400 font-bold uppercase mb-4">Log trades directly into spreadsheet</p>
              
              <form onSubmit={handleQuickAddSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">Ticker Ticker</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. RELIANCE"
                      value={quickSymbol}
                      onChange={(e) => setQuickSymbol(e.target.value)}
                      className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-white font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">Execution Side</label>
                    <select 
                      value={quickSide}
                      onChange={(e) => setQuickSide(e.target.value as any)}
                      className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-white font-semibold text-slate-800 outline-none cursor-pointer focus:border-emerald-500"
                    >
                      <option value="BUY">BUY (Long)</option>
                      <option value="SELL">SELL (Short)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">Qty</label>
                    <input 
                      type="number" 
                      required
                      value={quickQty}
                      onChange={(e) => setQuickQty(Number(e.target.value))}
                      className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-white font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">Entry Price</label>
                    <input 
                      type="number" 
                      required
                      value={quickPrice}
                      onChange={(e) => setQuickPrice(Number(e.target.value))}
                      className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-white font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">Target SL</label>
                    <input 
                      type="number" 
                      required
                      value={quickSL}
                      onChange={(e) => setQuickSL(Number(e.target.value))}
                      className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-white font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">Setup Playbook</label>
                  <select 
                    value={quickSetup}
                    onChange={(e) => setQuickSetup(e.target.value)}
                    className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-white font-semibold text-slate-800 outline-none cursor-pointer focus:border-emerald-500"
                  >
                    <option value="">Use Selected Playbook Below</option>
                    {playbooks.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
                >
                  Confirm & Execute Log
                </button>
              </form>

              {ticketStatus && (
                <div className="mt-3 p-2 bg-emerald-50 border border-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-lg text-center flex items-center justify-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {ticketStatus}
                </div>
              )}
            </div>
          </div>

          {/* Playbook Rules Checklist compliance card */}
          <div className="lg:col-span-2 bg-gray-50 border border-gray-250 rounded-2xl p-5 shadow-xs">
            <div className="flex justify-between items-center mb-4 border-b border-gray-200/50 pb-2">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ListTodo className="w-4 h-4 text-emerald-600" />
                  Playbook Entry Compliance Checklist
                </h3>
                <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5">Validate conditions prior to execution</p>
              </div>

              {/* Playbook selector */}
              <select
                value={selectedPlaybookIndex}
                onChange={(e) => setSelectedPlaybookIndex(Number(e.target.value))}
                className="px-2 py-1 text-xs rounded-lg border border-gray-250 bg-white text-slate-800 font-bold outline-none cursor-pointer"
              >
                {playbooks.map((p, idx) => (
                  <option key={p.id} value={idx}>{p.name}</option>
                ))}
              </select>
            </div>

            {activePlaybook ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                
                {/* Entry Rules list */}
                <div className="space-y-2">
                  <span className="block text-[8px] font-bold text-gray-400 uppercase tracking-wider">Playbook Rules Checklist</span>
                  <div className="space-y-1.5">
                    {activePlaybook.checklist.map((rule, idx) => {
                      const checked = !!ruleChecks[rule];
                      return (
                        <label key={idx} className="flex items-center gap-2 p-2 bg-white hover:bg-gray-100/50 border border-gray-200/60 rounded-xl cursor-pointer transition-colors">
                          <input 
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleRule(rule)}
                            className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className={checked ? 'text-gray-400 line-through' : 'text-gray-700'}>{rule}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Strategy Constraints */}
                <div className="p-3.5 bg-white border border-gray-200/60 rounded-xl space-y-2.5">
                  <div>
                    <span className="block text-[8px] font-bold text-gray-400 uppercase">Entry Trigger Condition</span>
                    <p className="text-gray-700 text-[11px] mt-0.5 font-medium leading-relaxed">{activePlaybook.entryConditions}</p>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-gray-400 uppercase">Exit Setup Condition</span>
                    <p className="text-gray-700 text-[11px] mt-0.5 font-medium leading-relaxed">{activePlaybook.exitConditions}</p>
                  </div>
                  <div>
                    <span className="block text-[8px] font-bold text-rose-800 uppercase">Playbook Risk Boundaries</span>
                    <p className="text-rose-600 text-[10px] mt-0.5 font-bold">{activePlaybook.risk}</p>
                  </div>
                </div>

              </div>
            ) : (
              <p className="text-xs text-gray-400 text-center py-6">No playbooks seeded. Please configure Playbooks first.</p>
            )}
          </div>

        </div>
      )}

      {/* ================= COMPONENT VIEWS RENDERER ================= */}
      <div>
        {subTab === 'dashboard' ? (
          <TradeJournalDashboardView />
        ) : (
          <JournalView onViewTradeDetail={onViewTradeDetail} />
        )}
      </div>

    </div>
  );
}
