'use intelligence';

import React, { useState } from 'react';
import { 
  Landmark, 
  ArrowLeftRight, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Wallet, 
  Plus, 
  Layers,
  ArrowRight
} from 'lucide-react';
import { useStore, getFilteredBrokers, getFilteredLedger } from '@/lib/store';

interface TreasuryViewProps {
  openActionModal: (type: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal') => void;
}

export default function TreasuryView({ openActionModal }: TreasuryViewProps) {
  const store = useStore();
  const { bankAccounts, netWorth, selectedBrokerId, adjustBankAccountBalance } = store;
  const filteredBrokers = getFilteredBrokers(store);
  const filteredLedger = getFilteredLedger(store);

  const [adjustingAccountId, setAdjustingAccountId] = useState<string | null>(null);
  const [newBalanceVal, setNewBalanceVal] = useState<string>('');
  const [adjustNotes, setAdjustNotes] = useState<string>('');

  // 1. Calculations
  const unallocatedCapital = bankAccounts.reduce((sum, ba) => sum + ba.currentBalance, 0);
  const allocatedCapital = filteredBrokers
    .filter(b => selectedBrokerId === 'all' || b.id === selectedBrokerId)
    .reduce((sum, b) => sum + b.currentCapital, 0);
  const totalCapital = unallocatedCapital + allocatedCapital;

  // Monthly inflows (External deposits)
  const monthlyInflows = filteredLedger
    .filter(l => l.fromAccountName === 'External Deposit')
    .reduce((sum, l) => sum + l.amount, 0);

  // Monthly outflows (External withdrawals)
  const monthlyOutflows = filteredLedger
    .filter(l => l.toAccountName === 'External Withdrawal')
    .reduce((sum, l) => sum + l.amount, 0);

  return (
    <div className="space-y-8">
      {/* ================== CAPITAL INTELLIGENCE HEADER ================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Total Net Capital</span>
            <div className="text-2xl font-extrabold text-gray-800">₹{totalCapital.toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-gray-500 mt-1 block">Liquid cash + demat balance</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Allocated Capital</span>
            <div className="text-2xl font-extrabold text-gray-800">₹{allocatedCapital.toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-gray-500 mt-1 block">Deployed to Brokers ({Math.round((allocatedCapital / totalCapital) * 100)}%)</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Unallocated Cash</span>
            <div className="text-2xl font-extrabold text-gray-800">₹{unallocatedCapital.toLocaleString('en-IN')}</div>
            <span className="text-[10px] text-gray-500 mt-1 block">In bank accounts ({Math.round((unallocatedCapital / totalCapital) * 100)}%)</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Landmark className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ================== VISUAL FLOW (CUSTOM SANKEY-LIKE SYSTEM) ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-6 flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-emerald-600" />
          Capital Flow Intelligence
        </h3>
        
        {/* Custom Sankey visualization */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative p-4 bg-white border border-gray-200/60 rounded-xl">
          {/* Source node column */}
          <div className="flex flex-col gap-3 w-full md:w-52">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Bank accounts</span>
            {bankAccounts.slice(0, 3).map((ba) => (
              <div key={ba.id} className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium hover:border-emerald-500/30 transition-all">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-gray-700">{ba.bankName}</span>
                  <span className="text-gray-400 text-[10px] font-normal">Source</span>
                </div>
                <div className="text-gray-900 font-extrabold">₹{ba.currentBalance.toLocaleString('en-IN')}</div>
              </div>
            ))}
          </div>

          {/* Flows connector arrows */}
          <div className="hidden md:flex flex-col items-center justify-center text-gray-300 gap-16 py-6 select-none">
            <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold uppercase">
              <span>Allocate</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold uppercase">
              <span>Allocate</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Central Wallet Node */}
          <div className="w-full md:w-52 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center shadow-inner py-6">
            <span className="text-[9px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">Trading Pool Reserve</span>
            <div className="text-xl font-black text-emerald-900">
              ₹{bankAccounts.find(ba => ba.bankName === 'Trading Wallet')?.currentBalance.toLocaleString('en-IN') || '0'}
            </div>
            <p className="text-[10px] text-emerald-600 mt-2 font-medium">Core allocation hub</p>
          </div>

          {/* Flows connector arrows */}
          <div className="hidden md:flex flex-col items-center justify-center text-gray-300 gap-16 py-6 select-none">
            <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold uppercase">
              <span>Deploy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-bold uppercase">
              <span>Deploy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Destination node column */}
          <div className="flex flex-col gap-3 w-full md:w-52">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Broker demats</span>
            {filteredBrokers.map((b) => {
              const isSelected = selectedBrokerId === b.id;
              return (
                <div 
                  key={b.id} 
                  className={`p-3 rounded-lg text-xs font-medium transition-all ${
                    isSelected 
                      ? 'bg-emerald-50 border-2 border-emerald-500 shadow-sm shadow-emerald-500/5' 
                      : 'bg-gray-50 border border-gray-200 hover:border-emerald-500/30'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-gray-700">{b.name}</span>
                    {isSelected ? (
                      <span className="text-emerald-700 text-[9px] font-extrabold bg-emerald-100 px-1 py-0.2 rounded uppercase">Filter</span>
                    ) : (
                      <span className="text-gray-400 text-[10px] font-normal">Active</span>
                    )}
                  </div>
                  <div className="text-gray-900 font-extrabold">₹{b.currentCapital.toLocaleString('en-IN')}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================== BANK ACCOUNTS & ACTIONS ================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Linked Banking Ledgers</h3>
            <button 
              onClick={() => openActionModal('bank')}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-[11px] font-bold text-gray-600 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Link Account</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bankAccounts.map((ba) => {
              const isAdjusting = adjustingAccountId === ba.id;
              return (
                <div key={ba.id} className="p-4 bg-white border border-gray-200/80 rounded-xl shadow-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm text-gray-800">{ba.bankName}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-bold text-gray-700">{ba.accountNickname}</span>
                        <span className="text-[10px] text-gray-400 font-semibold">• {ba.purpose}</span>
                      </div>
                    </div>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold uppercase">
                      Active
                    </span>
                  </div>
                  
                  {isAdjusting ? (
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        adjustBankAccountBalance(ba.id, Number(newBalanceVal), adjustNotes);
                        setAdjustingAccountId(null);
                      }}
                      className="space-y-2 pt-2 border-t border-gray-100"
                    >
                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-0.5">Adjust Balance (₹)</label>
                          <input 
                            type="number" 
                            required
                            className="w-full px-2 py-1 text-xs rounded border border-gray-200 outline-none font-bold text-gray-700 bg-white"
                            value={newBalanceVal}
                            onChange={(e) => setNewBalanceVal(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-extrabold text-gray-400 uppercase mb-0.5">Notes / Reason</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Personal withdrawal"
                            className="w-full px-2 py-1 text-xs rounded border border-gray-200 outline-none font-medium text-gray-600 bg-white"
                            value={adjustNotes}
                            onChange={(e) => setAdjustNotes(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5 pt-1">
                        <button 
                          type="button"
                          onClick={() => setAdjustingAccountId(null)}
                          className="px-2 py-1 text-[9px] font-extrabold text-gray-500 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 rounded transition-all uppercase cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button 
                          type="submit"
                          className="px-2 py-1 text-[9px] font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-all uppercase cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex justify-between items-end pt-1">
                      <div className="text-lg font-black text-gray-900">
                        ₹{ba.currentBalance.toLocaleString('en-IN')}
                      </div>
                      <button
                        onClick={() => {
                          setAdjustingAccountId(ba.id);
                          setNewBalanceVal(String(ba.currentBalance));
                          setAdjustNotes('Personal Withdrawal');
                        }}
                        className="px-2 py-1 text-[9px] font-extrabold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded transition-all uppercase cursor-pointer"
                      >
                        Adjust
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Treasury flow summary widgets */}
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Capital Inflow Intelligence</h3>
            
            <div className="p-4 bg-white border border-gray-200/85 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold text-gray-400">Monthly Inflows</span>
                <div className="text-lg font-extrabold text-emerald-600">+₹{monthlyInflows.toLocaleString('en-IN')}</div>
              </div>
              <ArrowDownLeft className="w-8 h-8 text-emerald-600 bg-emerald-50 p-1.5 rounded-lg" />
            </div>

            <div className="p-4 bg-white border border-gray-200/85 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold text-gray-400">Monthly Outflows</span>
                <div className="text-lg font-extrabold text-red-600">-₹{monthlyOutflows.toLocaleString('en-IN')}</div>
              </div>
              <ArrowUpRight className="w-8 h-8 text-red-600 bg-red-50 p-1.5 rounded-lg" />
            </div>
          </div>

          <button 
            onClick={() => openActionModal('transfer')}
            className="w-full mt-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-center text-xs font-bold text-white shadow-md shadow-emerald-500/10 transition-all flex items-center justify-center gap-1.5"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Record Transfer Allocation</span>
          </button>
        </div>
      </div>

      {/* ================== NET WORTH MODULE (WEALTH INTELLIGENCE) ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4 text-left">
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Net Worth Tracking & Wealth Intelligence</h3>
            <p className="text-[10px] text-gray-400 font-medium">Consolidated asset accounting across savings, investments, commodities, and cash</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Total Net Worth</span>
            <span className="text-base font-black text-emerald-600">
              ₹{netWorth.reduce((sum, item) => sum + item.value, 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6 text-left">
          {Array.from(new Set(netWorth.map(n => n.category))).map((cat) => {
            const catSum = netWorth.filter(n => n.category === cat).reduce((sum, n) => sum + n.value, 0);
            return (
              <div key={cat} className="p-3 bg-white border border-gray-200/80 rounded-xl">
                <span className="text-[9px] text-gray-400 uppercase font-semibold">{cat}</span>
                <p className="font-extrabold text-gray-800 text-xs mt-1">₹{catSum.toLocaleString('en-IN')}</p>
              </div>
            );
          })}
        </div>

        {/* Visual Wealth allocation bar */}
        <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden flex">
          {Array.from(new Set(netWorth.map(n => n.category))).map((cat, idx) => {
            const total = netWorth.reduce((sum, item) => sum + item.value, 0);
            const catSum = netWorth.filter(n => n.category === cat).reduce((sum, n) => sum + n.value, 0);
            const width = (catSum / total) * 100;
            
            // Grayscale / Emerald blocks
            const bgColors = [
              'bg-emerald-600',
              'bg-gray-400',
              'bg-emerald-400',
              'bg-gray-300',
              'bg-emerald-500',
              'bg-gray-500',
              'bg-gray-600'
            ];
            
            return (
              <div 
                key={cat}
                style={{ width: `${width}%` }} 
                className={`${bgColors[idx % bgColors.length]} h-full transition-all duration-300`}
                title={`${cat}: ${Math.round(width)}%`}
              />
            );
          })}
        </div>
        
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-[10px] text-gray-400 font-semibold justify-center">
          {Array.from(new Set(netWorth.map(n => n.category))).map((cat, idx) => {
            const total = netWorth.reduce((sum, item) => sum + item.value, 0);
            const catSum = netWorth.filter(n => n.category === cat).reduce((sum, n) => sum + n.value, 0);
            const pct = Math.round((catSum / total) * 100);
            const textColors = [
              'text-emerald-600',
              'text-gray-400',
              'text-emerald-500',
              'text-gray-500',
              'text-emerald-700',
              'text-gray-600',
              'text-gray-700'
            ];
            return (
              <div key={cat} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${textColors[idx % textColors.length].replace('text', 'bg')}`}></span>
                <span>{cat} ({pct}%)</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================== CAPITAL LEDGER LOGS ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4">Capital Allocation Ledger</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600">
            <thead>
              <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[9px] font-bold">
                <th className="py-2">Date</th>
                <th>From Account</th>
                <th>To Account</th>
                <th>Notes / Purpose</th>
                <th className="text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredLedger.map((l) => (
                <tr key={l.id} className="hover:bg-gray-100/50 transition-colors">
                  <td className="py-2.5">{l.date}</td>
                  <td className="text-gray-800">{l.fromAccountName}</td>
                  <td className="text-gray-800">{l.toAccountName}</td>
                  <td className="text-gray-400">{l.notes}</td>
                  <td className="text-right font-bold text-gray-900">
                    ₹{l.amount.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
