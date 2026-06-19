'use intelligence';

import React, { useState } from 'react';
import { 
  Award, 
  Plus, 
  Check, 
  HelpCircle, 
  Bookmark, 
  Target, 
  TrendingUp,
  Sliders
} from 'lucide-react';
import { useStore } from '@/lib/store';

export default function PlaybookView() {
  const { playbooks, trades, addPlaybook } = useStore();
  const [newPlaybookForm, setNewPlaybookForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    rules: '',
    checklist: '',
    risk: '1.0% of total capital per trade',
    entryConditions: '',
    exitConditions: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    addPlaybook({
      name: formData.name,
      rules: formData.rules.split('\n').filter(Boolean),
      checklist: formData.checklist.split('\n').filter(Boolean),
      risk: formData.risk,
      entryConditions: formData.entryConditions,
      exitConditions: formData.exitConditions
    });

    setFormData({
      name: '',
      rules: '',
      checklist: '',
      risk: '1.0% of total capital per trade',
      entryConditions: '',
      exitConditions: ''
    });
    setNewPlaybookForm(false);
  };

  return (
    <div className="space-y-8">
      {/* ================== PLAYBOOK HEADER ================== */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Trading Playbooks</h3>
          <p className="text-[10px] text-gray-400 font-medium">Define your mechanical rules and track playbook performance metrics</p>
        </div>

        <button 
          onClick={() => setNewPlaybookForm(!newPlaybookForm)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[11px] font-bold text-gray-600 shadow-sm transition-all"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-600" />
          <span>Define Strategy</span>
        </button>
      </div>

      {/* ================== NEW PLAYBOOK STRATEGY FORM ================== */}
      {newPlaybookForm && (
        <form onSubmit={handleSubmit} className="p-6 bg-gray-50 border border-gray-200/80 rounded-2xl space-y-4 text-left">
          <h4 className="font-extrabold text-sm text-gray-800">Define New Strategy Playbook</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
            <div>
              <label className="block text-[10px] text-gray-400 uppercase mb-1">Strategy Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Opening Range Breakout (ORB)"
                className="w-full px-3 py-2 rounded-lg glass-input bg-white"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 uppercase mb-1">Risk Parameters</label>
              <input
                type="text"
                placeholder="e.g. Max 1% of total capital"
                className="w-full px-3 py-2 rounded-lg glass-input bg-white"
                value={formData.risk}
                onChange={(e) => setFormData({ ...formData, risk: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
            <div>
              <label className="block text-[10px] text-gray-400 uppercase mb-1">Rules (One per line)</label>
              <textarea
                placeholder="e.g. Trade only Nifty50. Buy only with 2x volume expansion."
                className="w-full px-3 py-2 rounded-lg glass-input bg-white h-20 resize-none"
                value={formData.rules}
                onChange={(e) => setFormData({ ...formData, rules: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 uppercase mb-1">Verification Checklist (One per line)</label>
              <textarea
                placeholder="e.g. Is daily trend bullish? Is stop order in system?"
                className="w-full px-3 py-2 rounded-lg glass-input bg-white h-20 resize-none"
                value={formData.checklist}
                onChange={(e) => setFormData({ ...formData, checklist: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
            <div>
              <label className="block text-[10px] text-gray-400 uppercase mb-1">Entry Conditions</label>
              <input
                type="text"
                placeholder="Consolidation breakout above daily resistance..."
                className="w-full px-3 py-2 rounded-lg glass-input bg-white"
                value={formData.entryConditions}
                onChange={(e) => setFormData({ ...formData, entryConditions: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 uppercase mb-1">Exit Conditions</label>
              <input
                type="text"
                placeholder="1:2.5 Risk-to-Reward hit or EMA 8 breakdown..."
                className="w-full px-3 py-2 rounded-lg glass-input bg-white"
                value={formData.exitConditions}
                onChange={(e) => setFormData({ ...formData, exitConditions: e.target.value })}
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button 
              type="button"
              onClick={() => setNewPlaybookForm(false)}
              className="px-3 py-1.5 border border-gray-200 bg-white text-xs font-bold text-gray-600 rounded-lg transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all"
            >
              Save Strategy
            </button>
          </div>
        </form>
      )}

      {/* ================== STRATEGIES LIST ================== */}
      <div className="space-y-6">
        {playbooks.map((p) => {
          // Calculate stats for this playbook
          const pTrades = trades.filter(t => t.setup === p.name && t.status === 'CLOSED');
          const winRate = pTrades.length > 0 
            ? Math.round((pTrades.filter(t => t.pnl > 0).length / pTrades.length) * 100)
            : 0;
          const netPnL = pTrades.reduce((sum, t) => sum + t.pnl, 0);

          return (
            <div key={p.id} className="p-6 bg-gray-50 border border-gray-200/80 rounded-2xl space-y-4 text-left">
              {/* Header */}
              <div className="flex justify-between items-start border-b border-gray-200/50 pb-3">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-extrabold text-sm text-gray-800">{p.name}</h4>
                </div>
                
                <div className="flex items-center gap-4 text-xs font-bold">
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase tracking-widest block text-right">Win Rate</span>
                    <span className="text-gray-800 font-extrabold text-sm">{winRate}%</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase tracking-widest block text-right">Net Yield</span>
                    <span className={`font-extrabold text-sm ${netPnL >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {netPnL >= 0 ? '+' : ''}₹{netPnL.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase tracking-widest block text-right">Executions</span>
                    <span className="text-gray-800 font-extrabold text-sm">{pTrades.length}</span>
                  </div>
                </div>
              </div>

              {/* Conditions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">Entry Criteria</span>
                  <p className="p-2.5 bg-white border border-gray-200/60 rounded-lg text-gray-700 font-medium">
                    {p.entryConditions || 'No custom entry conditions specified.'}
                  </p>
                </div>
                <div>
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block mb-1">Exit Targets</span>
                  <p className="p-2.5 bg-white border border-gray-200/60 rounded-lg text-gray-700 font-medium">
                    {p.exitConditions || 'No custom exit conditions specified.'}
                  </p>
                </div>
              </div>

              {/* Rules vs Checklist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs border-t border-gray-200/30 pt-3">
                {/* Mechanical Rules */}
                <div className="space-y-2">
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Mechanical Rules Checklist</span>
                  <ul className="space-y-1.5">
                    {p.rules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-gray-600 font-medium">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Pre-trade Checklist */}
                <div className="space-y-2">
                  <span className="text-[9px] text-gray-400 uppercase tracking-wider block">Pre-Trade Validation Questions</span>
                  <ul className="space-y-1.5">
                    {p.checklist.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-gray-600 font-medium">
                        <HelpCircle className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
