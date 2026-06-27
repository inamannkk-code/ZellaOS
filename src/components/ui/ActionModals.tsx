'use intelligence';

import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Landmark, Briefcase, ArrowLeftRight, Target, PlusCircle, AlertCircle, Upload, Sparkles, CheckCircle, FileSpreadsheet, Save, Calendar, List, Eye } from 'lucide-react';
import { useStore } from '@/lib/store';
import * as XLSX from 'xlsx';

const getShortLabel = (key: string) => {
  const labels: Record<string, string> = {
    symbol: 'Symbol',
    side: 'Side',
    quantity: 'Quantity',
    price: 'Entry Price',
    exit_price: 'Exit Price',
    trade_date: 'Trade Date',
    exit_date: 'Exit Date',
    pnl: 'PnL',
    setup: 'Strategy',
    brokerage: 'Brokerage',
    stop_loss: 'Stop Loss',
    take_profit: 'Take Profit',
    rr: 'Risk-Reward',
    capital: 'Capital',
    broker: 'Broker',
    notes: 'Notes'
  };
  return labels[key] || key;
};

const CORE_IMPORT_FIELDS = [
  { key: 'symbol', label: 'Symbol / Ticker / Instrument', required: true },
  { key: 'side', label: 'Side (BUY/SELL)', required: true },
  { key: 'quantity', label: 'Quantity / Volume', required: true },
  { key: 'price', label: 'Entry Price', required: true },
  { key: 'exit_price', label: 'Exit Price (Optional)', required: false },
  { key: 'trade_date', label: 'Trade Date / Time', required: true },
  { key: 'exit_date', label: 'Exit Date (Optional)', required: false },
  { key: 'pnl', label: 'PnL / Profit (Optional)', required: false },
  { key: 'setup', label: 'Strategy / Setup (Optional)', required: false },
  { key: 'brokerage', label: 'Brokerage / Fees (Optional)', required: false },
  { key: 'stop_loss', label: 'Stop Loss (Optional)', required: false },
  { key: 'take_profit', label: 'Take Profit (Optional)', required: false },
  { key: 'rr', label: 'Risk-Reward Ratio (Optional)', required: false },
  { key: 'capital', label: 'Capital Deployed (Optional)', required: false },
  { key: 'broker', label: 'Execution Broker (Optional)', required: false },
  { key: 'notes', label: 'Trade Notes (Optional)', required: false }
];

interface ActionModalsProps {
  activeModal: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal' | 'import' | null;
  onClose: () => void;
}

export default function ActionModals({ activeModal, onClose }: ActionModalsProps) {
  const { 
    brokers, 
    bankAccounts, 
    addTrade, 
    transferCapital, 
    addBankAccount, 
    addBroker, 
    addGoal,
    playbooks,
    addImportBatch,
    setDateRangeFilter
  } = useStore();

  const [errorMsg, setErrorMsg] = useState('');

  // 1. Trade Form State
  const [tradeForm, setTradeForm] = useState({
    symbol: '',
    side: 'BUY' as 'BUY' | 'SELL',
    quantity: '',
    entryPrice: '',
    exitPrice: '',
    setup: 'Momentum Breakout',
    brokerId: brokers[0]?.id || '',
    rr: '2.0',
    tags: '',
    notes: '',
    emotion: 'Disciplined',
    mistakes: [] as string[],
    lessonsLearned: ''
  });

  // 2. Transfer Form State
  const [transferForm, setTransferForm] = useState({
    fromAccount: bankAccounts[0]?.accountNickname || 'External Deposit',
    toAccount: brokers[0]?.name || '',
    amount: '',
    date: '2026-06-20',
    notes: ''
  });

  // 3. Bank Form State
  const [bankForm, setBankForm] = useState({
    bankName: 'HDFC',
    accountNickname: '',
    purpose: 'Core Wealth Reserve',
    initialBalance: ''
  });

  // 4. Broker Form State
  const [brokerForm, setBrokerForm] = useState({
    name: 'Zerodha',
    initialCapital: ''
  });

  // 5. Goal Form State
  const [goalForm, setGoalForm] = useState({
    title: '',
    type: 'PROFIT' as 'PROFIT' | 'DRAWDOWN' | 'TRADES_LIMIT' | 'GROWTH',
    targetValue: '',
    timeframe: 'MONTHLY' as 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY',
    startDate: '2026-06-20',
    endDate: '2026-07-20'
  });

  // 6. Statement Importer State
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importStep, setImportStep] = useState<'upload' | 'mapping' | 'preview' | 'success'>('upload');
  const [importBrokerId, setImportBrokerId] = useState(brokers[0]?.id || '');
  const [previewTrades, setPreviewTrades] = useState<any[]>([]);
  const [confidenceScore, setConfidenceScore] = useState<number>(0);
  const [diagnosticsText, setDiagnosticsText] = useState<string>('');
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>({});
  const [columnConfidence, setColumnConfidence] = useState<Record<string, number>>({});
  const [editingFields, setEditingFields] = useState<Record<string, boolean>>({});
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [autoMappedAll, setAutoMappedAll] = useState<boolean>(false);
  const [rawExecutionsCount, setRawExecutionsCount] = useState<number>(0);
  const [detectedBrokerName, setDetectedBrokerName] = useState<string>('Custom Broker');
  const [detectedBrokerConfidence, setDetectedBrokerConfidence] = useState<number>(80);
  const [rawGridPreview, setRawGridPreview] = useState<any[][]>([]);
  const [importPortfolioTrades, setImportPortfolioTrades] = useState<any[]>([]);

  // Synchronize dynamic lists on modal open
  React.useEffect(() => {
    if (activeModal === 'transfer') {
      setTransferForm({
        fromAccount: bankAccounts[0]?.accountNickname || 'External Deposit',
        toAccount: brokers[0]?.name || 'External Withdrawal',
        amount: '',
        date: '2026-06-20',
        notes: ''
      });
    } else if (activeModal === 'trade') {
      setTradeForm({
        symbol: '',
        side: 'BUY',
        quantity: '',
        entryPrice: '',
        exitPrice: '',
        setup: 'Momentum Breakout',
        brokerId: brokers[0]?.id || '',
        rr: '2.0',
        tags: '',
        notes: '',
        emotion: 'Disciplined',
        mistakes: [],
        lessonsLearned: ''
      });
    } else if (activeModal === 'import') {
      setImportBrokerId(brokers[0]?.id || '');
      setSelectedFile(null);
      setImportStep('upload');
      setPreviewTrades([]);
      setConfidenceScore(0);
      setDiagnosticsText('');
      setDetectedColumns([]);
      setColumnMappings({});
      setColumnConfidence({});
      setEditingFields({});
      setRawExecutionsCount(0);
      setIsUploading(false);
    }
    setErrorMsg('');
  }, [activeModal, bankAccounts, brokers]);

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeForm.symbol || !tradeForm.quantity || !tradeForm.entryPrice || !tradeForm.exitPrice) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }
    
    const qty = parseInt(tradeForm.quantity);
    const entry = parseFloat(tradeForm.entryPrice);
    const exit = parseFloat(tradeForm.exitPrice);
    
    // Auto-calculate PnL
    const pnl = tradeForm.side === 'BUY' 
      ? (exit - entry) * qty 
      : (entry - exit) * qty;

    addTrade({
      date: new Date().toISOString(),
      symbol: tradeForm.symbol.toUpperCase(),
      setup: tradeForm.setup,
      side: tradeForm.side,
      quantity: qty,
      entryPrice: entry,
      exitPrice: exit,
      pnl,
      rr: parseFloat(tradeForm.rr) || 2.0,
      brokerId: tradeForm.brokerId,
      status: 'CLOSED',
      tags: tradeForm.tags.split(',').map(t => t.trim()).filter(Boolean),
      notes: tradeForm.notes,
      emotion: tradeForm.emotion,
      mistakes: tradeForm.mistakes,
      lessonsLearned: tradeForm.lessonsLearned,
      screenshots: []
    });
    
    onClose();
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const amt = parseFloat(transferForm.amount);
    if (!transferForm.fromAccount || !transferForm.toAccount || isNaN(amt) || amt <= 0) {
      setErrorMsg('Please enter a valid amount and selection.');
      return;
    }

    if (transferForm.fromAccount === transferForm.toAccount) {
      setErrorMsg('Source and destination accounts must be different.');
      return;
    }

    const success = transferCapital(
      transferForm.fromAccount,
      transferForm.toAccount,
      amt,
      transferForm.date,
      transferForm.notes
    );

    if (success) {
      onClose();
    } else {
      setErrorMsg('Insufficient funds in the source account.');
    }
  };

  const handleBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = parseFloat(bankForm.initialBalance);
    if (!bankForm.accountNickname || isNaN(bal)) {
      setErrorMsg('Please enter account nickname and initial balance.');
      return;
    }
    addBankAccount({
      bankName: bankForm.bankName,
      accountNickname: bankForm.accountNickname,
      purpose: bankForm.purpose,
      initialBalance: bal
    });
    onClose();
  };

  const handleBrokerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cap = parseFloat(brokerForm.initialCapital);
    if (isNaN(cap)) {
      setErrorMsg('Please specify initial capital.');
      return;
    }
    addBroker({
      name: brokerForm.name,
      initialCapital: cap
    });
    onClose();
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetVal = parseFloat(goalForm.targetValue);
    if (!goalForm.title || isNaN(targetVal)) {
      setErrorMsg('Please specify goal title and target value.');
      return;
    }
    addGoal({
      title: goalForm.title,
      type: goalForm.type,
      targetValue: targetVal,
      timeframe: goalForm.timeframe,
      startDate: goalForm.startDate,
      endDate: goalForm.endDate
    });
    onClose();
  };

  const toggleMistake = (mistake: string) => {
    setTradeForm(prev => {
      const list = prev.mistakes.includes(mistake)
        ? prev.mistakes.filter(m => m !== mistake)
        : [...prev.mistakes, mistake];
      return { ...prev, mistakes: list };
    });
  };

  // ================== STATEMENT IMPORTER LOGIC ==================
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
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      processFile(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      processFile(file);
    }
  };

  const resetImporter = () => {
    setSelectedFile(null);
    setImportStep('upload');
    setPreviewTrades([]);
    setConfidenceScore(0);
    setDiagnosticsText('');
    setDetectedColumns([]);
    setColumnMappings({});
    setColumnConfidence({});
    setEditingFields({});
    setRawExecutionsCount(0);
    setIsUploading(false);
    setAutoMappedAll(false);
    setDetectedBrokerName('Custom Broker');
    setDetectedBrokerConfidence(80);
    setRawGridPreview([]);
    setImportPortfolioTrades([]);
  };

  const processFile = async (file: File, updatedMappings: Record<string, string> = {}) => {
    setIsUploading(true);
    setErrorMsg('');
    try {
      const formData = new FormData();
      formData.set('file', file);
      if (Object.keys(updatedMappings).length > 0) {
        formData.set('customMappings', JSON.stringify(updatedMappings));
      }
      
      const response = await fetch('/api/import', {
        method: 'POST',
        body: formData
      });
      
      const result = await response.json();
      if (result.success) {
        setConfidenceScore(result.confidenceScore);
        setDiagnosticsText(result.diagnostics || '');
        setDetectedColumns(result.detectedColumns || []);
        setColumnMappings(result.columnMappings || {});
        setColumnConfidence(result.columnConfidence || {});
        setPreviewTrades(result.trades || []);
        setImportPortfolioTrades(result.portfolioTrades || []);
        setRawExecutionsCount(result.rawExecutionsCount || 0);
        setDetectedBrokerName(result.detectedBroker || 'Custom Broker');
        setDetectedBrokerConfidence(result.detectedBrokerConfidence || 80);
        setRawGridPreview(result.rawGridPreview || []);
        
        setImportStep('mapping');

        // Check template auto-apply
        if (Object.keys(updatedMappings).length === 0 && result.detectedBroker) {
          const brokerKey = result.detectedBroker.toLowerCase().replace(/\s+/g, '_');
          const savedTemplateStr = localStorage.getItem(`zella_template_${brokerKey}`);
          if (savedTemplateStr) {
            const savedTemplate = JSON.parse(savedTemplateStr);
            processFile(file, savedTemplate);
            return;
          }
        }
      } else {
        setErrorMsg(result.error || result.diagnostics || 'Failed to parse file. Please verify headers.');
        resetImporter();
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while uploading file. Please try again.');
      resetImporter();
    } finally {
      setIsUploading(false);
    }
  };

  const handleMappingChange = (field: string, rawHeaderValue: string) => {
    const nextMappings = {
      ...columnMappings,
      [field]: rawHeaderValue
    };
    setColumnMappings(nextMappings);
    
    // Mark as manually edited by user
    setEditingFields(prev => ({
      ...prev,
      [field]: true
    }));

    if (selectedFile) {
      processFile(selectedFile, nextMappings);
    }
  };

  const triggerAutoMapAll = () => {
    setAutoMappedAll(true);
    setEditingFields({});
    if (selectedFile) {
      processFile(selectedFile, {});
    }
  };

  const generatePreview = () => {
    setImportStep('preview');
  };

  const triggerImport = () => {
    if (previewTrades.length === 0) return;
    const batchId = `batch_${Date.now()}`;
    const tradesWithBroker = previewTrades.map((t, idx) => ({
      ...t,
      id: `imported_${Date.now()}_${idx}`,
      brokerId: importBrokerId,
      importBatchId: batchId
    }));
    
    const brokerObj = brokers.find(b => b.id === importBrokerId);
    const brokerNameVal = brokerObj ? brokerObj.name : detectedBrokerName;

    // Map raw PortfolioTrades to point to the correct import batch and broker details
    const portfolioTradesWithBroker = importPortfolioTrades.map((pt) => ({
      ...pt,
      importBatchId: batchId,
      sourceBroker: brokerNameVal
    }));
    
    const newBatch = {
      id: batchId,
      fileName: selectedFile ? selectedFile.name : 'Imported Statement.xlsx',
      uploadDate: new Date().toISOString().split('T')[0],
      brokerName: brokerNameVal,
      tradesCount: tradesWithBroker.length,
      failedRows: 0,
      status: 'Success' as const,
      tradeIds: tradesWithBroker.map(t => t.id)
    };
    
    addImportBatch(newBatch, tradesWithBroker, portfolioTradesWithBroker);
    setDateRangeFilter('all'); // Auto-switch date range to 'all' so that imported trades are immediately visible
    setImportStep('success');
  };

  if (!activeModal) return null;

  return (
    <Dialog.Root open={!!activeModal} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
        <Dialog.Content className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full glass-modal p-6 rounded-xl z-50 shadow-2xl overflow-y-auto max-h-[90vh] outline-none transition-all duration-300 ${activeModal === 'import' && (importStep === 'mapping' || importStep === 'preview') ? 'max-w-2xl' : 'max-w-lg'}`}>
          <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-200/80">
            <Dialog.Title className="text-xl font-semibold flex items-center text-gray-800">
              {activeModal === 'trade' && <><PlusCircle className="w-5 h-5 text-emerald-600 mr-2" /> Add Journal Trade</>}
              {activeModal === 'transfer' && <><ArrowLeftRight className="w-5 h-5 text-emerald-600 mr-2" /> Transfer Capital</>}
              {activeModal === 'bank' && <><Landmark className="w-5 h-5 text-emerald-600 mr-2" /> Link Bank Account</>}
              {activeModal === 'broker' && <><Briefcase className="w-5 h-5 text-emerald-600 mr-2" /> Add Broker Demat</>}
              {activeModal === 'goal' && <><Target className="w-5 h-5 text-emerald-600 mr-2" /> Set Capital Goal</>}
              {activeModal === 'import' && <><FileSpreadsheet className="w-5 h-5 text-emerald-600 mr-2" /> Universal Statement Importer</>}
            </Dialog.Title>
            <Dialog.Close className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100/50 rounded-lg">
              <X className="w-5 h-5" />
            </Dialog.Close>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ================== 1. ADD TRADE FORM ================== */}
          {activeModal === 'trade' && (
            <form onSubmit={handleTradeSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">SYMBOL *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RELIANCE"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={tradeForm.symbol}
                    onChange={(e) => setTradeForm({ ...tradeForm, symbol: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">SIDE *</label>
                  <div className="grid grid-cols-2 bg-gray-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      className={`py-1 text-xs font-semibold rounded-md transition-all ${
                        tradeForm.side === 'BUY' 
                          ? 'bg-emerald-600 text-white shadow-sm' 
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      onClick={() => setTradeForm({ ...tradeForm, side: 'BUY' })}
                    >
                      BUY
                    </button>
                    <button
                      type="button"
                      className={`py-1 text-xs font-semibold rounded-md transition-all ${
                        tradeForm.side === 'SELL' 
                          ? 'bg-red-600 text-white shadow-sm' 
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      onClick={() => setTradeForm({ ...tradeForm, side: 'SELL' })}
                    >
                      SELL
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">QUANTITY *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Qty"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={tradeForm.quantity}
                    onChange={(e) => setTradeForm({ ...tradeForm, quantity: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">ENTRY PRICE *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    placeholder="₹ Entry"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={tradeForm.entryPrice}
                    onChange={(e) => setTradeForm({ ...tradeForm, entryPrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">EXIT PRICE *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    placeholder="₹ Exit"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={tradeForm.exitPrice}
                    onChange={(e) => setTradeForm({ ...tradeForm, exitPrice: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">PLAYBOOK SETUP</label>
                  <select
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                    value={tradeForm.setup}
                    onChange={(e) => setTradeForm({ ...tradeForm, setup: e.target.value })}
                  >
                    {playbooks.map((p) => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                    <option value="Unplanned Trade">Unplanned Trade</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">RISK REWARD (R:R)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 2.5"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={tradeForm.rr}
                    onChange={(e) => setTradeForm({ ...tradeForm, rr: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">EXECUTION BROKER</label>
                  <select
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                    value={tradeForm.brokerId}
                    onChange={(e) => setTradeForm({ ...tradeForm, brokerId: e.target.value })}
                  >
                    {brokers.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">TAGS (COMMA SEPARATED)</label>
                  <input
                    type="text"
                    placeholder="e.g. Breakout, High Volume"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={tradeForm.tags}
                    onChange={(e) => setTradeForm({ ...tradeForm, tags: e.target.value })}
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-3">
                <label className="block text-xs font-semibold text-gray-500 mb-2">PSYCHOLOGY & MISTAKES</label>
                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Predominant Emotion</label>
                    <select
                      className="w-full px-3 py-2 text-xs rounded-lg glass-input bg-white"
                      value={tradeForm.emotion}
                      onChange={(e) => setTradeForm({ ...tradeForm, emotion: e.target.value })}
                    >
                      <option value="Disciplined">Disciplined</option>
                      <option value="Fearful">Fearful</option>
                      <option value="Greedy">Greedy</option>
                      <option value="Impulsive">Impulsive</option>
                      <option value="Revengeful">Revengeful</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Did you commit any mistakes?</label>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {['FOMO', 'Chasing Price', 'Fighting Trend', 'Overtrading', 'Revenge Trading'].map((m) => {
                        const active = tradeForm.mistakes.includes(m);
                        return (
                          <button
                            type="button"
                            key={m}
                            className={`px-2 py-0.5 text-[10px] rounded border transition-all ${
                              active 
                                ? 'bg-red-50 text-red-600 border-red-200' 
                                : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                            }`}
                            onClick={() => toggleMistake(m)}
                          >
                            {m}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">TRADE REVIEW / NOTES</label>
                <textarea
                  placeholder="Explain why you entered, what went right/wrong, and chart review details..."
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input h-16 resize-none"
                  value={tradeForm.notes}
                  onChange={(e) => setTradeForm({ ...tradeForm, notes: e.target.value })}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium shadow-sm transition-all"
                >
                  Save Trade
                </button>
              </div>
            </form>
          )}

          {/* ================== 2. TRANSFER FUNDS FORM ================== */}
          {activeModal === 'transfer' && (
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">FROM SOURCE ACCOUNT</label>
                <select
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                  value={transferForm.fromAccount}
                  onChange={(e) => setTransferForm({ ...transferForm, fromAccount: e.target.value })}
                >
                  <option value="External Deposit">External Deposit (Inflow)</option>
                  {bankAccounts.map((ba) => (
                    <option key={ba.id} value={ba.accountNickname}>{ba.accountNickname} (Bal: ₹{ba.currentBalance.toLocaleString('en-IN')})</option>
                  ))}
                  {brokers.map((b) => (
                    <option key={b.id} value={b.name}>{b.name} Demat (Cap: ₹{b.currentCapital.toLocaleString('en-IN')})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">TO DESTINATION ACCOUNT</label>
                <select
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                  value={transferForm.toAccount}
                  onChange={(e) => setTransferForm({ ...transferForm, toAccount: e.target.value })}
                >
                  <option value="External Withdrawal">External Withdrawal (Outflow)</option>
                  {brokers.map((b) => (
                    <option key={b.id} value={b.name}>{b.name} Demat</option>
                  ))}
                  {bankAccounts.map((ba) => (
                    <option key={ba.id} value={ba.accountNickname}>{ba.accountNickname}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">AMOUNT (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="₹ amount"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">DATE</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={transferForm.date}
                    onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">TRANSACTION MEMO / NOTES</label>
                <input
                  type="text"
                  placeholder="e.g. Allocation for commodity trading"
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                  value={transferForm.notes}
                  onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium shadow-sm transition-all"
                >
                  Process Transfer
                </button>
              </div>
            </form>
          )}

          {/* ================== 3. ADD BANK ACCOUNT FORM ================== */}
          {activeModal === 'bank' && (
            <form onSubmit={handleBankSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">BANK NAME</label>
                <select
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white text-slate-800"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                >
                  <option value="HDFC">HDFC Bank</option>
                  <option value="ICICI">ICICI Bank</option>
                  <option value="SBI">State Bank of India (SBI)</option>
                  <option value="Axis">Axis Bank</option>
                  <option value="Kotak">Kotak Mahindra Bank</option>
                  <option value="IndusInd">IndusInd Bank</option>
                  <option value="PNB">Punjab National Bank (PNB)</option>
                  <option value="BoB">Bank of Baroda (BoB)</option>
                  <option value="UnionBank">Union Bank of India</option>
                  <option value="Canara">Canara Bank</option>
                  <option value="IDFC">IDFC First Bank</option>
                  <option value="Federal">Federal Bank</option>
                  <option value="YesBank">Yes Bank</option>
                  <option value="IndianBank">Indian Bank</option>
                  <option value="DBS">DBS Bank India</option>
                  <option value="Bandhan">Bandhan Bank</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">ACCOUNT NICKNAME</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC Secondary Current"
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                  value={bankForm.accountNickname}
                  onChange={(e) => setBankForm({ ...bankForm, accountNickname: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">ACCOUNT PURPOSE</label>
                <input
                  type="text"
                  placeholder="e.g. Operating Ledger, Tax Allocation"
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                  value={bankForm.purpose}
                  onChange={(e) => setBankForm({ ...bankForm, purpose: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">INITIAL BALANCE (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="₹ initial deposit"
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                  value={bankForm.initialBalance}
                  onChange={(e) => setBankForm({ ...bankForm, initialBalance: e.target.value })}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium shadow-sm transition-all"
                >
                  Link Account
                </button>
              </div>
            </form>
          )}

          {/* ================== 4. ADD BROKER FORM ================== */}
          {activeModal === 'broker' && (
            <form onSubmit={handleBrokerSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">BROKER PLATFORM</label>
                <select
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white text-slate-800"
                  value={brokerForm.name}
                  onChange={(e) => setBrokerForm({ ...brokerForm, name: e.target.value })}
                >
                  <option value="Zerodha">Zerodha (Kite)</option>
                  <option value="Dhan">Dhan</option>
                  <option value="Groww">Groww</option>
                  <option value="Upstox">Upstox</option>
                  <option value="Angel One">Angel One</option>
                  <option value="5Paisa">5Paisa</option>
                  <option value="IIFL">IIFL Securities</option>
                  <option value="Motilal">Motilal Oswal</option>
                  <option value="ICICIDirect">ICICI Direct</option>
                  <option value="HDFCSecurities">HDFC Securities</option>
                  <option value="KotakSecurities">Kotak Securities</option>
                  <option value="Sharekhan">Sharekhan</option>
                  <option value="AxisDirect">Axis Direct</option>
                  <option value="Geojit">Geojit</option>
                  <option value="PaytmMoney">Paytm Money</option>
                  <option value="Nuvama">Nuvama Wealth</option>
                  <option value="Fyers">Fyers</option>
                  <option value="AliceBlue">Alice Blue</option>
                  <option value="Choice">Choice Broking</option>
                  <option value="SASOnline">SAS Online</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">INITIAL CAPITAL (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="₹ initial demat deposit"
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                  value={brokerForm.initialCapital}
                  onChange={(e) => setBrokerForm({ ...brokerForm, initialCapital: e.target.value })}
                />
              </div>

              {brokerForm.name === 'Zerodha' ? (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem('zella_initial_capital', brokerForm.initialCapital);
                      const mockRequestToken = `mock_req_${Math.random().toString(36).substr(2, 9)}`;
                      window.location.href = `/dashboard?request_token=${mockRequestToken}`;
                    }}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <span>Connect & Authenticate via Kite Connect API</span>
                  </button>
                  <p className="text-[10px] text-gray-400 mt-1.5 text-center leading-relaxed">Redirects to Zerodha login portal for secure API authentication</p>
                </div>
              ) : (
                <div className="pt-2 text-xs text-gray-400 italic text-center">
                  API Sync is currently active for Zerodha. For {brokerForm.name}, use the Drag & Drop statement importer.
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium shadow-sm transition-all"
                >
                  Add Broker
                </button>
              </div>
            </form>
          )}

          {/* ================== 5. CREATE GOAL FORM ================== */}
          {activeModal === 'goal' && (
            <form onSubmit={handleGoalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">GOAL TITLE</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Monthly Profit Challenge"
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">GOAL TYPE</label>
                  <select
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                    value={goalForm.type}
                    onChange={(e) => setGoalForm({ ...goalForm, type: e.target.value as 'PROFIT' | 'DRAWDOWN' | 'TRADES_LIMIT' | 'GROWTH' })}
                  >
                    <option value="PROFIT">Profit Target</option>
                    <option value="DRAWDOWN">Max Drawdown Limit</option>
                    <option value="TRADES_LIMIT">Trade Limit Frequency</option>
                    <option value="GROWTH">Capital Growth Goal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">TARGET VALUE (₹ / %)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="₹ Target / Limit value"
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={goalForm.targetValue}
                    onChange={(e) => setGoalForm({ ...goalForm, targetValue: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">TIMEFRAME</label>
                <select
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                  value={goalForm.timeframe}
                   onChange={(e) => setGoalForm({ ...goalForm, timeframe: e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' })}
                >
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="YEARLY">Yearly</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">START DATE</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={goalForm.startDate}
                    onChange={(e) => setGoalForm({ ...goalForm, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">END DATE</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg glass-input"
                    value={goalForm.endDate}
                    onChange={(e) => setGoalForm({ ...goalForm, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium shadow-sm transition-all"
                >
                  Create Goal
                </button>
              </div>
            </form>
          )}

          {/* ================== 6. BULK IMPORT STATEMENT FORM ================== */}
          {activeModal === 'import' && (
            <div className="space-y-4 text-left">
              {importStep === 'upload' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">SELECT TARGET DEMAT ACCOUNT</label>
                    <select
                      className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                      value={importBrokerId}
                      onChange={(e) => setImportBrokerId(e.target.value)}
                    >
                      {brokers.map((b) => (
                        <option key={b.id} value={b.id}>{b.name} Account</option>
                      ))}
                    </select>
                  </div>
                  
                  <div 
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${
                      dragActive 
                        ? 'border-emerald-500 bg-emerald-50/30' 
                        : 'border-gray-300 bg-gray-50/50 hover:border-gray-400/80'
                    } ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    {isUploading ? (
                      <div className="space-y-3 py-4">
                        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                        <p className="text-xs font-bold text-gray-600">Uploading & parsing statement...</p>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-10 h-10 text-emerald-600/75 mx-auto mb-3" />
                        <p className="text-xs font-bold text-gray-700">Drag & drop your statement file here</p>
                        <p className="text-[10px] text-gray-400 mt-1.5">Supports CSV, XLSX, XLS and Google Sheets exports</p>
                        <div className="mt-4">
                          <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer inline-block">
                            Browse Files
                            <input 
                              type="file" 
                              className="hidden" 
                              accept=".csv,.xlsx,.xls"
                              onChange={handleFileInput} 
                            />
                          </label>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {importStep === 'mapping' && (
                <div className="space-y-4">
                  {/* Confidence Badge & Details Card */}
                  <div className={`p-4 rounded-xl border flex items-center justify-between ${
                    confidenceScore >= 80 
                      ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800' 
                      : confidenceScore >= 50 
                        ? 'bg-amber-50/80 border-amber-200 text-amber-800' 
                        : 'bg-red-50/80 border-red-200 text-red-800'
                  } backdrop-blur-sm shadow-sm`}>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">AI Detection Confidence</span>
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <span className="text-xl font-black">{confidenceScore}% Match</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold block">
                        {rawExecutionsCount} raw rows detected
                      </span>
                      <span className="text-[9px] opacity-75 block">
                        {selectedFile?.name}
                      </span>
                    </div>
                  </div>

                  {/* Detected Broker & Save Template */}
                  <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 p-3 rounded-xl">
                    <div className="text-left">
                      <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Detected Broker Format</span>
                      <p className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                        <Briefcase className="w-4 h-4 text-emerald-600" />
                        <span>{detectedBrokerName}</span>
                        <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">
                          {detectedBrokerConfidence}% Match
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const brokerKey = detectedBrokerName.toLowerCase().replace(/\s+/g, '_');
                        localStorage.setItem(`zella_template_${brokerKey}`, JSON.stringify(columnMappings));
                        alert(`Successfully saved column mapping template for ${detectedBrokerName}!`);
                      }}
                      className="px-3 py-1.5 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm bg-white"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Template</span>
                    </button>
                  </div>

                  {/* Auto Map All Columns Button */}
                  <div className="flex justify-between items-center bg-gray-50 border border-gray-200/60 p-3 rounded-xl">
                    <div className="text-left">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Intelligent Mapping</span>
                      <p className="text-[11px] text-gray-600 font-medium">Re-run automatic detection for all columns</p>
                    </div>
                    <button
                      onClick={triggerAutoMapAll}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto Map All Columns</span>
                    </button>
                  </div>

                  {/* Diagnostics Console */}
                  {diagnosticsText && (
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Diagnostics Console</label>
                      <div className="bg-gray-950 font-mono text-[9px] text-emerald-400/90 p-2.5 rounded-lg border border-gray-800 max-h-[100px] overflow-y-auto whitespace-pre-line leading-relaxed scrollbar-thin">
                        {diagnosticsText}
                      </div>
                    </div>
                  )}

                  {/* Dynamic Column Mapping Dropdowns */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2">Configure Schema Mappings</label>
                    <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 border border-gray-100 rounded-lg p-2.5 bg-gray-50/50">
                      {CORE_IMPORT_FIELDS.map((field) => {
                        const mappedVal = columnMappings[field.key] || '';
                        const confidence = columnConfidence[field.key] || 0;
                        const isEditing = editingFields[field.key];
                        const isConfirmed = (confidence >= 80 || (autoMappedAll && confidence > 0)) && mappedVal && !isEditing;
                        
                        if (isConfirmed) {
                          // Stripe onboarding-style auto-mapped confirmed view
                          return (
                            <div 
                              key={field.key} 
                              className="bg-white border border-emerald-100 rounded-xl p-3 flex items-center justify-between shadow-xs hover:border-emerald-200 transition-all"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-5 h-5 bg-emerald-50 border border-emerald-250 text-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </div>
                                <div className="text-left">
                                  <div className="text-xs font-semibold text-gray-800 flex items-center gap-1.5 flex-wrap">
                                    <span className="font-semibold text-gray-500">{getShortLabel(field.key)}</span>
                                    <span className="text-gray-400 font-medium">→</span>
                                    <span className="font-extrabold text-emerald-700">{mappedVal}</span>
                                    <span className="px-1.5 py-0.5 bg-emerald-50 border border-emerald-150 text-emerald-700 text-[9px] font-extrabold rounded-md leading-none">
                                      ({confidence}%)
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => setEditingFields(prev => ({ ...prev, [field.key]: true }))}
                                className="px-2.5 py-1 text-[10px] font-extrabold text-gray-400 hover:text-gray-700 bg-gray-100/50 hover:bg-gray-100 rounded-md transition-all uppercase cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>
                          );
                        }

                        // Manual override or low confidence input view
                        const isRequiredUnresolved = field.required && !mappedVal;
                        return (
                          <div 
                            key={field.key} 
                            className={`p-3 rounded-xl border transition-all flex flex-col justify-between space-y-2 bg-white ${
                              isRequiredUnresolved 
                                ? 'border-amber-300 bg-amber-50/20' 
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                                {field.label} {field.required && <span className="text-red-500">*</span>}
                              </span>
                              {isRequiredUnresolved ? (
                                <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-250 text-[8px] font-extrabold rounded-md uppercase animate-pulse">
                                  Action Required
                                </span>
                              ) : mappedVal ? (
                                <div className="flex items-center gap-1.5">
                                  {isEditing ? (
                                    <span className="px-1.5 py-0.5 bg-gray-150 text-gray-600 border border-gray-250 text-[8px] font-extrabold rounded-md uppercase">
                                      User Override
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-250 text-[8px] font-extrabold rounded-md uppercase">
                                      Suggested ({confidence}%)
                                    </span>
                                  )}
                                  {isEditing && (
                                    <button 
                                      onClick={() => {
                                        setEditingFields(prev => ({ ...prev, [field.key]: false }));
                                        const nextMappings = { ...columnMappings };
                                        delete nextMappings[field.key];
                                        setColumnMappings(nextMappings);
                                        if (selectedFile) {
                                          processFile(selectedFile, nextMappings);
                                        }
                                      }}
                                      className="text-[8px] font-extrabold text-emerald-600 hover:text-emerald-700 uppercase cursor-pointer"
                                    >
                                      Reset to Auto
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[8px] text-gray-400 font-bold uppercase tracking-wider">Unmapped / Omitted</span>
                              )}
                            </div>
                            
                            <select
                              className="w-full bg-white border border-gray-200 hover:border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-700 outline-none rounded-lg cursor-pointer transition-all bg-white"
                              value={mappedVal}
                              onChange={(e) => handleMappingChange(field.key, e.target.value)}
                            >
                              <option value="">-- Unmapped / Ignore --</option>
                              {detectedColumns.map((col) => (
                                <option key={col} value={col}>
                                  {col}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                    <button 
                      onClick={resetImporter} 
                      className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-600 rounded-lg transition-all"
                    >
                      Upload Different File
                    </button>
                    <button 
                      onClick={generatePreview}
                      disabled={!columnMappings.symbol || !columnMappings.side || !columnMappings.quantity || !columnMappings.price || !columnMappings.trade_date}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-sm transition-all"
                    >
                      Pair Executions & Preview
                    </button>
                  </div>
                </div>
              )}

              {importStep === 'preview' && (
                <div className="space-y-4">
                  {/* Premium Header/Metrics Section */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="bg-gray-50 border border-gray-200/60 p-3 rounded-xl text-left">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Detected Broker Profile</span>
                      <p className="text-xs font-black text-gray-800 mt-1 flex items-center gap-1">
                        {detectedBrokerName}
                        <span className="px-1 py-0.5 bg-emerald-50 border border-emerald-250 text-emerald-700 text-[8px] font-extrabold rounded">
                          {detectedBrokerConfidence}%
                        </span>
                      </p>
                    </div>
                    <div className="bg-gray-50 border border-gray-200/60 p-3 rounded-xl text-left">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Import Date Range</span>
                      <p className="text-xs font-black text-gray-800 mt-1 flex items-center gap-1 truncate">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {(() => {
                            if (previewTrades.length === 0) return 'N/A';
                            const dates = previewTrades.map(t => new Date(t.date).getTime());
                            const minDate = new Date(Math.min(...dates));
                            const maxDate = new Date(Math.max(...dates));
                            return `${minDate.toLocaleDateString('en-IN', {month: '2-digit', day: '2-digit', year: '2-digit'})} - ${maxDate.toLocaleDateString('en-IN', {month: '2-digit', day: '2-digit', year: '2-digit'})}`;
                          })()}
                        </span>
                      </p>
                    </div>
                    <div className="bg-gray-50 border border-gray-200/60 p-3 rounded-xl text-left">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Parsed Trade Count & PnL</span>
                      <p className="text-xs font-black text-gray-800 mt-1 flex items-center justify-between">
                        <span>{previewTrades.length} Trades</span>
                        <span className={previewTrades.reduce((sum, t) => sum + (t.pnl || 0), 0) >= 0 ? 'text-emerald-600 font-extrabold' : 'text-red-600 font-extrabold'}>
                          ₹{previewTrades.reduce((sum, t) => sum + (t.pnl || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Schema Mappings Grid */}
                  <div className="space-y-1.5 text-left">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                      <List className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Schema Columns Mapped</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5 p-2 border border-gray-100 rounded-lg bg-gray-50/50 max-h-[80px] overflow-y-auto">
                      {Object.entries(columnMappings).map(([fieldKey, colName]) => (
                        <span key={fieldKey} className="px-2 py-0.5 bg-white border border-gray-200/80 rounded-md text-[9px] font-bold text-gray-600 flex items-center gap-1 shadow-2xs">
                          <span className="text-gray-400 uppercase font-bold">{getShortLabel(fieldKey)}</span>
                          <span className="text-gray-300 font-light">→</span>
                          <span className="text-emerald-700 font-extrabold">{colName}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Raw Statement Preview (First 20 Rows) */}
                  {rawGridPreview && rawGridPreview.length > 0 && (
                    <div className="space-y-1.5 text-left">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Raw Sheet Data (First 20 Rows)</span>
                      </span>
                      <div className="overflow-x-auto border border-gray-200 rounded-xl bg-white max-h-[160px] scrollbar-thin">
                        <table className="w-full text-left text-[9px] font-mono text-gray-500 border-collapse">
                          <thead>
                            <tr className="bg-gray-50 sticky top-0 border-b border-gray-200 text-gray-600 font-bold uppercase">
                              {rawGridPreview[0].map((cell: any, idx: number) => (
                                <th key={idx} className="p-2 border-r border-gray-100 last:border-0 whitespace-nowrap">
                                  {String(cell || `Col ${idx + 1}`)}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-150 bg-white">
                            {rawGridPreview.slice(1, 21).map((row: any[], rowIdx: number) => (
                              <tr key={rowIdx} className="hover:bg-gray-50/50">
                                {row.map((cell: any, cellIdx: number) => (
                                  <td key={cellIdx} className="p-2 border-r border-gray-100 last:border-0 whitespace-nowrap">
                                    {String(cell ?? '')}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Parsed Trades Table */}
                  <div className="space-y-1.5 text-left">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Matched Pairs Preview</span>
                    <div className="overflow-y-auto max-h-[180px] border border-gray-200 rounded-xl shadow-sm bg-white">
                      <table className="w-full text-left text-[10px] text-gray-600 font-medium border-collapse">
                        <thead className="bg-gray-50 sticky top-0 border-b border-gray-200 text-[9px] text-gray-400 font-bold uppercase">
                          <tr>
                            <th className="p-2.5">Date</th>
                            <th className="p-2.5">Symbol</th>
                            <th className="p-2.5">Type</th>
                            <th className="p-2.5">Qty</th>
                            <th className="p-2.5">Entry</th>
                            <th className="p-2.5">Exit</th>
                            <th className="p-2.5 text-right">PnL (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {previewTrades.slice(0, 100).map((t, idx) => (
                            <tr key={idx} className="hover:bg-gray-50/50 transition-all">
                              <td className="p-2.5 font-mono text-[9px] text-gray-500">
                                {new Date(t.date).toLocaleDateString('en-IN', {month: '2-digit', day: '2-digit', year: '2-digit'})}
                              </td>
                              <td className="p-2.5 font-bold text-gray-800">{t.symbol}</td>
                              <td className="p-2.5">
                                <span className={`px-1.5 py-0.5 text-[8px] rounded font-bold ${
                                  t.status === 'OPEN' 
                                    ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                                    : t.side === 'BUY' 
                                      ? 'bg-emerald-50 text-emerald-700' 
                                      : 'bg-red-50 text-red-700'
                                }`}>
                                  {t.status === 'OPEN' ? 'OPEN' : t.side === 'BUY' ? 'LONG' : 'SHORT'}
                                </span>
                              </td>
                              <td className="p-2.5 font-mono">{t.quantity}</td>
                              <td className="p-2.5 font-mono text-gray-700">₹{t.entryPrice?.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
                              <td className="p-2.5 font-mono text-gray-700">{t.exitPrice > 0 ? `₹${t.exitPrice?.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}` : '-'}</td>
                              <td className={`p-2.5 text-right font-mono font-bold ${
                                t.status === 'OPEN' ? 'text-gray-400' : t.pnl > 0 ? 'text-emerald-600' : t.pnl < 0 ? 'text-red-600' : 'text-gray-500'
                              }`}>
                                {t.status === 'OPEN' ? '-' : `₹${t.pnl?.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {previewTrades.length > 100 && (
                    <p className="text-[10px] text-gray-400 text-center italic">Showing first 100 of {previewTrades.length} trades...</p>
                  )}

                  {/* Actions */}
                  <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                    <button 
                      onClick={() => setImportStep('mapping')} 
                      className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-600 rounded-lg transition-all"
                    >
                      Back to Mapping
                    </button>
                    <div className="flex gap-2">
                      <button 
                        onClick={resetImporter} 
                        className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={triggerImport}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Confirm & Import ({previewTrades.length} Trades)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {importStep === 'success' && (
                <div className="text-center py-8 space-y-4">
                  <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-gray-800">Trades Imported Successfully!</h4>
                    <p className="text-xs text-gray-500">
                      We parsed, FIFO-paired, and committed **{previewTrades.length} trades** to the selected Demat account.
                    </p>
                  </div>
                  <div className="pt-3">
                    <button 
                      onClick={onClose}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
