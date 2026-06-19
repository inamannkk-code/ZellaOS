'use intelligence';

import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Landmark, Briefcase, ArrowLeftRight, Target, PlusCircle, AlertCircle, Upload, Sparkles, CheckCircle, FileSpreadsheet } from 'lucide-react';
import { useStore } from '@/lib/store';
import * as XLSX from 'xlsx';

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
    importTrades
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
  const [parsedExecutions, setParsedExecutions] = useState<any[]>([]);
  const [previewTrades, setPreviewTrades] = useState<any[]>([]);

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
      setParsedExecutions([]);
      setPreviewTrades([]);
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
    setParsedExecutions([]);
    setPreviewTrades([]);
  };

  const parseCSV = (text: string) => {
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length === 0) return [];
    
    const firstLine = lines[0];
    let delimiter = ',';
    if (firstLine.includes('\t')) delimiter = '\t';
    else if (firstLine.includes(';')) delimiter = ';';
    
    const splitRow = (rowText: string) => {
      const result = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < rowText.length; i++) {
        const char = rowText[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === delimiter && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };
    
    const headers = splitRow(lines[0]).map(h => h.replace(/^["']|["']$/g, '').trim().toLowerCase());
    
    const dataRows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitRow(lines[i]);
      if (cols.length === 0 || (cols.length === 1 && cols[0] === '')) continue;
      
      const rowObj: any = {};
      headers.forEach((header, index) => {
        let val = cols[index] || '';
        val = val.replace(/^["']|["']$/g, '').trim();
        rowObj[header] = val;
      });
      dataRows.push(rowObj);
    }
    return dataRows;
  };

  const parseExcel = (arrayBuffer: ArrayBuffer) => {
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    return data.map((row: any) => {
      const normalizedRow: any = {};
      Object.keys(row).forEach(key => {
        normalizedRow[key.toLowerCase().trim()] = String(row[key]).trim();
      });
      return normalizedRow;
    });
  };

  const findValue = (row: any, aliases: string[]) => {
    for (const alias of aliases) {
      if (row[alias] !== undefined) return row[alias];
    }
    return '';
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    const isCsv = file.name.endsWith('.csv');
    
    reader.onload = (e) => {
      try {
        const result = e.target?.result;
        if (!result) return;
        
        let rawRows: any[] = [];
        if (isCsv) {
          rawRows = parseCSV(result as string);
        } else {
          rawRows = parseExcel(result as ArrayBuffer);
        }
        
        // Normalize rows to standard execution models
        const executions = rawRows.map((row) => {
          const dateVal = findValue(row, ['date', 'trade date', 'trade_date', 'execution date', 'trade time', 'trade_time', 'time']);
          const symbolVal = findValue(row, ['script', 'symbol', 'instrument', 'instrument name', 'instrument_name', 'ticker', 'isin']);
          const sideVal = String(findValue(row, ['type', 'side', 'buy/sell', 'transaction type', 'transaction_type', 'action'])).toUpperCase();
          const qtyVal = parseFloat(findValue(row, ['quantity', 'qty', 'volume', 'filled quantity', 'fill_quantity', 'shares'])) || 0;
          const priceVal = parseFloat(findValue(row, ['price', 'avg price', 'average price', 'execution price', 'trade price', 'fill price', 'rate'])) || 0;
          
          const brokerage = parseFloat(findValue(row, ['brokerage', 'brokerage charges', 'charges'])) || 0;
          const ett = parseFloat(findValue(row, ['ett', 'exchange transaction tax', 'exchange charges'])) || 0;
          const gst = parseFloat(findValue(row, ['gst', 'service tax', 'tax_gst'])) || 0;
          const stt = parseFloat(findValue(row, ['stt', 'securities transaction tax', 'tax_stt'])) || 0;
          const sebi = parseFloat(findValue(row, ['sebi', 'sebi charges', 'tax_sebi'])) || 0;
          const stampDuty = parseFloat(findValue(row, ['stamp duty', 'stamp_duty', 'stamp charges'])) || 0;

          let side: 'BUY' | 'SELL' = 'BUY';
          if (sideVal.startsWith('S') || sideVal.includes('SELL')) {
            side = 'SELL';
          }

          let formattedDate = new Date().toISOString();
          if (dateVal) {
            const parsedDate = new Date(dateVal);
            if (!isNaN(parsedDate.getTime())) {
              formattedDate = parsedDate.toISOString();
            } else {
              const parts = String(dateVal).split(/[-/ :]/);
              if (parts.length >= 3) {
                let day = parseInt(parts[0]);
                let month = parseInt(parts[1]) - 1;
                let year = parseInt(parts[2]);
                if (parts[2].length === 2) year += 2000;
                
                let hour = parts.length > 3 ? parseInt(parts[3]) : 9;
                let min = parts.length > 4 ? parseInt(parts[4]) : 15;
                let sec = parts.length > 5 ? parseInt(parts[5]) : 0;
                
                const constructed = new Date(year, month, day, hour, min, sec);
                if (!isNaN(constructed.getTime())) {
                  formattedDate = constructed.toISOString();
                }
              }
            }
          }

          return {
            date: formattedDate,
            symbol: String(symbolVal).toUpperCase().trim() || 'UNKNOWN',
            side,
            quantity: qtyVal,
            price: priceVal,
            brokerage: brokerage + ett,
            gst,
            stt,
            sebi,
            stampDuty
          };
        }).filter(e => e.symbol !== 'UNKNOWN' && e.quantity > 0 && e.price > 0);

        if (executions.length === 0) {
          setErrorMsg('No valid trades found in the file. Please check column headers.');
          resetImporter();
          return;
        }

        setParsedExecutions(executions);
        setImportStep('mapping');
      } catch (err) {
        console.error(err);
        setErrorMsg('Error parsing file content. Please check format.');
        resetImporter();
      }
    };

    if (isCsv) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  const generatePreview = () => {
    if (parsedExecutions.length === 0) return;
    
    // Sort executions chronologically
    const sorted = [...parsedExecutions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Group by symbol
    const groups: Record<string, typeof parsedExecutions> = {};
    sorted.forEach(exec => {
      if (!groups[exec.symbol]) groups[exec.symbol] = [];
      groups[exec.symbol].push(exec);
    });
    
    const pairedTrades: any[] = [];
    
    Object.keys(groups).forEach(symbol => {
      const symbolExecs = groups[symbol];
      const buyQueue: { date: string; qty: number; price: number; fees: number }[] = [];
      const sellQueue: { date: string; qty: number; price: number; fees: number }[] = [];
      
      symbolExecs.forEach(exec => {
        const totalFees = exec.brokerage + exec.gst + exec.stt + exec.sebi + exec.stampDuty;
        let remainingQty = exec.quantity;
        const unitFees = totalFees / exec.quantity;
        
        if (exec.side === 'BUY') {
          while (sellQueue.length > 0 && remainingQty > 0) {
            const firstSell = sellQueue[0];
            const matchedQty = Math.min(firstSell.qty, remainingQty);
            
            const tradePnL = (firstSell.price - exec.price) * matchedQty - (unitFees * matchedQty) - (firstSell.fees * matchedQty);
            pairedTrades.push({
              date: exec.date,
              symbol: symbol.toUpperCase(),
              setup: 'Statement Import',
              side: 'SELL',
              quantity: matchedQty,
              entryPrice: firstSell.price,
              exitPrice: exec.price,
              pnl: Math.round(tradePnL * 100) / 100,
              rr: 2.0,
              brokerId: importBrokerId,
              status: 'CLOSED',
              tags: ['Imported'],
              notes: `Auto-paired short trade. BUY: ${new Date(exec.date).toLocaleString()}, SELL: ${new Date(firstSell.date).toLocaleString()}`,
              emotion: 'Disciplined',
              mistakes: [],
              lessonsLearned: 'Statement Import.'
            });
            
            remainingQty -= matchedQty;
            firstSell.qty -= matchedQty;
            if (firstSell.qty <= 0) {
              sellQueue.shift();
            }
          }
          
          if (remainingQty > 0) {
            buyQueue.push({
              date: exec.date,
              qty: remainingQty,
              price: exec.price,
              fees: unitFees
            });
          }
        } else {
          while (buyQueue.length > 0 && remainingQty > 0) {
            const firstBuy = buyQueue[0];
            const matchedQty = Math.min(firstBuy.qty, remainingQty);
            
            const tradePnL = (exec.price - firstBuy.price) * matchedQty - (unitFees * matchedQty) - (firstBuy.fees * matchedQty);
            pairedTrades.push({
              date: firstBuy.date,
              symbol: symbol.toUpperCase(),
              setup: 'Statement Import',
              side: 'BUY',
              quantity: matchedQty,
              entryPrice: firstBuy.price,
              exitPrice: exec.price,
              pnl: Math.round(tradePnL * 100) / 100,
              rr: 2.0,
              brokerId: importBrokerId,
              status: 'CLOSED',
              tags: ['Imported'],
              notes: `Auto-paired long trade. BUY: ${new Date(firstBuy.date).toLocaleString()}, SELL: ${new Date(exec.date).toLocaleString()}`,
              emotion: 'Disciplined',
              mistakes: [],
              lessonsLearned: 'Statement Import.'
            });
            
            remainingQty -= matchedQty;
            firstBuy.qty -= matchedQty;
            if (firstBuy.qty <= 0) {
              buyQueue.shift();
            }
          }
          
          if (remainingQty > 0) {
            sellQueue.push({
              date: exec.date,
              qty: remainingQty,
              price: exec.price,
              fees: unitFees
            });
          }
        }
      });
      
      buyQueue.forEach(buy => {
        pairedTrades.push({
          date: buy.date,
          symbol: symbol.toUpperCase(),
          setup: 'Statement Import',
          side: 'BUY',
          quantity: buy.qty,
          entryPrice: buy.price,
          exitPrice: 0,
          pnl: 0,
          rr: 0,
          brokerId: importBrokerId,
          status: 'OPEN',
          tags: ['Imported', 'Open Position'],
          notes: `Imported open buy.`,
          emotion: 'Disciplined',
          mistakes: [],
          lessonsLearned: ''
        });
      });

      sellQueue.forEach(sell => {
        pairedTrades.push({
          date: sell.date,
          symbol: symbol.toUpperCase(),
          setup: 'Statement Import',
          side: 'SELL',
          quantity: sell.qty,
          entryPrice: sell.price,
          exitPrice: 0,
          pnl: 0,
          rr: 0,
          brokerId: importBrokerId,
          status: 'OPEN',
          tags: ['Imported', 'Open Position'],
          notes: `Imported open short.`,
          emotion: 'Disciplined',
          mistakes: [],
          lessonsLearned: ''
        });
      });
    });

    setPreviewTrades(pairedTrades);
    setImportStep('preview');
  };

  const triggerImport = () => {
    if (previewTrades.length === 0) return;
    importTrades(previewTrades);
    setImportStep('success');
  };

  if (!activeModal) return null;

  return (
    <Dialog.Root open={!!activeModal} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg glass-modal p-6 rounded-xl z-50 shadow-2xl overflow-y-auto max-h-[90vh] outline-none">
          <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-200/80">
            <Dialog.Title className="text-xl font-semibold flex items-center text-gray-800">
              {activeModal === 'trade' && <><PlusCircle className="w-5 h-5 text-emerald-600 mr-2" /> Add Journal Trade</>}
              {activeModal === 'transfer' && <><ArrowLeftRight className="w-5 h-5 text-emerald-600 mr-2" /> Transfer Capital</>}
              {activeModal === 'bank' && <><Landmark className="w-5 h-5 text-emerald-600 mr-2" /> Link Bank Account</>}
              {activeModal === 'broker' && <><Briefcase className="w-5 h-5 text-emerald-600 mr-2" /> Add Broker Demat</>}
              {activeModal === 'goal' && <><Target className="w-5 h-5 text-emerald-600 mr-2" /> Set Capital Goal</>}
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
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                >
                  <option value="HDFC">HDFC Bank</option>
                  <option value="ICICI">ICICI Bank</option>
                  <option value="SBI">State Bank of India</option>
                  <option value="Axis">Axis Bank</option>
                  <option value="Kotak">Kotak Mahindra Bank</option>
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
                  className="w-full px-3 py-2 text-sm rounded-lg glass-input bg-white"
                  value={brokerForm.name}
                  onChange={(e) => setBrokerForm({ ...brokerForm, name: e.target.value })}
                >
                  <option value="Zerodha">Zerodha (Kite)</option>
                  <option value="Dhan">Dhan</option>
                  <option value="Groww">Groww</option>
                  <option value="Upstox">Upstox</option>
                  <option value="Angel One">Angel One</option>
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
                    className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                      dragActive 
                        ? 'border-emerald-500 bg-emerald-50/30' 
                        : 'border-gray-300 bg-gray-50/50 hover:border-gray-400/80'
                    }`}
                  >
                    <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-700">Drag & drop your statement file here</p>
                    <p className="text-[9px] text-gray-400 mt-1">Supports Zerodha, Groww, Dhan, Upstox, Angel One (CSV, XLSX, XLS)</p>
                    <div className="mt-3">
                      <label className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all cursor-pointer inline-block">
                        Browse Files
                        <input 
                          type="file" 
                          className="hidden" 
                          accept=".csv,.xlsx,.xls"
                          onChange={handleFileInput} 
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {importStep === 'mapping' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Sparkles className="w-4 h-4" />
                    <span>Auto-detected format: {selectedFile?.name.split('.').pop()?.toUpperCase()} statement</span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    We parsed **{parsedExecutions.length} executions** from **{selectedFile?.name}**. Confirm the field mappings below:
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-[11px] font-medium border-y border-gray-100 py-3">
                    <div className="bg-gray-50 p-2 border border-gray-200 rounded">
                      <span className="text-[9px] text-gray-400 block uppercase">Trade Date</span>
                      <span className="font-bold text-gray-700">Mapped (Date/Time)</span>
                    </div>
                    <div className="bg-gray-50 p-2 border border-gray-200 rounded">
                      <span className="text-[9px] text-gray-400 block uppercase">Symbol / Script</span>
                      <span className="font-bold text-gray-700">Mapped (Script/Symbol)</span>
                    </div>
                    <div className="bg-gray-50 p-2 border border-gray-200 rounded">
                      <span className="text-[9px] text-gray-400 block uppercase">Quantity</span>
                      <span className="font-bold text-gray-700">Mapped (Quantity/Qty)</span>
                    </div>
                    <div className="bg-gray-50 p-2 border border-gray-200 rounded">
                      <span className="text-[9px] text-gray-400 block uppercase">Price</span>
                      <span className="font-bold text-gray-700">Mapped (Price/Avg Price)</span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={resetImporter} className="px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-600 rounded-lg">
                      Reset
                    </button>
                    <button 
                      onClick={generatePreview}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
                    >
                      Pair Executions & Preview
                    </button>
                  </div>
                </div>
              )}

              {importStep === 'preview' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                    <div>
                      <h4 className="font-bold text-xs text-gray-700 uppercase">Import Preview</h4>
                      <p className="text-[9px] text-gray-400">Chronological FIFO Paired Trades ({previewTrades.length})</p>
                    </div>
                  </div>

                  <div className="overflow-y-auto max-h-[220px] border border-gray-200 rounded-lg">
                    <table className="w-full text-left text-[11px] text-gray-600 font-medium border-collapse">
                      <thead className="bg-gray-50 sticky top-0 border-b border-gray-200 text-[9px] text-gray-400 font-bold uppercase">
                        <tr>
                          <th className="p-2">Date</th>
                          <th className="p-2">Symbol</th>
                          <th className="p-2">Type</th>
                          <th className="p-2">Qty</th>
                          <th className="p-2">Entry</th>
                          <th className="p-2">Exit</th>
                          <th className="p-2 text-right">PnL (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 bg-white">
                        {previewTrades.map((t, idx) => (
                          <tr key={idx}>
                            <td className="p-2 font-mono text-[9px]">{new Date(t.date).toLocaleDateString('en-IN', {month: '2-digit', day: '2-digit'})}</td>
                            <td className="p-2 font-bold text-gray-800">{t.symbol}</td>
                            <td className="p-2">
                              <span className={`px-1 py-0.5 text-[9px] rounded font-bold ${
                                t.status === 'OPEN' 
                                  ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                                  : t.side === 'BUY' 
                                    ? 'bg-emerald-50 text-emerald-700' 
                                    : 'bg-red-50 text-red-700'
                              }`}>
                                {t.status === 'OPEN' ? 'OPEN' : t.side}
                              </span>
                            </td>
                            <td className="p-2">{t.quantity}</td>
                            <td className="p-2">₹{t.entryPrice}</td>
                            <td className="p-2">{t.exitPrice > 0 ? `₹${t.exitPrice}` : '-'}</td>
                            <td className={`p-2 text-right font-bold ${
                              t.pnl > 0 ? 'text-emerald-600' : t.pnl < 0 ? 'text-red-600' : 'text-gray-500'
                            }`}>
                              {t.status === 'OPEN' ? '-' : `₹${t.pnl.toLocaleString('en-IN')}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={resetImporter} className="px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-600 rounded-lg">
                      Cancel
                    </button>
                    <button 
                      onClick={triggerImport}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Confirm & Import ({previewTrades.length} Trades)</span>
                    </button>
                  </div>
                </div>
              )}

              {importStep === 'success' && (
                <div className="text-center py-6 space-y-3">
                  <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-sm text-gray-800">Trades Imported Successfully!</h4>
                  <p className="text-xs text-gray-400">
                    We parsed, FIFO-paired, and committed **{previewTrades.length} trades** to the selected demat. Dashboard has refreshed.
                  </p>
                  <div className="pt-2">
                    <button 
                      onClick={onClose}
                      className="px-4 py-1.5 bg-gray-100 hover:bg-gray-200/60 text-xs font-bold text-gray-700 rounded-lg"
                    >
                      Close Modal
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
