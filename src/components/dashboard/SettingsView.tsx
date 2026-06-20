'use intelligence';

import React, { useState } from 'react';
import { 
  User, 
  Briefcase, 
  ShieldCheck,
  AlertTriangle,
  Trash2
} from 'lucide-react';
import { useStore } from '@/lib/store';

export default function SettingsView() {
  const { resetAllData } = useStore();
  const profile = {
    name: 'Inamul M.',
    email: 'inamul@craact.com',
    role: 'Principal Quant Trader',
    currency: 'Indian Rupee (₹)',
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
              <span className="text-[9px] text-gray-400 uppercase">Default Currency</span>
              <p className="font-bold text-gray-800 mt-0.5">{profile.currency}</p>
            </div>
          </div>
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
          Resetting all data will wipe out all custom trades, ledger entries, bank accounts, and goals, restoring the application back to pristine demo state. This action is irreversible.
        </p>
        <button
          onClick={() => {
            if (confirm('Are you absolutely sure you want to reset all ZellaOS data back to default? All custom trades and transfers will be lost.')) {
              resetAllData();
              alert('ZellaOS data has been reset to default.');
            }
          }}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset All Data</span>
        </button>
      </div>
    </div>
  );
}
