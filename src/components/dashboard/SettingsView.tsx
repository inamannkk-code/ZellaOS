'use intelligence';

import React, { useState } from 'react';
import { 
  User, 
  Briefcase, 
  ShieldCheck,
  AlertTriangle,
  Trash2,
  X
} from 'lucide-react';
import { useStore } from '@/lib/store';

export default function SettingsView() {
  const { resetSelectiveData, currentUser, subscription, currency } = useStore();
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetOptions, setResetOptions] = useState({
    trades: true,
    treasury: true,
    brokers: true,
    goals: true,
    playbooks: true
  });
  
  const isFreePlan = !subscription || subscription.planId === 'free' || subscription.plan?.id === 'free';

  const profile = {
    name: currentUser?.username || 'Inamul M.',
    email: currentUser?.email || 'inamul@craact.com',
    role: currentUser?.role === 'ADMIN' ? 'Administrator' : 'Principal Quant Trader',
    currency: currency === 'INR' ? 'Indian Rupee (₹)' : `${currency} Account`,
    workspace: 'Craact Technologies (OPC) Private Limited'
  };

  const [apiConnections, setApiConnections] = useState({
    zerodha: true,
    dhan: true,
    groww: false,
    upstox: false,
    angelone: false
  });

  const toggleConnection = (key: keyof typeof apiConnections) => {
    setApiConnections(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  return (
    <div className="space-y-8 text-left">
      <div>
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">System Settings</h3>
        <p className="text-[10px] text-gray-400 font-medium">Configure your workspace defaults, secure API demat connections, and profile parameters</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="lg:col-span-1 bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-4">
          <h4 className="font-extrabold text-xs text-gray-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-200/50 pb-2">
            <User className="w-4 h-4 text-emerald-600" /> User Profile Info
          </h4>
          
          <div className="space-y-3 text-xs font-medium">
            <div>
              <span className="text-[9px] text-gray-400 uppercase">Trader Name</span>
              <p className="font-bold text-gray-800 mt-0.5">{profile.name}</p>
            </div>
            <div>
              <span className="text-[9px] text-gray-400 uppercase">Email Workspace</span>
              <p className="font-bold text-gray-800 mt-0.5">{profile.email}</p>
            </div>
            <div>
              <span className="text-[9px] text-gray-400 uppercase">Role</span>
              <p className="font-bold text-gray-800 mt-0.5">{profile.role}</p>
            </div>
            <div>
              <span className="text-[9px] text-gray-400 uppercase">Subscription Plan</span>
              <p className="font-bold mt-0.5 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block text-[10px] uppercase font-black tracking-wider">
                {subscription?.plan?.name || 'Free Tier'}
              </p>
            </div>
            <div>
              <span className="text-[9px] text-gray-400 uppercase">Default Currency</span>
              <p className="font-bold text-gray-800 mt-0.5">{profile.currency}</p>
            </div>
          </div>

          {/* Conditional Upgrade Promo Card for Free Tier users only */}
          {isFreePlan && (
            <div className="mt-4 p-4 bg-gradient-to-r from-amber-500/10 to-amber-600/5 border border-amber-200 rounded-xl space-y-2">
              <span className="text-[8px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">
                Upgrade Recommendation
              </span>
              <h5 className="text-[11px] font-bold text-gray-800">Configure ZellaOS Active Trader Pro</h5>
              <p className="text-[9px] text-gray-500 font-semibold leading-relaxed">
                Unlock all 45+ Trade Journal KPIs, live chatbot coach triggers, and statement file vaults.
              </p>
              <button 
                onClick={() => {
                  alert("Please navigate to Admin Console -> Subscribers Directory to promote your account subscription tier.");
                }}
                className="w-full mt-2 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold transition-all shadow-xs cursor-pointer"
              >
                Go to Upgrade Center
              </button>
            </div>
          )}
        </div>

        {/* Demat Link Manager */}
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs space-y-4">
          <h4 className="font-extrabold text-xs text-gray-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-200/50 pb-2">
            <Briefcase className="w-4 h-4 text-emerald-600" /> Automated API demat syncs
          </h4>
          
          <p className="text-xs text-gray-500 leading-relaxed">
            Link your active Indian brokers to pull trade executions automatically. This requires signing into kite/dhan developer endpoints:
          </p>

          <div className="space-y-3">
            {[
              { key: 'zerodha', name: 'Zerodha Kite Connect API' },
              { key: 'dhan', name: 'Dhan Super API' },
              { key: 'groww', name: 'Groww API link' },
              { key: 'upstox', name: 'Upstox Developer link' },
              { key: 'angelone', name: 'Angel One SmartAPI' }
            ].map((broker) => {
              const connected = apiConnections[broker.key as keyof typeof apiConnections];
              return (
                <div key={broker.key} className="p-3 bg-white border border-gray-200/80 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <h5 className="font-bold text-gray-800">{broker.name}</h5>
                    <span className="text-[9px] text-gray-400 font-semibold">
                      {connected ? 'Automated daily fetch active' : 'API tokens not linked'}
                    </span>
                  </div>
                  
                  <button 
                    onClick={() => toggleConnection(broker.key as keyof typeof apiConnections)}
                    className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all ${
                      connected
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {connected ? 'Connected' : 'Link API'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>


      {/* Security Compliance info */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs flex items-center gap-3">
        <ShieldCheck className="w-8 h-8 text-emerald-600 bg-emerald-50 p-1.5 rounded-lg flex-shrink-0" />
        <div>
          <h4 className="font-bold text-xs text-gray-800">SOC2 Ready Security Architecture</h4>
          <p className="text-[10px] text-gray-500 leading-relaxed font-semibold mt-0.5">
            ZellaOS utilizes Row Level Security (RLS) on Postgres tables, Clerk isolated session management, and bank-grade encryption algorithms. Your API credentials and trading logs are strictly confidential.
          </p>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50/50 border border-red-200/80 rounded-2xl p-5 shadow-xs space-y-4">
        <h4 className="font-extrabold text-xs text-red-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-red-200/50 pb-2">
          <AlertTriangle className="w-4 h-4" /> Danger Zone
        </h4>
        <p className="text-xs text-red-600 leading-relaxed font-semibold">
          Resetting data will wipe out custom records for selected modules. This action is irreversible.
        </p>
        <button
          onClick={() => setResetModalOpen(true)}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset Workspace Data</span>
        </button>
      </div>

      {/* Selective Data Reset Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 bg-[#07090c]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-in fade-in zoom-in-95 duration-150">
            <button 
              onClick={() => setResetModalOpen(false)}
              className="absolute top-4 right-4 p-1 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-4 text-slate-800">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h3 className="text-sm font-bold text-gray-800">Selective Workspace Reset</h3>
            </div>

            <p className="text-xs text-gray-500 mb-6 font-medium">
              Select the specific modules you wish to reset. This action is irreversible and will delete all custom records in the chosen areas.
            </p>

            <div className="space-y-3 mb-6">
              {[
                { key: 'trades', label: 'Trades & Performance Analytics', desc: 'Clears imported executions, FIFO lots, holdings, and snapshots.' },
                { key: 'treasury', label: 'Treasury & Bank Accounts', desc: 'Clears accounts, deposits, withdrawals, and capital records.' },
                { key: 'brokers', label: 'Broker Platforms & Credentials', desc: 'Unlinks linked broker profiles and access tokens.' },
                { key: 'goals', label: 'Trading Goals & Targets', desc: 'Clears active/inactive consistency and growth targets.' },
                { key: 'playbooks', label: 'Trading Playbooks & Setups', desc: 'Deletes custom strategy definitions and playbook rules.' }
              ].map((opt) => (
                <label key={opt.key} className="flex items-start gap-3 p-3 bg-gray-50 hover:bg-gray-100/70 border border-gray-200/80 rounded-xl cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={resetOptions[opt.key as keyof typeof resetOptions]}
                    onChange={() => setResetOptions(prev => ({ ...prev, [opt.key]: !prev[opt.key as keyof typeof resetOptions] }))}
                    className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="block text-xs font-bold text-gray-700">{opt.label}</span>
                    <span className="block text-[10px] text-gray-400 font-semibold mt-0.5">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setResetModalOpen(false)}
                className="flex-1 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const selectedCount = Object.values(resetOptions).filter(Boolean).length;
                  if (selectedCount === 0) {
                    alert('Please select at least one module to reset.');
                    return;
                  }
                  if (confirm(`Are you sure you want to reset the selected (${selectedCount}) module(s)? This will delete all custom entries.`)) {
                    resetSelectiveData(resetOptions);
                    setResetModalOpen(false);
                    alert('Selected modules have been successfully reset.');
                  }
                }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex justify-center items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
