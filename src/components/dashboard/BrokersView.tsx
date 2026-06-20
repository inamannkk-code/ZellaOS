'use intelligence';

import React, { useState } from 'react';
import { 
  Briefcase, 
  Plus, 
  FileSpreadsheet, 
  FileUp, 
  CheckCircle, 
  AlertCircle, 
  Play,
  RotateCcw,
  Sparkles,
  Filter
} from 'lucide-react';
import { useStore, getFilteredBrokers } from '@/lib/store';

interface BrokersViewProps {
  openActionModal: (type: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal' | 'import') => void;
}

export default function BrokersView({ openActionModal }: BrokersViewProps) {
  const store = useStore();
  const { selectedBrokerId, setSelectedBrokerId, importTrades } = store;
  const filteredBrokers = getFilteredBrokers(store);
  
  // Importer state
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importStep, setImportStep] = useState<'upload' | 'mapping' | 'preview' | 'success'>('upload');
  
  // Simulated parsed trades
  const [previewTrades, setPreviewTrades] = useState([
    { date: '2026-06-20T09:15:00Z', symbol: 'SBIN', setup: 'Momentum Breakout', side: 'BUY' as 'BUY' | 'SELL', quantity: 200, entryPrice: 590.0, exitPrice: 602.0, pnl: 2400.0, rr: 2.0, brokerId: 'b1', status: 'CLOSED' as const, tags: ['Imported', 'Nifty50'] },
    { date: '2026-06-20T10:30:00Z', symbol: 'TATASTEEL', setup: 'Momentum Breakout', side: 'BUY' as 'BUY' | 'SELL', quantity: 500, entryPrice: 112.0, exitPrice: 110.5, pnl: -750.0, rr: 1.5, brokerId: 'b1', status: 'CLOSED' as const, tags: ['Imported'] },
    { date: '2026-06-20T11:45:00Z', symbol: 'RELIANCE', setup: 'Momentum Breakout', side: 'BUY' as 'BUY' | 'SELL', quantity: 50, entryPrice: 2460.0, exitPrice: 2490.0, pnl: 1500.0, rr: 2.0, brokerId: 'b1', status: 'CLOSED' as const, tags: ['Imported', 'Nifty50'] },
  ]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      setImportStep('mapping');
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setImportStep('mapping');
    }
  };

  const triggerImport = () => {
    // Inject broker mapping to currently selected preview broker
    const targetBrokerId = selectedBrokerId === 'all' ? filteredBrokers[0].id : selectedBrokerId;
    const finalTrades = previewTrades.map(t => ({
      ...t,
      brokerId: targetBrokerId
    }));
    
    importTrades(finalTrades);
    setImportStep('success');
  };

  const resetImporter = () => {
    setSelectedFile(null);
    setImportStep('upload');
  };

  return (
    <div className="space-y-8">
      {/* ================== ACTIVE BROKER LIST ================== */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Linked Trading Portals</h3>
            <p className="text-[10px] text-gray-400 font-medium">Click a broker card to set the global dashboard filter</p>
          </div>
          
          <button 
            onClick={() => openActionModal('broker')}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[11px] font-bold text-gray-600 shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600" />
            <span>Add Broker</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* "All Brokers" Filter Card */}
          <div 
            onClick={() => setSelectedBrokerId('all')}
            className={`p-5 rounded-2xl cursor-pointer text-left transition-all ${
              selectedBrokerId === 'all'
                ? 'bg-emerald-50 border-2 border-emerald-500 shadow-md shadow-emerald-500/5'
                : 'bg-gray-50 border border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Aggregation</span>
              {selectedBrokerId === 'all' && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-700 uppercase bg-emerald-100 px-1.5 py-0.5 rounded">
                  <Filter className="w-3 h-3" /> Active Filter
                </span>
              )}
            </div>
            <h4 className="text-lg font-black text-gray-800">All Consolidated Demats</h4>
            <p className="text-xs text-gray-400 mt-1 font-semibold">Aggregate metrics of all accounts combined</p>
          </div>

          {/* Broker items */}
          {filteredBrokers.map((broker) => {
            const isSelected = selectedBrokerId === broker.id;
            return (
              <div
                key={broker.id}
                onClick={() => setSelectedBrokerId(broker.id)}
                className={`p-5 rounded-2xl cursor-pointer text-left transition-all space-y-3 ${
                  isSelected
                    ? 'bg-emerald-50 border-2 border-emerald-500 shadow-md shadow-emerald-500/5'
                    : 'bg-gray-50 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-gray-800">{broker.name}</span>
                  {isSelected && (
                    <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-700 uppercase bg-emerald-100 px-1.5 py-0.5 rounded">
                      <Filter className="w-3 h-3" /> Active Filter
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs border-t border-gray-200/50 pt-2 font-medium">
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Capital</span>
                    <p className="font-extrabold text-gray-800">₹{broker.currentCapital.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Win Rate</span>
                    <p className="font-extrabold text-gray-800">{broker.winRate}%</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">PnL</span>
                    <p className={`font-extrabold ${broker.totalPnL >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {broker.totalPnL >= 0 ? '+' : ''}₹{broker.totalPnL.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 uppercase">Drawdown</span>
                    <p className="font-extrabold text-red-600">-{broker.drawdown}%</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================== TRADE IMPORT ENGINE ================== */}
      <div 
        onClick={() => openActionModal('import')}
        className="bg-gray-50 border border-gray-200 hover:border-emerald-500/30 rounded-2xl p-8 cursor-pointer text-center space-y-3 transition-all hover:bg-emerald-50/10 group"
      >
        <FileSpreadsheet className="w-10 h-10 text-gray-400 group-hover:text-emerald-600 mx-auto transition-colors" />
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider group-hover:text-emerald-700 transition-colors">
          Launch Bulk Statement Importer
        </h3>
        <p className="text-[11px] text-gray-400 max-w-md mx-auto leading-relaxed">
          Click here to upload your Zerodha, Groww, Dhan, Upstox, or Angel One statements (CSV, Excel).
          Trades will be auto-paired and populated across all analytics, demat portfolios, and net worth dashboards instantly.
        </p>
      </div>
    </div>
  );
}
