import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

// Rules Engine mappings for standard columns to aliases
const SCHEMA_FIELDS = {
  symbol: {
    label: 'Symbol',
    aliases: ['symbol', 'ticker', 'instrument', 'stock', 'traded in', 'traded_in', 'contract', 'isin', 'script', 'security']
  },
  side: {
    label: 'Side (BUY/SELL)',
    aliases: ['side', 'type', 'buy/sell', 'transaction type', 'transaction_type', 'action', 'buy', 'sell', 'direction', 'b/s']
  },
  quantity: {
    label: 'Quantity',
    aliases: ['quantity', 'qty', 'volume', 'filled quantity', 'fill_quantity', 'shares', 'size', 'filled_qty', 'qty_filled']
  },
  price: {
    label: 'Entry/Execution Price',
    aliases: ['price', 'avg price', 'average price', 'execution price', 'trade price', 'fill price', 'rate', 'execution_price', 'entry price', 'entry_price', 'entry rate', 'buy price', 'buy_price']
  },
  exit_price: {
    label: 'Exit Price',
    aliases: ['exit price', 'exit_price', 'exit rate', 'sell price', 'sell_price', 'close price', 'close_price', 'exit avg price', 'exit_avg_price']
  },
  trade_date: {
    label: 'Trade Date',
    aliases: ['date', 'trade date', 'trade_date', 'execution date', 'trade time', 'trade_time', 'time', 'entry date', 'entry_date', 'date opened', 'date_opened', 'open date', 'open_date', 'date_time']
  },
  exit_date: {
    label: 'Exit Date',
    aliases: ['exit date', 'exit_date', 'date closed', 'date_closed', 'close date', 'close_date', 'exit time', 'exit_time']
  },
  pnl: {
    label: 'PnL',
    aliases: ['pnl', 'realized pnl', 'realised_pnl', 'realized_pnl', 'profit', 'loss', 'net profit', 'net_profit', 'gain', 'gain/loss', 'net_pnl', 'net p&l']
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

// Similarity calculator
function stringSimilarity(s1: string, s2: string): number {
  const str1 = s1.toLowerCase().trim();
  const str2 = s2.toLowerCase().trim();
  if (str1 === str2) return 1.0;
  if (str1.includes(str2) || str2.includes(str1)) {
    return 0.85; // boost substring match
  }
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  const longerLength = longer.length;
  if (longerLength === 0) {
    return 1.0;
  }
  return (longerLength - levenshtein(longer, shorter)) / longerLength;
}

// AI Mapping engine with overrides
function mapColumns(headers: string[], customMappings: Record<string, string> = {}): {
  mappings: Record<string, string>;
  confidenceScore: number;
  diagnostics: string[];
} {
  const mappings: Record<string, string> = {};
  const diagnostics: string[] = [];
  
  // Weights representing core fields for confidence score
  const weights: Record<string, number> = {
    symbol: 0.3,
    side: 0.2,
    quantity: 0.2,
    trade_date: 0.1,
    price: 0.1,
    pnl: 0.1
  };
  
  let totalRequiredWeight = 0.0;
  let earnedRequiredWeight = 0.0;

  Object.keys(SCHEMA_FIELDS).forEach(field => {
    const isRequired = weights[field] !== undefined;
    if (isRequired) {
      totalRequiredWeight += weights[field];
    }

    // Manual override check
    if (customMappings[field]) {
      const overrideVal = customMappings[field];
      const matchIdx = headers.findIndex(h => h.toLowerCase().trim() === overrideVal.toLowerCase().trim());
      if (matchIdx !== -1) {
        mappings[field] = headers[matchIdx];
        if (isRequired) earnedRequiredWeight += weights[field];
        diagnostics.push(`Mapped ${SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS].label} to user override "${headers[matchIdx]}".`);
        return;
      }
    }

    const info = SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS];
    let bestMatch = '';
    let bestScore = 0.0;

    headers.forEach(header => {
      const headerNorm = header.toLowerCase().trim();
      
      // 1. Exact match check
      if (info.aliases.includes(headerNorm)) {
        bestMatch = header;
        bestScore = 1.0;
        return;
      }

      // 2. Fuzzy mapping checks
      info.aliases.forEach(alias => {
        const score = stringSimilarity(headerNorm, alias);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = header;
        }
      });
    });

    if (bestScore >= 0.75) {
      mappings[field] = bestMatch;
      if (isRequired) {
        earnedRequiredWeight += weights[field];
      }
      diagnostics.push(`Auto-mapped ${info.label} to "${bestMatch}" (${Math.round(bestScore * 100)}% match).`);
    } else if (isRequired) {
      diagnostics.push(`Required field ${info.label} is unmapped.`);
    }
  });

  const confidenceScore = earnedRequiredWeight / totalRequiredWeight;

  return {
    mappings,
    confidenceScore: Math.round(confidenceScore * 100),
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
  const diagnostics: string[] = [];

  const rowsToScan = Math.min(grid.length, 100);
  for (let r = 0; r < rowsToScan; r++) {
    const row = grid[r];
    if (!row || !Array.isArray(row)) continue;

    const cells = row.map(cell => String(cell || '').toLowerCase().trim()).filter(Boolean);
    if (cells.length < 3) continue;

    let matchCount = 0;
    cells.forEach(cell => {
      let isMatch = false;
      for (const field of Object.keys(SCHEMA_FIELDS)) {
        const info = SCHEMA_FIELDS[field as keyof typeof SCHEMA_FIELDS];
        if (info.aliases.includes(cell)) {
          isMatch = true;
          break;
        }
        for (const alias of info.aliases) {
          if (stringSimilarity(cell, alias) >= 0.8) {
            isMatch = true;
            break;
          }
        }
        if (isMatch) break;
      }
      if (isMatch) matchCount++;
    });

    if (matchCount >= 3 && matchCount > maxMatchedCount) {
      maxMatchedCount = matchCount;
      bestRowIndex = r;
      bestRowHeaders = row.map(cell => String(cell || '').trim());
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
      
      const quantity = Math.abs(parseInt(String(getVal('quantity') || '0'))) || 0;
      const price = getVal('price') !== null && String(getVal('price')).trim() !== '' ? parseFloat(String(getVal('price'))) : null;
      const exit_price = getVal('exit_price') !== null && String(getVal('exit_price')).trim() !== '' ? parseFloat(String(getVal('exit_price'))) : null;
      
      const rawDate = getVal('trade_date');
      const date = rawDate ? parseFlexibleDate(String(rawDate)) : new Date().toISOString();

      const rawExitDate = getVal('exit_date');
      const exit_date = rawExitDate ? parseFlexibleDate(String(rawExitDate)) : null;

      const rawPnL = getVal('pnl');
      const pnl = rawPnL !== null && String(rawPnL).trim() !== '' ? parseFloat(String(rawPnL)) : null;

      const brokerage = parseFloat(String(getVal('brokerage') || '0')) || 0;
      const setup = String(getVal('setup') || 'Statement Import').trim();

      const sl = getVal('stop_loss') !== null && String(getVal('stop_loss')).trim() !== '' ? parseFloat(String(getVal('stop_loss'))) : null;
      const tp = getVal('take_profit') !== null && String(getVal('take_profit')).trim() !== '' ? parseFloat(String(getVal('take_profit'))) : null;
      const rr = getVal('rr') !== null && String(getVal('rr')).trim() !== '' ? parseFloat(String(getVal('rr'))) : 2.0;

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
        rr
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
          notes: `Imported pre-paired trade. Exit Date: ${record.exit_date ? new Date(record.exit_date).toLocaleDateString() : '-'}`,
          emotion: 'Disciplined',
          mistakes: [],
          lessonsLearned: 'Universal statement import.'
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
        const buyQueue: { date: string; qty: number; price: number; fees: number; setup: string }[] = [];
        const sellQueue: { date: string; qty: number; price: number; fees: number; setup: string }[] = [];

        symbolExecs.forEach(exec => {
          let remainingQty = exec.quantity;
          const unitFees = exec.brokerage / exec.quantity;
          const execPrice = exec.price !== null ? exec.price : 0;

          if (exec.side === 'BUY') {
            while (sellQueue.length > 0 && remainingQty > 0) {
              const firstSell = sellQueue[0];
              const matchedQty = Math.min(firstSell.qty, remainingQty);
              const tradePnL = (firstSell.price - execPrice) * matchedQty - (unitFees * matchedQty) - (firstSell.fees * matchedQty);
              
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
                notes: `FIFO Paired Executions. BUY: ${new Date(exec.date).toLocaleString()}, SELL: ${new Date(firstSell.date).toLocaleString()}`,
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
                setup: exec.setup
              });
            }
          } else {
            // SELL
            while (buyQueue.length > 0 && remainingQty > 0) {
              const firstBuy = buyQueue[0];
              const matchedQty = Math.min(firstBuy.qty, remainingQty);
              const tradePnL = (execPrice - firstBuy.price) * matchedQty - (unitFees * matchedQty) - (firstBuy.fees * matchedQty);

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
                notes: `FIFO Paired Executions. BUY: ${new Date(firstBuy.date).toLocaleString()}, SELL: ${new Date(exec.date).toLocaleString()}`,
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
                setup: exec.setup
              });
            }
          }
        });

        // Leftover buys as OPEN trades
        buyQueue.forEach(buy => {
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
            notes: `Open buy execution.`,
            emotion: 'Disciplined',
            mistakes: [],
            lessonsLearned: ''
          });
        });

        // Leftover sells as OPEN trades
        sellQueue.forEach(sell => {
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
            notes: `Open short execution.`,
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
      `Successfully matched and created ${finalTrades.length} trades.`
    ];

    return NextResponse.json({
      success: true,
      detectedRow: headerResult.headerRowIndex + 1,
      confidenceScore: mappingResult.confidenceScore,
      diagnostics: allDiagnose.join(' \n'),
      columnMappings: mappings,
      detectedColumns: headerResult.headers,
      mappedColumns: Object.keys(mappings).map(k => mappings[k]),
      trades: finalTrades,
      rawExecutionsCount: dataRecords.length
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
