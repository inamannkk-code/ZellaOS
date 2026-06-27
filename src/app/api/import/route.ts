import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { runPortfolioAccounting } from '@/lib/portfolioEngine';
import { getStoreData } from '@/lib/db';
import { PortfolioTrade, Trade } from '@/lib/types';

// Rules Engine mappings for standard columns to aliases
const SCHEMA_FIELDS = {
  symbol: {
    label: 'Symbol / Ticker',
    aliases: ['symbol', 'ticker', 'instrument', 'stock', 'traded in', 'traded_in', 'contract', 'isin', 'script', 'security']
  },
  side: {
    label: 'Side (BUY/SELL)',
    aliases: ['side', 'type', 'buy/sell', 'transaction type', 'transaction_type', 'action', 'buy', 'sell', 'direction', 'b/s', 'view', 'trade type', 'trade_type']
  },
  quantity: {
    label: 'Quantity',
    aliases: [
      'qty', 'qty.', 'quantity', 'trade quantity', 'executed quantity', 'filled quantity', 'net quantity',
      'shares', 'units', 'lots', 'lot size', 'volume', 'volume traded', 'buy quantity',
      'sell quantity', 'traded quantity', 'QTY', 'qty', 'QUANTITY'
    ]
  },
  price: {
    label: 'Entry Price / Price',
    aliases: ['price', 'avg price', 'average price', 'execution price', 'trade price', 'fill price', 'rate', 'execution_price', 'entry price', 'entry_price', 'entry rate', 'buy price', 'buy_price']
  },
  exit_price: {
    label: 'Exit Price (Optional)',
    aliases: ['exit price', 'exit_price', 'exit rate', 'sell price', 'sell_price', 'close price', 'close_price', 'exit avg price', 'exit_avg_price']
  },
  trade_date: {
    label: 'Trade Date',
    aliases: ['date', 'trade date', 'trade_date', 'execution date', 'trade time', 'trade_time', 'time', 'entry date', 'entry_date', 'date opened', 'date_opened', 'open date', 'open_date', 'date_time']
  },
  exit_date: {
    label: 'Exit Date (Optional)',
    aliases: ['exit date', 'exit_date', 'date closed', 'date_closed', 'close date', 'close_date', 'exit time', 'exit_time']
  },
  order_id: {
    label: 'Order ID (Optional)',
    aliases: ['order id', 'order_id', 'order number', 'order_no', 'orderno']
  },
  exchange_order_id: {
    label: 'Exchange Order ID (Optional)',
    aliases: ['exchange order id', 'exchange_order_id', 'exchange order no', 'exchange_order_number']
  },
  isin: {
    label: 'ISIN (Optional)',
    aliases: ['isin', 'isin code', 'isin_code']
  },
  exchange: {
    label: 'Exchange (Optional)',
    aliases: ['exchange', 'exch']
  },
  segment: {
    label: 'Segment (Optional)',
    aliases: ['segment', 'seg']
  },
  product: {
    label: 'Product (Optional)',
    aliases: ['product', 'prod', 'product type', 'product_type']
  },
  trade_time: {
    label: 'Trade Time (Optional)',
    aliases: ['time', 'trade time', 'trade_time', 'execution time']
  },
  brokerage: {
    label: 'Brokerage (Optional)',
    aliases: ['brokerage', 'brokerage fee', 'brokerage fees', 'brokerage_charges', 'brokerage charges']
  },
  stt: {
    label: 'STT / CTT (Optional)',
    aliases: ['stt', 'ctt', 'security transaction tax', 'securities transaction tax', 'stt charges', 'stt_charges']
  },
  gst: {
    label: 'GST (Optional)',
    aliases: ['gst', 'service tax', 'goods and services tax', 'gst charges', 'gst_charges']
  },
  exchange_charges: {
    label: 'Exchange Charges (Optional)',
    aliases: ['exchange charges', 'exchange transaction charges', 'exchange_charges', 'exch_charges', 'exchange fee', 'exchange fees']
  },
  sebi_charges: {
    label: 'SEBI Charges (Optional)',
    aliases: ['sebi', 'sebi charges', 'sebi_charges', 'sebi fee', 'sebi fees', 'sebi turnover fee', 'sebi turnover charges']
  },
  stamp_duty: {
    label: 'Stamp Duty (Optional)',
    aliases: ['stamp duty', 'stamp_duty', 'stamp charges', 'stamp_duty_charges']
  },
  settlement_number: {
    label: 'Settlement Number (Optional)',
    aliases: ['settlement number', 'settlement_no', 'settlement_number']
  },
  setup: {
    label: 'Strategy / Setup (Optional)',
    aliases: ['setup', 'strategy', 'playbook', 'strategy followed', 'reason', 'entry reason', 'setup name', 'strategy_focused', 'strategy_followed', 'reason for entry', 'reason_for_entry']
  },
  notes: {
    label: 'Trade Notes (Optional)',
    aliases: ['notes', 'note', 'comment', 'comments', 'remarks', 'description', 'journal notes', 'trade log']
  }
};

// Levenshtein distance helper
function levenshtein(s1: string, s2: string): number {
  const track = Array(s2.length + 1).fill(null).map(() =>
    Array(s1.length + 1).fill(null));
  for (let i = 0; i <= s1.length; i += 1) {
    track[0][i] = i;
  }
  for (let j = 0; j <= s2.length; j += 1) {
    track[j][0] = j;
  }
  for (let j = 1; j <= s2.length; j += 1) {
    for (let i = 1; i <= s1.length; i += 1) {
      const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1, // deletion
        track[j - 1][i] + 1, // insertion
        track[j - 1][i - 1] + indicator // substitution
      );
    }
  }
  return track[s2.length][s1.length];
}

// Similarity calculator with semantic word-boundary, substring, and Levenshtein matching
function stringSimilarity(s1: string, s2: string): number {
  const str1 = s1.toLowerCase().trim();
  const str2 = s2.toLowerCase().trim();
  if (str1 === str2) return 1.0;

  const words1 = str1.split(/[^a-z0-9]+/);
  const words2 = str2.split(/[^a-z0-9]+/);
  const intersection = words1.filter(w => words2.includes(w));
  
  if (intersection.length > 0) {
    const isImportantKeyword = intersection.some(w => 
      [
        'qty', 'quantity', 'shares', 'units', 'lots', 'lot', 'size', 'volume', 'vol', 'contract', 'contracts',
        'symbol', 'ticker', 'instrument', 'stock', 'date', 'time', 'entry', 'exit', 'side', 'action', 'buy', 'sell',
        'price', 'rate', 'execution', 'avg', 'average', 'pnl', 'profit', 'loss', 'gain', 'realized', 'realised',
        'brokerage', 'stt', 'gst', 'sebi', 'charges', 'fees'
      ].includes(w)
    );
    if (isImportantKeyword) {
      return 0.90 + (intersection.length / Math.max(words1.length, words2.length)) * 0.08;
    }
  }

  if (str1.length > 0 && str2.length > 0 && (str1.includes(str2) || str2.includes(str1))) {
    return 0.85;
  }

  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  const longerLength = longer.length;
  if (longerLength === 0) return 1.0;

  const levDist = levenshtein(longer, shorter);
  const levScore = (longerLength - levDist) / longerLength;
  return levScore > 0.6 ? levScore : 0.0;
}

// AI Mapping engine with overrides
function mapColumns(headers: string[], customMappings: Record<string, string> = {}): {
  mappings: Record<string, string>;
  confidenceScore: number;
  columnConfidence: Record<string, number>;
  diagnostics: string[];
} {
  const mappings: Record<string, string> = {};
  const columnConfidence: Record<string, number> = {};
  const diagnostics: string[] = [];
  
  const weights: Record<string, number> = {
    symbol: 0.3,
    side: 0.25,
    quantity: 0.25,
    trade_date: 0.2
  };
  
  let totalRequiredWeight = 0.0;
  let earnedRequiredWeight = 0.0;

  const mappedFields = new Set<string>();
  const mappedHeaders = new Set<string>();

  // 1. Process custom overrides first
  Object.keys(SCHEMA_FIELDS).forEach(field => {
    const isRequired = weights[field] !== undefined;
    if (isRequired) {
      totalRequiredWeight += weights[field];
    }

    if (customMappings[field]) {
      const overrideVal = customMappings[field];
      const matchIdx = headers.findIndex(h => h.toLowerCase().trim() === overrideVal.toLowerCase().trim());
      if (matchIdx !== -1) {
        const header = headers[matchIdx];
        mappings[field] = header;
        columnConfidence[field] = 100;
        mappedFields.add(field);
        mappedHeaders.add(header);
        if (isRequired) earnedRequiredWeight += weights[field];
        diagnostics.push(`Mapped ${SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS].label} to user override "${header}".`);
      }
    }
  });

  // 2. Generate mapping candidates
  const candidates: { field: string; header: string; score: number }[] = [];
  Object.keys(SCHEMA_FIELDS).forEach(field => {
    if (mappedFields.has(field)) return;

    const info = SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS];
    headers.forEach(header => {
      if (mappedHeaders.has(header)) return;

      const headerNorm = header.toLowerCase().trim();
      let score = 0.0;

      if (info.aliases.includes(headerNorm)) {
        score = 1.0;
      } else {
        info.aliases.forEach(alias => {
          const sim = stringSimilarity(headerNorm, alias);
          if (sim > score) score = sim;
        });
      }

      if (field === 'quantity' && score < 0.80) {
        const containsQtyWord = /qty|quantity|vol|share|unit|lot|size|contract/i.test(headerNorm);
        if (containsQtyWord) score = Math.max(score, 0.85);
      }

      if (score > 0) {
        candidates.push({ field, header, score });
      }
    });
  });

  candidates.sort((a, b) => b.score - a.score);

  // 3. Greedy match
  candidates.forEach(c => {
    if (mappedFields.has(c.field) || mappedHeaders.has(c.header)) return;

    mappings[c.field] = c.header;
    columnConfidence[c.field] = Math.round(c.score * 100);
    mappedFields.add(c.field);
    mappedHeaders.add(c.header);

    const info = SCHEMA_FIELDS[c.field as keyof typeof SCHEMA_FIELDS];
    const isRequired = weights[c.field] !== undefined;

    if (c.score >= 0.80) {
      if (isRequired) earnedRequiredWeight += weights[c.field];
      diagnostics.push(`Auto-mapped ${info.label} to "${c.header}" (${Math.round(c.score * 100)}% match).`);
    } else if (c.score >= 0.40) {
      diagnostics.push(`Suggested ${info.label} to "${c.header}" (${Math.round(c.score * 100)}% match).`);
    }
  });

  // 4. Check unmapped required fields
  Object.keys(SCHEMA_FIELDS).forEach(field => {
    const isRequired = weights[field] !== undefined;
    if (isRequired && !mappedFields.has(field)) {
      columnConfidence[field] = 0;
      diagnostics.push(`Required field ${SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS].label} is unmapped.`);
    }
  });

  const confidenceScore = totalRequiredWeight > 0 ? (earnedRequiredWeight / totalRequiredWeight) : 0;

  return {
    mappings,
    confidenceScore: Math.round(confidenceScore * 100),
    columnConfidence,
    diagnostics
  };
}

// Scans grid to locate the header row
function detectHeaderRow(grid: any[][]): {
  headerRowIndex: number;
  headers: string[];
  diagnostics: string[];
} {
  let bestRowIndex = -1;
  let bestRowHeaders: string[] = [];
  let maxMatchedCount = 0;
  let bestRowScore = 0;
  const diagnostics: string[] = [];

  const rowsToScan = Math.min(grid.length, 100);
  for (let r = 0; r < rowsToScan; r++) {
    const row = grid[r];
    if (!row || !Array.isArray(row)) continue;

    const cells = row.map(cell => String(cell || '').toLowerCase().trim()).filter(Boolean);
    if (cells.length < 3) continue;

    let matchCount = 0;
    let rowScoreSum = 0;
    
    cells.forEach(cell => {
      let isMatch = false;
      let maxCellScore = 0;
      for (const field of Object.keys(SCHEMA_FIELDS)) {
        const info = SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS];
        if (info.aliases.includes(cell)) {
          isMatch = true;
          maxCellScore = 1.0;
          break;
        }
        for (const alias of info.aliases) {
          const score = stringSimilarity(cell, alias);
          if (score >= 0.8 && score > maxCellScore) {
            isMatch = true;
            maxCellScore = score;
          }
        }
      }
      if (isMatch) {
        matchCount++;
        rowScoreSum += maxCellScore;
      }
    });

    if (matchCount >= 3) {
      if (matchCount > maxMatchedCount || (matchCount === maxMatchedCount && rowScoreSum > bestRowScore)) {
        maxMatchedCount = matchCount;
        bestRowScore = rowScoreSum;
        bestRowIndex = r;
        bestRowHeaders = row.map(cell => String(cell || '').trim());
      }
    }
  }

  if (bestRowIndex !== -1) {
    diagnostics.push(`Trade table detected on Row ${bestRowIndex + 1}.`);
  } else {
    diagnostics.push('We found data but could not identify trade columns.');
  }

  return {
    headerRowIndex: bestRowIndex,
    headers: bestRowHeaders,
    diagnostics
  };
}

// Parses dates flexibly
function parseFlexibleDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }

  const clean = dateStr.replace(/[^0-9/:\-\s]/g, '').trim();
  const parts = clean.split(/[-/ :]/);
  if (parts.length >= 3) {
    let day = parseInt(parts[0]);
    let month = parseInt(parts[1]) - 1;
    let year = parseInt(parts[2]);
    if (parts[2].length === 2) year += 2000;

    const constructed = new Date(year, month, day);
    if (!isNaN(constructed.getTime())) {
      return constructed.toISOString().split('T')[0];
    }
  }

  return new Date().toISOString().split('T')[0];
}

// Detect Broker from file signature
function detectBrokerFromGrid(grid: any[][], headers: string[]): { name: string; confidence: number } {
  const cellStrings: string[] = [];
  const rowsToScan = Math.min(grid.length, 100);
  for (let r = 0; r < rowsToScan; r++) {
    const row = grid[r];
    if (!row) continue;
    row.forEach(cell => {
      if (cell !== null && cell !== undefined) {
        cellStrings.push(String(cell).toLowerCase());
      }
    });
  }

  const fullText = cellStrings.join(' ');

  const brokerSignatures = [
    { name: 'Zerodha', keywords: ['zerodha', 'kite', 'console.zerodha', 'co-owner', 'isin'] },
    { name: 'Dhan', keywords: ['dhan', 'dhan.co', 'transaction_id', 'transaction id'] },
    { name: 'Groww', keywords: ['groww', 'groww balance', 'tax'] },
    { name: 'Upstox', keywords: ['upstox', 'rksv', 'upstox securities'] },
    { name: 'Angel One', keywords: ['angel one', 'angelone', 'angel broking'] },
    { name: '5Paisa', keywords: ['5paisa', '5 paisa'] },
    { name: 'ICICI Direct', keywords: ['icici direct', 'icicidirect', 'icici securities'] },
    { name: 'Kotak Securities', keywords: ['kotak securities', 'kotak cherry'] },
    { name: 'Fyers', keywords: ['fyers'] }
  ];

  for (const sig of brokerSignatures) {
    for (const keyword of sig.keywords) {
      if (fullText.includes(keyword)) {
        return { name: sig.name, confidence: 95 };
      }
    }
  }

  const headerText = headers.map(h => h.toLowerCase()).join(' ');
  if (headerText.includes('isin')) {
    return { name: 'Zerodha', confidence: 85 };
  }
  if (headerText.includes('transaction_id') || headerText.includes('transaction id')) {
    return { name: 'Dhan', confidence: 85 };
  }

  return { name: 'Custom Broker', confidence: 80 };
}

// Inferences segment & product dynamically
function inferSegmentAndProduct(
  symbol: string,
  productRaw: string | null,
  segmentRaw: string | null
): { segment: 'EQUITY_DELIVERY' | 'EQUITY_INTRADAY' | 'FUTURES' | 'OPTIONS' | 'CURRENCY' | 'COMMODITY'; product: string } {
  const sym = symbol.toUpperCase();
  const prod = (productRaw || '').toUpperCase();
  const seg = (segmentRaw || '').toUpperCase();

  let segment: 'EQUITY_DELIVERY' | 'EQUITY_INTRADAY' | 'FUTURES' | 'OPTIONS' | 'CURRENCY' | 'COMMODITY' = 'EQUITY_DELIVERY';
  let product = productRaw || 'CNC';

  const isOption = /\d{2}[A-Z]{3}\d+([C|P]E|[C|P])/i.test(sym) || 
                   /\d+(CE|PE|CALL|PUT)/i.test(sym) || 
                   seg.includes('OPT') || seg.includes('CE') || seg.includes('PE') ||
                   prod.includes('OPT') || prod.includes('CE') || prod.includes('PE');
                   
  const isFuture = sym.endsWith('FUT') || seg.includes('FUT') || prod.includes('FUT');

  if (isOption) {
    segment = 'OPTIONS';
    product = productRaw || 'NRML';
  } else if (isFuture) {
    segment = 'FUTURES';
    product = productRaw || 'NRML';
  } else if (prod.includes('MIS') || prod.includes('INTRADAY') || seg.includes('INTRADAY') || seg.includes('MIS')) {
    segment = 'EQUITY_INTRADAY';
    product = 'MIS';
  } else {
    segment = 'EQUITY_DELIVERY';
    product = productRaw || 'CNC';
  }

  return { segment, product };
}

// Charges Calculator
function calculateBrokerCharges(
  buySell: 'BUY' | 'SELL',
  qty: number,
  price: number,
  segment: 'EQUITY_DELIVERY' | 'EQUITY_INTRADAY' | 'FUTURES' | 'OPTIONS' | 'CURRENCY' | 'COMMODITY',
  brokerName: string
) {
  const value = qty * price;
  let brokerage = 0;
  let stt = 0;
  let exchangeCharges = 0;
  let sebiCharges = 0;
  let stampDuty = 0;

  // Zerodha / general discount broker charges
  if (segment === 'EQUITY_DELIVERY') {
    brokerage = 0;
    stt = value * 0.001; // 0.1%
    exchangeCharges = value * 0.0000345;
    sebiCharges = value * 0.000001;
    stampDuty = buySell === 'BUY' ? value * 0.00015 : 0;
  } else if (segment === 'EQUITY_INTRADAY') {
    brokerage = Math.min(20, value * 0.0003); // 0.03% or ₹20
    stt = buySell === 'SELL' ? value * 0.00025 : 0; // 0.025% on Sell
    exchangeCharges = value * 0.0000345;
    sebiCharges = value * 0.000001;
    stampDuty = buySell === 'BUY' ? value * 0.00003 : 0;
  } else if (segment === 'OPTIONS') {
    brokerage = 20; // ₹20 flat
    stt = buySell === 'SELL' ? value * 0.0005 : 0; // 0.05% on premium
    exchangeCharges = value * 0.00053;
    sebiCharges = value * 0.000001;
    stampDuty = buySell === 'BUY' ? value * 0.00003 : 0;
  } else if (segment === 'FUTURES') {
    brokerage = Math.min(20, value * 0.0003);
    stt = buySell === 'SELL' ? value * 0.0001 : 0; // 0.01% on Sell
    exchangeCharges = value * 0.000019;
    sebiCharges = value * 0.000001;
    stampDuty = buySell === 'BUY' ? value * 0.00002 : 0;
  }

  const gst = (brokerage + exchangeCharges) * 0.18;

  return {
    brokerage: Math.round(brokerage * 100) / 100,
    stt: Math.round(stt * 100) / 100,
    gst: Math.round(gst * 100) / 100,
    exchangeCharges: Math.round(exchangeCharges * 100) / 100,
    sebiCharges: Math.round(sebiCharges * 100) / 100,
    stampDuty: Math.round(stampDuty * 100) / 100
  };
}

// POST endpoint
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const customMappingsRaw = formData.get('customMappings') as string;
    
    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded.' }, { status: 400 });
    }

    const customMappings = customMappingsRaw ? JSON.parse(customMappingsRaw) : {};
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    let rawGrid: any[][] = [];
    const isCsv = file.name.endsWith('.csv');

    if (isCsv) {
      const csvText = fileBuffer.toString('utf-8');
      const parsed = Papa.parse(csvText, { skipEmptyLines: true });
      rawGrid = parsed.data as any[][];
    } else {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      rawGrid = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as any[][];
    }

    if (rawGrid.length === 0) {
      return NextResponse.json({ success: false, error: 'The uploaded file is empty.' }, { status: 400 });
    }

    // 1. Detect Header Row and Columns
    const headerResult = detectHeaderRow(rawGrid);
    if (headerResult.headerRowIndex === -1) {
      return NextResponse.json({ 
        success: false, 
        diagnostics: 'We found data but could not identify trade columns. Make sure columns like Symbol, Side, Quantity are present.',
        error: 'Missing trade columns.' 
      }, { status: 200 });
    }

    const detectedBroker = detectBrokerFromGrid(rawGrid, headerResult.headers);
    const mappingResult = mapColumns(headerResult.headers, customMappings);
    const mappings = mappingResult.mappings;

    if (!mappings.symbol) {
      return NextResponse.json({
        success: false,
        diagnostics: 'Missing Symbol column. Please specify which column contains the trade tickers.',
        error: 'Missing Symbol column.',
        detectedColumns: headerResult.headers,
        mappedColumns: Object.keys(mappings).map(k => mappings[k]),
        columnMappings: mappings
      }, { status: 200 });
    }

    // 2. Extract Data Rows and construct PortfolioTrade entries
    const parsedPortfolioTrades: PortfolioTrade[] = [];
    const rawDataRows = rawGrid.slice(headerResult.headerRowIndex + 1);
    const batchId = `import_batch_${Date.now()}`;

    rawDataRows.forEach((row, rowIndex) => {
      const nonEmpties = row.filter(c => String(c).trim() !== '');
      if (nonEmpties.length < 2) return;

      const getVal = (field: string) => {
        const headerName = mappings[field];
        if (!headerName) return null;
        const colIdx = headerResult.headers.indexOf(headerName);
        if (colIdx === -1 || colIdx >= row.length) return null;
        return row[colIdx];
      };

      const rawSym = getVal('symbol');
      if (!rawSym || String(rawSym).trim() === '') return;

      const symbol = String(rawSym).toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
      const rawSide = String(getVal('side') || 'BUY').toUpperCase();
      const side: 'BUY' | 'SELL' = (rawSide.startsWith('S') || rawSide.includes('SELL')) ? 'SELL' : 'BUY';
      
      const quantity = Math.abs(parseInt(String(getVal('quantity') || '0'))) || 0;
      const price = getVal('price') !== null && String(getVal('price')).trim() !== '' ? parseFloat(String(getVal('price'))) : 0;
      const exit_price = getVal('exit_price') !== null && String(getVal('exit_price')).trim() !== '' ? parseFloat(String(getVal('exit_price'))) : null;
      
      const rawDate = getVal('trade_date');
      const date = rawDate ? parseFlexibleDate(String(rawDate)) : new Date().toISOString().split('T')[0];
      const rawExitDate = getVal('exit_date');
      const exit_date = rawExitDate ? parseFlexibleDate(String(rawExitDate)) : date;

      const timeVal = getVal('trade_time') ? String(getVal('trade_time')).trim() : '09:15:00';
      const orderId = getVal('order_id') ? String(getVal('order_id')).trim() : `ord_${Date.now()}_${rowIndex}`;
      const exchangeOrderId = getVal('exchange_order_id') ? String(getVal('exchange_order_id')).trim() : undefined;
      const isin = getVal('isin') ? String(getVal('isin')).trim() : undefined;
      const exchange = getVal('exchange') ? String(getVal('exchange')).trim() : 'NSE';
      const productRaw = getVal('product') ? String(getVal('product')).trim() : null;
      const segmentRaw = getVal('segment') ? String(getVal('segment')).trim() : null;
      const settlementNumber = getVal('settlement_number') ? String(getVal('settlement_number')).trim() : undefined;

      const setup = getVal('setup') ? String(getVal('setup')).trim() : 'Statement Import';
      const notes = getVal('notes') ? String(getVal('notes')).trim() : '';

      // Infer segment
      const { segment, product } = inferSegmentAndProduct(symbol, productRaw, segmentRaw);

      // Charges extraction or auto-calculation
      let brokerage = getVal('brokerage') !== null ? Math.abs(parseFloat(String(getVal('brokerage')))) || 0 : 0;
      let stt = getVal('stt') !== null ? Math.abs(parseFloat(String(getVal('stt')))) || 0 : 0;
      let gst = getVal('gst') !== null ? Math.abs(parseFloat(String(getVal('gst')))) || 0 : 0;
      let exchangeCharges = getVal('exchange_charges') !== null ? Math.abs(parseFloat(String(getVal('exchange_charges')))) || 0 : 0;
      let sebiCharges = getVal('sebi_charges') !== null ? Math.abs(parseFloat(String(getVal('sebi_charges')))) || 0 : 0;
      let stampDuty = getVal('stamp_duty') !== null ? Math.abs(parseFloat(String(getVal('stamp_duty')))) || 0 : 0;

      const sumCharges = brokerage + stt + gst + exchangeCharges + sebiCharges + stampDuty;

      // Check if pre-paired trade in statement row
      const isPrePaired = exit_price !== null && exit_price > 0;

      if (isPrePaired) {
        // Pre-paired trade split into BUY and SELL executions
        const exitPriceVal = exit_price!;
        
        // 1. Entry execution
        const calcCharges1 = sumCharges === 0 ? calculateBrokerCharges('BUY', quantity, price, segment, detectedBroker.name) : {
          brokerage: brokerage / 2, stt: stt / 2, gst: gst / 2, exchangeCharges: exchangeCharges / 2, sebiCharges: sebiCharges / 2, stampDuty: stampDuty / 2
        };
        const entryTrade: PortfolioTrade = {
          tradeId: `pt_${Date.now()}_${rowIndex}_buy`,
          orderId,
          exchangeOrderId,
          symbol,
          isin,
          exchange,
          segment,
          product,
          buySell: side === 'BUY' ? 'BUY' : 'SELL', // Entry side
          quantity,
          price,
          tradeDate: date,
          tradeTime: '09:15:00',
          ...calcCharges1,
          netAmount: side === 'BUY' 
            ? (quantity * price) + Object.values(calcCharges1).reduce((s, c) => s + c, 0)
            : (quantity * price) - Object.values(calcCharges1).reduce((s, c) => s + c, 0),
          settlementNumber,
          sourceBroker: detectedBroker.name,
          importBatchId: batchId,
          notes: `${notes} (Imported Entry)`.trim(),
          emotion: 'Disciplined',
          mistakes: [],
          lessonsLearned: ''
        };
        parsedPortfolioTrades.push(entryTrade);

        // 2. Exit execution
        const calcCharges2 = sumCharges === 0 ? calculateBrokerCharges('SELL', quantity, exitPriceVal, segment, detectedBroker.name) : {
          brokerage: brokerage / 2, stt: stt / 2, gst: gst / 2, exchangeCharges: exchangeCharges / 2, sebiCharges: sebiCharges / 2, stampDuty: stampDuty / 2
        };
        const exitTrade: PortfolioTrade = {
          tradeId: `pt_${Date.now()}_${rowIndex}_sell`,
          orderId: `${orderId}_exit`,
          exchangeOrderId,
          symbol,
          isin,
          exchange,
          segment,
          product,
          buySell: side === 'BUY' ? 'SELL' : 'BUY', // Exit side
          quantity,
          price: exitPriceVal,
          tradeDate: exit_date,
          tradeTime: '15:15:00',
          ...calcCharges2,
          netAmount: side === 'BUY'
            ? (quantity * exitPriceVal) - Object.values(calcCharges2).reduce((s, c) => s + c, 0)
            : (quantity * exitPriceVal) + Object.values(calcCharges2).reduce((s, c) => s + c, 0),
          settlementNumber,
          sourceBroker: detectedBroker.name,
          importBatchId: batchId,
          notes: `${notes} (Imported Exit)`.trim(),
          emotion: 'Disciplined',
          mistakes: [],
          lessonsLearned: ''
        };
        parsedPortfolioTrades.push(exitTrade);

      } else {
        // Single execution row
        const calcCharges = sumCharges === 0 ? calculateBrokerCharges(side, quantity, price, segment, detectedBroker.name) : {
          brokerage, stt, gst, exchangeCharges, sebiCharges, stampDuty
        };
        const portfolioTrade: PortfolioTrade = {
          tradeId: `pt_${Date.now()}_${rowIndex}`,
          orderId,
          exchangeOrderId,
          symbol,
          isin,
          exchange,
          segment,
          product,
          buySell: side,
          quantity,
          price,
          tradeDate: date,
          tradeTime: timeVal,
          ...calcCharges,
          netAmount: side === 'BUY'
            ? (quantity * price) + Object.values(calcCharges).reduce((s, c) => s + c, 0)
            : (quantity * price) - Object.values(calcCharges).reduce((s, c) => s + c, 0),
          settlementNumber,
          sourceBroker: detectedBroker.name,
          importBatchId: batchId,
          notes: notes.trim() || undefined,
          emotion: 'Disciplined',
          mistakes: [],
          lessonsLearned: ''
        };
        parsedPortfolioTrades.push(portfolioTrade);
      }
    });

    if (parsedPortfolioTrades.length === 0) {
      return NextResponse.json({ 
        success: false, 
        diagnostics: 'We found the header row but could not extract any valid trades. Check date format and quantity/price columns.',
        error: 'No data records found.' 
      }, { status: 200 });
    }

    // 3. Load database state and run Portfolio engine to generate preview simple trades
    const storeData = await getStoreData();
    const existingPortfolioTrades = storeData?.portfolioTrades || [];
    const corporateActions = storeData?.corporateActions || [];
    
    // Combine existing trades with new parsed trades for simulation
    const combinedTrades = [...existingPortfolioTrades, ...parsedPortfolioTrades];

    const prices: Record<string, number> = {};
    if (storeData?.portfolioHoldings) {
      storeData.portfolioHoldings.forEach((h: any) => { prices[h.symbol] = h.currentPrice; });
    }

    const initialCash = storeData?.bankAccounts && storeData.bankAccounts.length > 0
      ? storeData.bankAccounts.reduce((sum: number, ba: any) => sum + (ba.currentBalance || 0), 0)
      : 500000;

    const results = runPortfolioAccounting(combinedTrades, corporateActions, prices, initialCash);

    // 4. Map engine closed/open results back to preview simple Trade[] structures for UI
    const previewSimpleTrades: Trade[] = [];

    // Map realized closed trades belonging to this imported batch
    results.realizedTrades.forEach(rt => {
      const sellTrade = parsedPortfolioTrades.find(t => t.tradeId === rt.tradeId);
      if (sellTrade) {
        previewSimpleTrades.push({
          id: rt.tradeId,
          date: sellTrade.tradeDate,
          symbol: sellTrade.symbol,
          setup: sellTrade.product || 'FIFO Match',
          side: 'SELL',
          quantity: sellTrade.quantity,
          entryPrice: rt.fifoCost / sellTrade.quantity,
          exitPrice: sellTrade.price,
          pnl: rt.netProfit,
          rr: 2.0,
          brokerId: 'b1', // fallback
          status: 'CLOSED',
          tags: ['Imported', sellTrade.segment],
          notes: sellTrade.notes || `FIFO Realized trade. Charges: ₹${rt.charges.toLocaleString('en-IN')}`,
          emotion: sellTrade.emotion || 'Disciplined',
          mistakes: sellTrade.mistakes || [],
          lessonsLearned: sellTrade.lessonsLearned || `Holding period: ${rt.holdingPeriod} days. Tax Category: ${rt.taxCategory}`
        });
      }
    });

    // Map open lots belonging to this imported batch
    results.openLots.forEach(lot => {
      const buyTrade = parsedPortfolioTrades.find(t => t.tradeId === lot.sourceTradeId);
      if (buyTrade) {
        previewSimpleTrades.push({
          id: lot.id,
          date: lot.date,
          symbol: lot.symbol,
          setup: 'Open Position',
          side: 'BUY',
          quantity: lot.quantity,
          entryPrice: lot.price,
          exitPrice: 0,
          pnl: 0,
          rr: 2.0,
          brokerId: 'b1',
          status: 'OPEN',
          tags: ['Open Position', lot.segment],
          notes: buyTrade.notes || `FIFO Open lot. Price: ₹${lot.price.toLocaleString('en-IN')}`,
          emotion: buyTrade.emotion || 'Disciplined',
          mistakes: buyTrade.mistakes || [],
          lessonsLearned: buyTrade.lessonsLearned || ''
        });
      }
    });

    // Compile diagnostics
    const warnTexts = results.warnings.filter(w => w.severity === 'WARNING').map(w => `${w.symbol}: ${w.description}`);
    const engineDiags = warnTexts.length > 0 ? [`Matching warnings:`, ...warnTexts] : [];
    
    const allDiagnose = [
      ...headerResult.diagnostics,
      ...mappingResult.diagnostics,
      `Detected Broker: ${detectedBroker.name} (${detectedBroker.confidence}% confidence)`,
      `Extracted ${parsedPortfolioTrades.length} executions. Generated ${previewSimpleTrades.length} preview matched/open trades.`,
      ...engineDiags
    ];

    return NextResponse.json({
      success: true,
      detectedRow: headerResult.headerRowIndex + 1,
      confidenceScore: mappingResult.confidenceScore,
      columnConfidence: mappingResult.columnConfidence,
      diagnostics: allDiagnose.join(' \n'),
      columnMappings: mappings,
      detectedColumns: headerResult.headers,
      mappedColumns: Object.keys(mappings).map(k => mappings[k]),
      trades: previewSimpleTrades,
      portfolioTrades: parsedPortfolioTrades, // Include raw PortfolioTrade objects for store persistence
      rawExecutionsCount: parsedPortfolioTrades.length,
      detectedBroker: detectedBroker.name,
      detectedBrokerConfidence: detectedBroker.confidence,
      rawGridPreview: rawGrid.slice(0, 20)
    });

  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ 
      success: false, 
      error: err.message || 'Internal server error while parsing file.',
      diagnostics: 'Internal server error: ' + (err.message || 'Failed parsing')
    }, { status: 500 });
  }
}
