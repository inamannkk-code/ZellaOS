import { 
  PortfolioTrade, 
  FIFOLot, 
  PortfolioHolding, 
  RealizedTrade, 
  DailyPortfolioSnapshot, 
  CorporateAction, 
  ValidationWarning 
} from './types';

// O(n) FIFO Matching Engine with chronological corporate action adjustments
export function runPortfolioAccounting(
  rawTrades: PortfolioTrade[],
  corpActions: CorporateAction[] = [],
  marketPrices: Record<string, number> = {},
  initialCash: number = 500000 // default cash e.g. Kotak 3L + SBI 2L = 5L
): {
  holdings: PortfolioHolding[];
  realizedTrades: RealizedTrade[];
  dailySnapshots: DailyPortfolioSnapshot[];
  warnings: ValidationWarning[];
  openLots: FIFOLot[];
} {
  const warnings: ValidationWarning[] = [];
  
  // Sort trades by date and time
  const sortedTrades = [...rawTrades].sort((a, b) => {
    const timeA = a.tradeTime || '00:00:00';
    const timeB = b.tradeTime || '00:00:00';
    return `${a.tradeDate}T${timeA}`.localeCompare(`${b.tradeDate}T${timeB}`);
  });

  // Group corporate actions by symbol and date
  const sortedActions = [...corpActions].sort((a, b) => a.date.localeCompare(b.date));

  // State tracks active open lots per (symbol + segment)
  const lotQueues: Record<string, FIFOLot[]> = {}; // key: "SYMBOL_SEGMENT"
  const realizedTrades: RealizedTrade[] = [];
  
  // Track cash balances (adjusted by transfers, charges, and realized trades)
  let cashBalance = initialCash;
  
  // Track historical cash and portfolio values day-by-day
  const dailySnapshots: DailyPortfolioSnapshot[] = [];
  const uniqueDates = Array.from(new Set(sortedTrades.map(t => t.tradeDate))).sort();

  // Helper to get key
  const getQueueKey = (symbol: string, segment: string) => `${symbol}_${segment}`;

  // Helper to calculate trade-specific charges
  const getCharges = (t: PortfolioTrade): number => {
    return t.brokerage + t.stt + t.gst + t.exchangeCharges + t.sebiCharges + t.stampDuty;
  };

  // Helper to run FIFO for a single trade
  const processTrade = (trade: PortfolioTrade) => {
    const key = getQueueKey(trade.symbol, trade.segment);
    const queue = lotQueues[key] || [];
    
    // Total charges for this trade
    const charges = getCharges(trade);

    if (trade.buySell === 'BUY') {
      // Append a new lot
      const lot: FIFOLot = {
        id: `lot_${trade.tradeId}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        symbol: trade.symbol,
        quantity: trade.quantity,
        price: trade.price,
        date: trade.tradeDate,
        time: trade.tradeTime,
        segment: trade.segment,
        sourceTradeId: trade.tradeId
      };
      queue.push(lot);
      lotQueues[key] = queue;
      
      // Reduce cash by buy value + charges
      cashBalance -= (trade.quantity * trade.price + charges);
    } else {
      // SELL: Consume FIFO lots
      let remainingQty = trade.quantity;
      let matchedBuyTradeIds: string[] = [];
      let totalFifoCost = 0;
      let buyChargesAllocated = 0;

      while (remainingQty > 0 && queue.length > 0) {
        const firstLot = queue[0];
        const matchedQty = Math.min(remainingQty, firstLot.quantity);
        
        totalFifoCost += (firstLot.price * matchedQty);
        matchedBuyTradeIds.push(firstLot.sourceTradeId);

        // Deduce allocated charges from buy trade if possible
        const originalBuy = sortedTrades.find(t => t.tradeId === firstLot.sourceTradeId);
        if (originalBuy) {
          const buyChargesUnit = getCharges(originalBuy) / originalBuy.quantity;
          buyChargesAllocated += (buyChargesUnit * matchedQty);
        }

        firstLot.quantity -= matchedQty;
        remainingQty -= matchedQty;

        if (firstLot.quantity === 0) {
          queue.shift();
        }
      }

      if (remainingQty > 0) {
        // Validation Warning: sold without matching buy lots (short position or missing trade log)
        warnings.push({
          type: 'QTY_MISMATCH',
          symbol: trade.symbol,
          description: `Sold ${trade.quantity} shares of ${trade.symbol} but only found ${trade.quantity - remainingQty} in purchase lots. Missing trade records or short execution.`,
          date: trade.tradeDate,
          severity: 'WARNING'
        });

        // Treat residual sell as an immediate cash credit (short sold value)
        cashBalance += (remainingQty * trade.price);
      }

      lotQueues[key] = queue;

      const sellValue = (trade.quantity - remainingQty) * trade.price;
      const grossProfit = sellValue - totalFifoCost;
      const totalCharges = charges + buyChargesAllocated;
      const netProfit = grossProfit - totalCharges;

      // Increase cash by sell value - charges
      cashBalance += (sellValue - charges);

      // Determine tax category
      let taxCategory: 'STCG' | 'LTCG' | 'INTRADAY' | 'BUSINESS_FO' | 'OTHER' = 'STCG';
      if (trade.segment === 'EQUITY_INTRADAY') {
        taxCategory = 'INTRADAY';
      } else if (trade.segment === 'FUTURES' || trade.segment === 'OPTIONS') {
        taxCategory = 'BUSINESS_FO';
      } else if (trade.segment === 'EQUITY_DELIVERY' && matchedBuyTradeIds.length > 0) {
        // Check holding period of first matched buy trade for STCG vs LTCG
        const buyTrade = sortedTrades.find(t => t.tradeId === matchedBuyTradeIds[0]);
        if (buyTrade) {
          const buyDate = new Date(buyTrade.tradeDate);
          const sellDate = new Date(trade.tradeDate);
          const diffDays = Math.ceil((sellDate.getTime() - buyDate.getTime()) / (1000 * 60 * 60 * 24));
          taxCategory = diffDays >= 365 ? 'LTCG' : 'STCG';
        }
      }

      // Calculate holding period (days between first buy and this sell)
      let holdingPeriod = 0;
      if (matchedBuyTradeIds.length > 0) {
        const buyTrade = sortedTrades.find(t => t.tradeId === matchedBuyTradeIds[0]);
        if (buyTrade) {
          holdingPeriod = Math.max(0, Math.ceil((new Date(trade.tradeDate).getTime() - new Date(buyTrade.tradeDate).getTime()) / (86400000)));
        }
      }

      realizedTrades.push({
        tradeId: trade.tradeId,
        matchedBuyTradeIds,
        fifoCost: totalFifoCost,
        sellValue,
        grossProfit,
        charges: totalCharges,
        netProfit,
        holdingPeriod,
        taxCategory
      });
    }
  };

  // Helper to run Corporate Actions
  const applyAction = (action: CorporateAction) => {
    // Process corporate action on all segments for the target symbol
    const segments = ['EQUITY_DELIVERY', 'EQUITY_INTRADAY'];
    segments.forEach(seg => {
      const key = getQueueKey(action.symbol, seg);
      const queue = lotQueues[key];
      if (!queue || queue.length === 0) return;

      if (action.type === 'SPLIT' && action.ratio && action.ratio > 0) {
        queue.forEach(lot => {
          lot.quantity = lot.quantity * action.ratio!;
          lot.price = lot.price / action.ratio!;
        });
        warnings.push({
          type: 'ACTION_MISMATCH',
          symbol: action.symbol,
          description: `Applied Stock Split 1:${action.ratio} on date ${action.date}. Open lots adjusted.`,
          date: action.date,
          severity: 'WARNING'
        });
      } else if (action.type === 'BONUS' && action.ratio && action.ratio > 0) {
        const totalOpenQty = queue.reduce((sum, l) => sum + l.quantity, 0);
        const bonusQty = totalOpenQty * action.ratio;
        // Append bonus lot with price 0
        queue.push({
          id: `bonus_${action.id}_${Date.now()}`,
          symbol: action.symbol,
          quantity: bonusQty,
          price: 0,
          date: action.date,
          segment: seg,
          sourceTradeId: `corp_${action.id}`
        });
        warnings.push({
          type: 'ACTION_MISMATCH',
          symbol: action.symbol,
          description: `Applied Bonus shares at ratio ${action.ratio}:1 on date ${action.date}. ${bonusQty} shares added at cost ₹0.`,
          date: action.date,
          severity: 'WARNING'
        });
      } else if (action.type === 'DIVIDEND' && action.cashAmount) {
        // Dividends credit cash balance directly
        const totalOpenQty = queue.reduce((sum, l) => sum + l.quantity, 0);
        const dividendPayout = totalOpenQty * action.cashAmount;
        cashBalance += dividendPayout;
        warnings.push({
          type: 'ACTION_MISMATCH',
          symbol: action.symbol,
          description: `Credited Dividend payout of ₹${dividendPayout.toLocaleString('en-IN')} (₹${action.cashAmount} per share for ${totalOpenQty} shares).`,
          date: action.date,
          severity: 'WARNING'
        });
      }
    });
  };

  // Interleave trades and corporate actions chronologically
  let tradeIndex = 0;
  let actionIndex = 0;

  while (tradeIndex < sortedTrades.length || actionIndex < sortedActions.length) {
    const nextTrade = sortedTrades[tradeIndex];
    const nextAction = sortedActions[actionIndex];

    if (nextTrade && nextAction) {
      if (nextTrade.tradeDate.localeCompare(nextAction.date) <= 0) {
        processTrade(nextTrade);
        tradeIndex++;
      } else {
        applyAction(nextAction);
        actionIndex++;
      }
    } else if (nextTrade) {
      processTrade(nextTrade);
      tradeIndex++;
    } else if (nextAction) {
      applyAction(nextAction);
      actionIndex++;
    }
  }

  // Calculate current holdings from open queues
  const holdings: PortfolioHolding[] = [];
  Object.keys(lotQueues).forEach(key => {
    const queue = lotQueues[key];
    if (!queue || queue.length === 0) return;

    const symbol = queue[0].symbol;
    const remainingQuantity = queue.reduce((sum, l) => sum + l.quantity, 0);
    const fifoCost = queue.reduce((sum, l) => sum + (l.price * l.quantity), 0);
    const averageCost = remainingQuantity > 0 ? fifoCost / remainingQuantity : 0;
    
    // Invested Amount is the FIFO Purchase Cost
    const investedAmount = fifoCost;

    // Current Market Price fallback (default to average cost if not provided)
    const currentPrice = marketPrices[symbol] || averageCost;
    const currentValue = currentPrice * remainingQuantity;
    const unrealizedProfit = currentValue - fifoCost;
    const unrealizedPct = fifoCost > 0 ? (unrealizedProfit / fifoCost) * 100 : 0;

    const existingHoldingIndex = holdings.findIndex(h => h.symbol === symbol);
    if (existingHoldingIndex !== -1) {
      // Merge holdings if symbol has multiple segments (though segment isolation should typically display them or group them)
      const eh = holdings[existingHoldingIndex];
      const mergedQty = eh.remainingQuantity + remainingQuantity;
      const mergedCost = eh.fifoCost + fifoCost;
      
      holdings[existingHoldingIndex] = {
        symbol,
        remainingQuantity: mergedQty,
        fifoCost: mergedCost,
        averageCost: mergedCost / mergedQty,
        investedAmount: mergedCost,
        currentPrice: currentPrice,
        currentValue: currentPrice * mergedQty,
        unrealizedProfit: (currentPrice * mergedQty) - mergedCost,
        unrealizedPct: mergedCost > 0 ? (((currentPrice * mergedQty) - mergedCost) / mergedCost) * 100 : 0,
        lastUpdated: new Date().toISOString().split('T')[0]
      };
    } else {
      holdings.push({
        symbol,
        remainingQuantity,
        fifoCost,
        averageCost,
        investedAmount,
        currentPrice,
        currentValue,
        unrealizedProfit,
        unrealizedPct,
        lastUpdated: new Date().toISOString().split('T')[0]
      });
    }
  });

  // Calculate Daily snapshots
  let runningRealizedPnL = 0;
  let prevTotalPortfolioValue = initialCash;
  let cumulativePnL = 0;

  // Track daily portfolio value timeline
  uniqueDates.forEach((date, dateIdx) => {
    // 1. Get trades on or before this date
    const tradesOnDate = sortedTrades.filter(t => t.tradeDate <= date);
    const actionsOnDate = sortedActions.filter(a => a.date <= date);

    // Run clean sub-FIFO processor to get exact valuation as of the close of this day
    const subQueues: Record<string, FIFOLot[]> = {};
    let subCash = initialCash;
    let subRealized = 0;

    const runSubProcessTrade = (t: PortfolioTrade) => {
      const k = getQueueKey(t.symbol, t.segment);
      const q = subQueues[k] || [];
      const chg = getCharges(t);

      if (t.buySell === 'BUY') {
        q.push({
          id: t.tradeId,
          symbol: t.symbol,
          quantity: t.quantity,
          price: t.price,
          date: t.tradeDate,
          segment: t.segment,
          sourceTradeId: t.tradeId
        });
        subQueues[k] = q;
        subCash -= (t.quantity * t.price + chg);
      } else {
        let rem = t.quantity;
        let matchedCost = 0;
        let buyAllocatedCharges = 0;

        while (rem > 0 && q.length > 0) {
          const first = q[0];
          const match = Math.min(rem, first.quantity);
          matchedCost += (first.price * match);
          
          const origBuy = sortedTrades.find(b => b.tradeId === first.sourceTradeId);
          if (origBuy) {
            buyAllocatedCharges += ((getCharges(origBuy) / origBuy.quantity) * match);
          }

          first.quantity -= match;
          rem -= match;
          if (first.quantity === 0) q.shift();
        }

        const sellVal = (t.quantity - rem) * t.price;
        subCash += (sellVal - chg);
        subRealized += (sellVal - matchedCost - (chg + buyAllocatedCharges));
      }
    };

    const runSubApplyAction = (act: CorporateAction) => {
      const segs = ['EQUITY_DELIVERY', 'EQUITY_INTRADAY'];
      segs.forEach(seg => {
        const k = getQueueKey(act.symbol, seg);
        const q = subQueues[k];
        if (!q || q.length === 0) return;

        if (act.type === 'SPLIT' && act.ratio) {
          q.forEach(l => {
            l.quantity = l.quantity * act.ratio!;
            l.price = l.price / act.ratio!;
          });
        } else if (act.type === 'BONUS' && act.ratio) {
          const tot = q.reduce((s, l) => s + l.quantity, 0);
          q.push({
            id: `bonus_${act.id}`,
            symbol: act.symbol,
            quantity: tot * act.ratio,
            price: 0,
            date: act.date,
            segment: seg,
            sourceTradeId: `corp_${act.id}`
          });
        } else if (act.type === 'DIVIDEND' && act.cashAmount) {
          const tot = q.reduce((s, l) => s + l.quantity, 0);
          subCash += (tot * act.cashAmount);
        }
      });
    };

    let subTIdx = 0;
    let subAIdx = 0;
    while (subTIdx < tradesOnDate.length || subAIdx < actionsOnDate.length) {
      const t = tradesOnDate[subTIdx];
      const a = actionsOnDate[subAIdx];
      if (t && a) {
        if (t.tradeDate.localeCompare(a.date) <= 0) {
          runSubProcessTrade(t);
          subTIdx++;
        } else {
          runSubApplyAction(a);
          subAIdx++;
        }
      } else if (t) {
        runSubProcessTrade(t);
        subTIdx++;
      } else if (a) {
        runSubApplyAction(a);
        subAIdx++;
      }
    }

    // Valuation as of this close
    let dailyInvestedValue = 0;
    let dailyCurrentValue = 0;

    Object.keys(subQueues).forEach(k => {
      const q = subQueues[k];
      if (!q || q.length === 0) return;
      const symbol = q[0].symbol;
      const qty = q.reduce((s, l) => s + l.quantity, 0);
      const cost = q.reduce((s, l) => s + (l.price * l.quantity), 0);
      const prc = marketPrices[symbol] || (qty > 0 ? cost / qty : 0);

      dailyInvestedValue += cost;
      dailyCurrentValue += (prc * qty);
    });

    const dailyUnrealizedPnL = dailyCurrentValue - dailyInvestedValue;
    const dailyPortfolioValue = subCash + dailyCurrentValue;

    const dailyReturn = dailyPortfolioValue - prevTotalPortfolioValue;
    prevTotalPortfolioValue = dailyPortfolioValue;

    dailySnapshots.push({
      date,
      portfolioValue: Math.round(dailyPortfolioValue * 100) / 100,
      investedValue: Math.round(dailyInvestedValue * 100) / 100,
      cash: Math.round(subCash * 100) / 100,
      realizedPnL: Math.round(subRealized * 100) / 100,
      unrealizedPnL: Math.round(dailyUnrealizedPnL * 100) / 100,
      totalPnL: Math.round((subRealized + dailyUnrealizedPnL) * 100) / 100,
      dailyReturn: Math.round(dailyReturn * 100) / 100,
      cumulativeReturn: Math.round((dailyPortfolioValue - initialCash) * 100) / 100
    });
  });

  // Re-flatten lotQueues into flat array of remaining open lots
  const openLots: FIFOLot[] = [];
  Object.keys(lotQueues).forEach(key => {
    openLots.push(...lotQueues[key]);
  });

  return {
    holdings,
    realizedTrades,
    dailySnapshots,
    warnings,
    openLots
  };
}
