import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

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
      'sell quantity', 'traded quantity', 'QTY', 'qty', 'QUANTITY', 'qty. for quantity'
    ]
  },
  price: {
    label: 'Entry Price',
    aliases: ['price', 'avg price', 'average price', 'execution price', 'trade price', 'fill price', 'rate', 'execution_price', 'entry price', 'entry_price', 'entry rate', 'buy price', 'buy_price']
  },
  exit_price: {
    label: 'Exit Price',
    aliases: ['exit price', 'exit_price', 'exit rate', 'sell price', 'sell_price', 'close price', 'close_price', 'exit avg price', 'exit_avg_price']
  },
  trade_date: {
    label: 'Trade Date / Time',
    aliases: ['date', 'trade date', 'trade_date', 'execution date', 'trade time', 'trade_time', 'time', 'entry date', 'entry_date', 'date opened', 'date_opened', 'open date', 'open_date', 'date_time']
  },
  exit_date: {
    label: 'Exit Date',
    aliases: ['exit date', 'exit_date', 'date closed', 'date_closed', 'close date', 'close_date', 'exit time', 'exit_time']
  },
  pnl: {
    label: 'PnL / Profit',
    aliases: ['pnl', 'realized pnl', 'realised_pnl', 'realized_pnl', 'profit', 'loss', 'net profit', 'net_profit', 'gain', 'gain/loss', 'net_pnl', 'net p&l', 'realized profit', 'profit loss', 'profit/loss', 'p&l']
  },
  setup: {
    label: 'Strategy / Setup',
    aliases: ['setup', 'strategy', 'playbook', 'strategy followed', 'reason', 'entry reason', 'setup name', 'strategy_focused', 'strategy_followed', 'reason for entry', 'reason_for_entry']
  },
  brokerage: {
    label: 'Brokerage / Fees',
    aliases: ['brokerage', 'brokerage charges', 'charges', 'fees', 'fee', 'commission', 'commissions', 'exchange transaction charges', 'sebi', 'stt', 'gst', 'stamp duty']
  },
  stop_loss: {
    label: 'Stop Loss',
    aliases: ['stop loss', 'stop_loss', 'sl', 'stoploss', 'stoploss value', 'stoploss_value', 'trigger price', 'trigger_price']
  },
  take_profit: {
    label: 'Take Profit',
    aliases: ['take profit', 'take_profit', 'tp', 'target', 'target price', 'target_price', 'limit price', 'limit_price']
  },
  rr: {
    label: 'Risk-Reward Ratio',
    aliases: ['rr', 'r:r', 'risk reward', 'risk_reward', 'risk to reward', 'risk_to_reward_ratio']
  },
  capital: {
    label: 'Capital Deployed',
    aliases: ['capital', 'margin', 'amount', 'funds', 'investment', 'capital deployed', 'margin utilized', 'balance', 'equity', 'value', 'traded capital', 'traded_capital']
  },
  broker: {
    label: 'Execution Broker',
    aliases: ['broker', 'platform', 'exchange', 'account', 'demat', 'demat provider', 'broker name', 'execution platform']
  },
  notes: {
    label: 'Trade Notes',
    aliases: ['notes', 'note', 'comment', 'comments', 'remarks', 'description', 'journal notes', 'trade log']
  },
  return_percentage: {
    label: 'Return Percentage',
    aliases: ['return percentage', 'return_percentage', 'return %', 'return percent', 'roi', 'yield']
  },
  holding_period: {
    label: 'Holding Period',
    aliases: ['holding period', 'holding_period', 'duration', 'days', 'time held', 'holding time']
  },
  analysis: {
    label: 'Analysis',
    aliases: ['analysis', 'trade analysis', 'trade_analysis', 'remarks', 'reasoning']
  },
  emotion: {
    label: 'Emotion',
    aliases: ['emotion', 'psychology', 'mindset', 'feeling']
  },
  chart_link: {
    label: 'Chart Link',
    aliases: ['chart link', 'chart_link', 'screenshot url', 'screenshot_url', 'chart', 'image link']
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

  // Exact word boundary matches (semantic similarity)
  const words1 = str1.split(/[^a-z0-9]+/);
  const words2 = str2.split(/[^a-z0-9]+/);
  const intersection = words1.filter(w => words2.includes(w));
  
  if (intersection.length > 0) {
    const isImportantKeyword = intersection.some(w => 
      [
        // Quantity terms
        'qty', 'quantity', 'shares', 'units', 'lots', 'lot', 'size', 'volume', 'vol', 'contract', 'contracts',
        // Symbol terms
        'symbol', 'ticker', 'instrument', 'stock',
        // Date terms
        'date', 'time', 'entry', 'exit',
        // Side terms
        'side', 'action', 'buy', 'sell', 'direction',
        // Price terms
        'price', 'rate', 'execution', 'avg', 'average',
        // PnL terms
        'pnl', 'profit', 'loss', 'gain', 'realized', 'realised',
        // Setup terms
        'strategy', 'setup', 'playbook',
        // Capital terms
        'capital', 'margin', 'investment', 'amount',
        // Broker terms
        'broker', 'platform', 'exchange', 'demat',
        // Notes terms
        'notes', 'note', 'comment', 'comments', 'remarks'
      ].includes(w)
    );
    if (isImportantKeyword) {
      return 0.90 + (intersection.length / Math.max(words1.length, words2.length)) * 0.08;
    }
  }

  // Substring matching (only if both are non-empty to prevent empty headers matching)
  if (str1.length > 0 && str2.length > 0 && (str1.includes(str2) || str2.includes(str1))) {
    return 0.85;
  }

  // Levenshtein similarity fallback
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  const longerLength = longer.length;
  if (longerLength === 0) return 1.0;

  const levDist = levenshtein(longer, shorter);
  const levScore = (longerLength - levDist) / longerLength;
  return levScore > 0.6 ? levScore : 0.0;
}

// AI Mapping engine with overrides (Greedy matching to prevent double-mapping columns)
function mapColumns(headers: string[], customMappings: Record<string, string> = {}): {
  mappings: Record<string, string>;
  confidenceScore: number;
  columnConfidence: Record<string, number>;
  diagnostics: string[];
} {
  const mappings: Record<string, string> = {};
  const columnConfidence: Record<string, number> = {};
  const diagnostics: string[] = [];
  
  // Weights representing core fields for confidence score
  const weights: Record<string, number> = {
    symbol: 0.25,
    side: 0.2,
    quantity: 0.2,
    trade_date: 0.15,
    price: 0.1,
    pnl: 0.1
  };
  
  let totalRequiredWeight = 0.0;
  let earnedRequiredWeight = 0.0;

  const mappedFields = new Set<string>();
  const mappedHeaders = new Set<string>();

  // 1. Process custom overrides first (absolute priority)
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

  // 2. Generate mapping candidates for remaining unmapped fields and headers
  const candidates: { field: string; header: string; score: number }[] = [];
  Object.keys(SCHEMA_FIELDS).forEach(field => {
    if (mappedFields.has(field)) return;

    const info = SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS];
    headers.forEach(header => {
      if (mappedHeaders.has(header)) return;

      const headerNorm = header.toLowerCase().trim();
      let score = 0.0;

      // Exact match alias check
      if (info.aliases.includes(headerNorm)) {
        score = 1.0;
      } else {
        // Fuzzy alias checks
        info.aliases.forEach(alias => {
          const sim = stringSimilarity(headerNorm, alias);
          if (sim > score) score = sim;
        });
      }

      // Quantity safety override
      if (field === 'quantity' && score < 0.80) {
        const containsQtyWord = /qty|quantity|vol|share|unit|lot|size|contract/i.test(headerNorm);
        if (containsQtyWord) {
          score = Math.max(score, 0.85);
        }
      }

      if (score > 0) {
        candidates.push({ field, header, score });
      }
    });
  });

  // 3. Sort candidates by score descending
  candidates.sort((a, b) => b.score - a.score);

  // 4. Greedy match remaining unmapped pairs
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
      diagnostics.push(`Suggested ${info.label} to "${c.header}" (${Math.round(c.score * 100)}% match, check manual mapping).`);
    }
  });

  // 5. Check unmapped required fields
  Object.keys(SCHEMA_FIELDS).forEach(field => {
    const isRequired = weights[field] !== undefined;
    if (isRequired && !mappedFields.has(field)) {
      columnConfidence[field] = 0;
      diagnostics.push(`Required field ${SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS].label} is unmapped (no match found).`);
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

// Scans grid to locate the header row using count and score sums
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

// Parses string date formats
function parseFlexibleDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString();
  
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }

  const clean = dateStr.replace(/[^0-9/:\-\s]/g, '').trim();
  const parts = clean.split(/[-/ :]/);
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
      return constructed.toISOString();
    }
  }

  return new Date().toISOString();
}

function detectBrokerFromGrid(grid: any[][], headers: string[]): { name: string; confidence: number } {
  // Flatten first 100 rows into a string to search for signature keywords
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

  // Define keyword-based brokers
  const brokerSignatures = [
    { name: 'Zerodha', keywords: ['zerodha', 'kite', 'console.zerodha', 'co-owner', 'isin'] },
    { name: 'Dhan', keywords: ['dhan', 'dhan.co', 'transaction_id', 'transaction id'] },
    { name: 'Groww', keywords: ['groww', 'groww balance', 'tax'] },
    { name: 'Upstox', keywords: ['upstox', 'rksv', 'upstox securities'] },
    { name: 'Angel One', keywords: ['angel one', 'angelone', 'angel broking'] },
    { name: '5Paisa', keywords: ['5paisa', '5 paisa'] },
    { name: 'ICICI Direct', keywords: ['icici direct', 'icicidirect', 'icici securities'] },
    { name: 'Kotak Securities', keywords: ['kotak securities', 'kotak cherry'] },
    { name: 'Sharekhan', keywords: ['sharekhan'] },
    { name: 'Motilal Oswal', keywords: ['motilal oswal', 'mosl'] },
    { name: 'Fyers', keywords: ['fyers'] },
    { name: 'Interactive Brokers', keywords: ['interactive brokers', 'ibkr', 'asset class', 'underlying', 'client account description'] },
    { name: 'Binance', keywords: ['binance', 'usdt', 'bnb'] },
    { name: 'TradeZella', keywords: ['tradezella', 'zella'] },
    { name: 'TraderSync', keywords: ['tradersync'] },
    { name: 'Edgewonk', keywords: ['edgewonk'] }
  ];

  // 1. Search for keyword signatures
  for (const sig of brokerSignatures) {
    for (const keyword of sig.keywords) {
      if (fullText.includes(keyword)) {
        return { name: sig.name, confidence: 95 };
      }
    }
  }

  // 2. Fallback to header matching analysis
  const headerText = headers.map(h => h.toLowerCase()).join(' ');
  if (headerText.includes('isin')) {
    return { name: 'Zerodha', confidence: 85 };
  }
  if (headerText.includes('transaction_id') || headerText.includes('transaction id')) {
    return { name: 'Dhan', confidence: 85 };
  }
  if (headerText.includes('asset class') || headerText.includes('realized p/l')) {
    return { name: 'Interactive Brokers', confidence: 90 };
  }
  if (headerText.includes('playbook') || headerText.includes('tradezella')) {
    return { name: 'TradeZella', confidence: 85 };
  }
  if (headerText.includes('tradersync')) {
    return { name: 'TraderSync', confidence: 85 };
  }
  if (headerText.includes('edgewonk')) {
    return { name: 'Edgewonk', confidence: 85 };
  }

  return { name: 'Custom Broker', confidence: 80 };
}

// POST handler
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

    // 1. Detect Header Row
    const headerResult = detectHeaderRow(rawGrid);
    if (headerResult.headerRowIndex === -1) {
      return NextResponse.json({ 
        success: false, 
        diagnostics: 'We found data but could not identify trade columns. Make sure columns like Symbol, Side, Quantity are present.',
        error: 'Missing trade columns.' 
      }, { status: 200 });
    }

    const detectedBroker = detectBrokerFromGrid(rawGrid, headerResult.headers);

    // 2. Perform AI Column Mapping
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

    // 3. Extract Data Rows
    const dataRecords: any[] = [];
    const rawDataRows = rawGrid.slice(headerResult.headerRowIndex + 1);

    rawDataRows.forEach((row) => {
      // Skip mostly empty / spacer rows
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
      if (!rawSym || String(rawSym).trim() === '') return; // Skip rows lacking ticker symbol

      const symbol = String(rawSym).toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
      const rawSide = String(getVal('side') || 'BUY').toUpperCase();
      const side: 'BUY' | 'SELL' = (rawSide.startsWith('S') || rawSide.includes('SELL')) ? 'SELL' : 'BUY';
      
      let quantity = Math.abs(parseInt(String(getVal('quantity') || '0'))) || 0;
      let price = getVal('price') !== null && String(getVal('price')).trim() !== '' ? parseFloat(String(getVal('price'))) : null;
      let exit_price = getVal('exit_price') !== null && String(getVal('exit_price')).trim() !== '' ? parseFloat(String(getVal('exit_price'))) : null;
      
      const rawDate = getVal('trade_date');
      const date = rawDate ? parseFlexibleDate(String(rawDate)) : new Date().toISOString();

      const rawExitDate = getVal('exit_date');
      const exit_date = rawExitDate ? parseFlexibleDate(String(rawExitDate)) : null;

      const rawPnL = getVal('pnl');
      let pnl = rawPnL !== null && String(rawPnL).trim() !== '' ? parseFloat(String(rawPnL)) : null;

      const brokerage = parseFloat(String(getVal('brokerage') || '0')) || 0;
      const setup = String(getVal('setup') || 'Statement Import').trim();

      const sl = getVal('stop_loss') !== null && String(getVal('stop_loss')).trim() !== '' ? parseFloat(String(getVal('stop_loss'))) : null;
      const tp = getVal('take_profit') !== null && String(getVal('take_profit')).trim() !== '' ? parseFloat(String(getVal('take_profit'))) : null;
      const rr = getVal('rr') !== null && String(getVal('rr')).trim() !== '' ? parseFloat(String(getVal('rr'))) : 2.0;

      const rawCapital = getVal('capital');
      let capital = rawCapital !== null && String(rawCapital).trim() !== '' ? parseFloat(String(rawCapital)) : null;

      const rawBroker = getVal('broker');
      const broker = rawBroker ? String(rawBroker).trim() : null;

      const rawNotes = getVal('notes');
      const notes = rawNotes ? String(rawNotes).trim() : null;

      // Extract V3 custom fields
      const return_percentage = getVal('return_percentage') !== null && String(getVal('return_percentage')).trim() !== '' ? parseFloat(String(getVal('return_percentage')).replace(/%/g, '')) : null;
      const holding_period = getVal('holding_period') !== null ? String(getVal('holding_period')).trim() : null;
      const analysis = getVal('analysis') !== null ? String(getVal('analysis')).trim() : null;
      const emotion = getVal('emotion') !== null ? String(getVal('emotion')).trim() : null;
      const chart_link = getVal('chart_link') !== null ? String(getVal('chart_link')).trim() : null;

      // Robust fallback calculation for price/qty/exit_price from Capital & PnL
      if (quantity === 0) {
        if (capital && capital > 0) {
          quantity = 1;
          price = capital;
          if (pnl !== null) {
            exit_price = side === 'BUY' ? (price + pnl) : (price - pnl);
          } else {
            exit_price = price;
          }
        }
      } else {
        if (price === null && capital && capital > 0) {
          price = capital / quantity;
        }
      }

      if (price !== null && exit_price === null && pnl !== null && quantity > 0) {
        exit_price = side === 'BUY' ? price + (pnl / quantity) : price - (pnl / quantity);
      }

      dataRecords.push({
        date,
        symbol,
        side,
        quantity,
        price,
        exit_price,
        exit_date,
        pnl,
        brokerage,
        setup,
        sl,
        tp,
        rr,
        capital,
        broker,
        notes,
        return_percentage,
        holding_period,
        analysis,
        emotion,
        chart_link
      });
    });

    if (dataRecords.length === 0) {
      return NextResponse.json({ 
        success: false, 
        diagnostics: 'We found the header row but could not extract any valid data rows. Check format.',
        error: 'No data records found.' 
      }, { status: 200 });
    }

    // 4. Determine if executions vs pre-paired trades
    let isPrePaired = false;
    if (mappings.exit_price && dataRecords.some(r => r.exit_price !== null)) {
      isPrePaired = true;
    } else if (mappings.pnl && dataRecords.some(r => r.pnl !== null)) {
      // Check if opposing execution sides exist for the same symbol (implying raw logs)
      const hasOppositeSides = dataRecords.some(r1 => {
        if (r1.side === 'BUY') {
          return dataRecords.some(r2 => r2.symbol === r1.symbol && r2.side === 'SELL');
        }
        return false;
      });
      isPrePaired = !hasOppositeSides;
    }

    let finalTrades: any[] = [];

    if (isPrePaired) {
      // Pre-paired rows: map directly to Zella trades
      dataRecords.forEach((record) => {
        const entPrice = record.price !== null ? record.price : 0;
        const exPrice = record.exit_price !== null ? record.exit_price : 0;
        const isClosed = exPrice > 0;
        
        let calculatedPnL = record.pnl;
        if (calculatedPnL === null && isClosed) {
          calculatedPnL = record.side === 'BUY' 
            ? (exPrice - entPrice) * record.quantity 
            : (entPrice - exPrice) * record.quantity;
          calculatedPnL = calculatedPnL - record.brokerage;
        } else if (!isClosed) {
          calculatedPnL = null;
        }

        let customNotes = record.notes || '';
        if (record.capital) {
          customNotes = `Capital Deployed: ₹${record.capital.toLocaleString('en-IN')}. ${customNotes}`;
        }
        if (record.broker) {
          customNotes = `Broker: ${record.broker}. ${customNotes}`;
        }

        finalTrades.push({
          date: record.date,
          symbol: record.symbol,
          setup: record.setup,
          side: record.side,
          quantity: record.quantity,
          entryPrice: entPrice,
          exitPrice: exPrice,
          pnl: calculatedPnL !== null ? Math.round(calculatedPnL * 100) / 100 : null,
          rr: record.rr || 2.0,
          status: isClosed ? 'CLOSED' : 'OPEN',
          tags: ['Imported'],
          notes: customNotes.trim() || `Imported pre-paired trade. Exit Date: ${record.exit_date ? new Date(record.exit_date).toLocaleDateString() : '-'}`,
          emotion: record.emotion || 'Disciplined',
          mistakes: [],
          lessonsLearned: 'Universal statement import.',
          returnPercentage: record.return_percentage !== null && record.return_percentage !== undefined ? record.return_percentage : undefined,
          holdingPeriod: record.holding_period || undefined,
          analysis: record.analysis || undefined,
          chartLink: record.chart_link || undefined,
          stoplossValue: record.sl !== null && record.sl !== undefined ? record.sl : undefined
        });
      });
    } else {
      // Raw execution logs: run FIFO Matching Engine to pair them
      const sorted = [...dataRecords].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      const groups: Record<string, typeof dataRecords> = {};
      sorted.forEach(rec => {
        if (!groups[rec.symbol]) groups[rec.symbol] = [];
        groups[rec.symbol].push(rec);
      });

      Object.keys(groups).forEach(symbol => {
        const symbolExecs = groups[symbol];
        const buyQueue: { date: string; qty: number; price: number; fees: number; setup: string; notes?: string; broker?: string; capital?: number }[] = [];
        const sellQueue: { date: string; qty: number; price: number; fees: number; setup: string; notes?: string; broker?: string; capital?: number }[] = [];

        symbolExecs.forEach(exec => {
          let remainingQty = exec.quantity;
          const unitFees = exec.brokerage / exec.quantity;
          const execPrice = exec.price !== null ? exec.price : 0;

          if (exec.side === 'BUY') {
            while (sellQueue.length > 0 && remainingQty > 0) {
              const firstSell = sellQueue[0];
              const matchedQty = Math.min(firstSell.qty, remainingQty);
              const tradePnL = (firstSell.price - execPrice) * matchedQty - (unitFees * matchedQty) - (firstSell.fees * matchedQty);
              
              let customNotes = exec.notes || firstSell.notes || '';
              if (exec.capital || firstSell.capital) {
                const capVal = exec.capital || firstSell.capital;
                customNotes = `Capital Deployed: ₹${capVal?.toLocaleString('en-IN')}. ${customNotes}`;
              }
              if (exec.broker || firstSell.broker) {
                const brokerVal = exec.broker || firstSell.broker;
                customNotes = `Broker: ${brokerVal}. ${customNotes}`;
              }

              finalTrades.push({
                date: exec.date,
                symbol: symbol,
                setup: exec.setup !== 'Statement Import' ? exec.setup : firstSell.setup,
                side: 'SELL', // Short position closed
                quantity: matchedQty,
                entryPrice: firstSell.price,
                exitPrice: execPrice,
                pnl: Math.round(tradePnL * 100) / 100,
                rr: 2.0,
                status: 'CLOSED',
                tags: ['Imported'],
                notes: `FIFO Paired Executions. BUY: ${new Date(exec.date).toLocaleString()}, SELL: ${new Date(firstSell.date).toLocaleString()}. ${customNotes}`.trim(),
                emotion: 'Disciplined',
                mistakes: [],
                lessonsLearned: 'Imported executions.'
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
                price: execPrice,
                fees: unitFees,
                setup: exec.setup,
                notes: exec.notes || undefined,
                broker: exec.broker || undefined,
                capital: exec.capital || undefined
              });
            }
          } else {
            // SELL
            while (buyQueue.length > 0 && remainingQty > 0) {
              const firstBuy = buyQueue[0];
              const matchedQty = Math.min(firstBuy.qty, remainingQty);
              const tradePnL = (execPrice - firstBuy.price) * matchedQty - (unitFees * matchedQty) - (firstBuy.fees * matchedQty);

              let customNotes = exec.notes || firstBuy.notes || '';
              if (exec.capital || firstBuy.capital) {
                const capVal = exec.capital || firstBuy.capital;
                customNotes = `Capital Deployed: ₹${capVal?.toLocaleString('en-IN')}. ${customNotes}`;
              }
              if (exec.broker || firstBuy.broker) {
                const brokerVal = exec.broker || firstBuy.broker;
                customNotes = `Broker: ${brokerVal}. ${customNotes}`;
              }

              finalTrades.push({
                date: firstBuy.date,
                symbol: symbol,
                setup: firstBuy.setup !== 'Statement Import' ? firstBuy.setup : exec.setup,
                side: 'BUY', // Long position closed
                quantity: matchedQty,
                entryPrice: firstBuy.price,
                exitPrice: execPrice,
                pnl: Math.round(tradePnL * 100) / 100,
                rr: 2.0,
                status: 'CLOSED',
                tags: ['Imported'],
                notes: `FIFO Paired Executions. BUY: ${new Date(firstBuy.date).toLocaleString()}, SELL: ${new Date(exec.date).toLocaleString()}. ${customNotes}`.trim(),
                emotion: 'Disciplined',
                mistakes: [],
                lessonsLearned: 'Imported executions.'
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
                price: execPrice,
                fees: unitFees,
                setup: exec.setup,
                notes: exec.notes || undefined,
                broker: exec.broker || undefined,
                capital: exec.capital || undefined
              });
            }
          }
        });

        // Leftover buys as OPEN trades
        buyQueue.forEach(buy => {
          let customNotes = buy.notes || '';
          if (buy.capital) {
            customNotes = `Capital Deployed: ₹${buy.capital.toLocaleString('en-IN')}. ${customNotes}`;
          }
          if (buy.broker) {
            customNotes = `Broker: ${buy.broker}. ${customNotes}`;
          }

          finalTrades.push({
            date: buy.date,
            symbol: symbol,
            setup: buy.setup,
            side: 'BUY',
            quantity: buy.qty,
            entryPrice: buy.price,
            exitPrice: null,
            pnl: null,
            rr: 2.0,
            status: 'OPEN',
            tags: ['Imported', 'Open Position'],
            notes: `Open buy execution. ${customNotes}`.trim(),
            emotion: 'Disciplined',
            mistakes: [],
            lessonsLearned: ''
          });
        });

        // Leftover sells as OPEN trades
        sellQueue.forEach(sell => {
          let customNotes = sell.notes || '';
          if (sell.capital) {
            customNotes = `Capital Deployed: ₹${sell.capital.toLocaleString('en-IN')}. ${customNotes}`;
          }
          if (sell.broker) {
            customNotes = `Broker: ${sell.broker}. ${customNotes}`;
          }

          finalTrades.push({
            date: sell.date,
            symbol: symbol,
            setup: sell.setup,
            side: 'SELL',
            quantity: sell.qty,
            entryPrice: sell.price,
            exitPrice: null,
            pnl: null,
            rr: 2.0,
            status: 'OPEN',
            tags: ['Imported', 'Open Position'],
            notes: `Open short execution. ${customNotes}`.trim(),
            emotion: 'Disciplined',
            mistakes: [],
            lessonsLearned: ''
          });
        });
      });
    }

    const allDiagnose = [
      ...headerResult.diagnostics,
      ...mappingResult.diagnostics,
      `Detected Broker: ${detectedBroker.name} (${detectedBroker.confidence}% confidence)`,
      `Successfully matched and created ${finalTrades.length} trades.`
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
      trades: finalTrades,
      rawExecutionsCount: dataRecords.length,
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
