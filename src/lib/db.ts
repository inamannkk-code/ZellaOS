import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

const isProd = process.env.NODE_ENV === 'production';
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

// Path to local file fallback
const localDbPath = path.join(process.cwd(), 'scratch', 'db_store.json');

let pool: Pool | null = null;

if (connectionString) {
  try {
    pool = new Pool({
      connectionString,
      ssl: isProd ? { rejectUnauthorized: false } : undefined,
      connectionTimeoutMillis: 5000
    });
  } catch (err) {
    console.error('Failed to initialize PostgreSQL pool:', err);
  }
}

// Ensures all 12 relational database tables exist in PostgreSQL
async function ensurePostgresSchema(client: any): Promise<void> {
  const queries = [
    // 1. users
    `CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(50) PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    // 2. broker_profiles
    `CREATE TABLE IF NOT EXISTS broker_profiles (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(50) NOT NULL,
      initial_capital NUMERIC DEFAULT 0,
      current_capital NUMERIC DEFAULT 0,
      total_pnl NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      trades_count INT DEFAULT 0,
      drawdown NUMERIC DEFAULT 0
    );`,
    // 3. bank_accounts
    `CREATE TABLE IF NOT EXISTS bank_accounts (
      id VARCHAR(50) PRIMARY KEY,
      bank_name VARCHAR(50) NOT NULL,
      account_nickname VARCHAR(100) NOT NULL,
      purpose TEXT,
      current_balance NUMERIC DEFAULT 0
    );`,
    // 4. capital_transfers
    `CREATE TABLE IF NOT EXISTS capital_transfers (
      id VARCHAR(50) PRIMARY KEY,
      from_account_name VARCHAR(100) NOT NULL,
      to_account_name VARCHAR(100) NOT NULL,
      amount NUMERIC NOT NULL,
      date VARCHAR(50) NOT NULL,
      notes TEXT
    );`,
    // 5. trades
    `CREATE TABLE IF NOT EXISTS trades (
      id VARCHAR(50) PRIMARY KEY,
      date VARCHAR(50) NOT NULL,
      symbol VARCHAR(50) NOT NULL,
      setup VARCHAR(100) NOT NULL,
      side VARCHAR(10) NOT NULL,
      quantity INT NOT NULL,
      entry_price NUMERIC NOT NULL,
      exit_price NUMERIC,
      pnl NUMERIC,
      rr NUMERIC,
      broker_id VARCHAR(50) NOT NULL,
      status VARCHAR(20) NOT NULL,
      tags TEXT[],
      return_percentage NUMERIC,
      holding_period VARCHAR(50),
      analysis TEXT,
      chart_link TEXT,
      stoploss_value NUMERIC,
      import_batch_id VARCHAR(50)
    );`,
    // 6. trade_notes
    `CREATE TABLE IF NOT EXISTS trade_notes (
      trade_id VARCHAR(50) PRIMARY KEY REFERENCES trades(id) ON DELETE CASCADE,
      notes TEXT
    );`,
    // 7. trade_reflections
    `CREATE TABLE IF NOT EXISTS trade_reflections (
      trade_id VARCHAR(50) PRIMARY KEY REFERENCES trades(id) ON DELETE CASCADE,
      emotion VARCHAR(50),
      mistakes TEXT[],
      lessons_learned TEXT,
      analysis TEXT
    );`,
    // 8. trade_screenshots
    `CREATE TABLE IF NOT EXISTS trade_screenshots (
      id SERIAL PRIMARY KEY,
      trade_id VARCHAR(50) REFERENCES trades(id) ON DELETE CASCADE,
      screenshot_url TEXT
    );`,
    // 9. uploaded_files (representing Vault files)
    `CREATE TABLE IF NOT EXISTS uploaded_files (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      size VARCHAR(20) NOT NULL,
      type VARCHAR(20) NOT NULL,
      uploaded_at VARCHAR(50) NOT NULL,
      url TEXT NOT NULL
    );`,
    // 10. analytics_snapshots
    `CREATE TABLE IF NOT EXISTS analytics_snapshots (
      id VARCHAR(50) PRIMARY KEY,
      date VARCHAR(50) NOT NULL,
      total_pnl NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      total_trades INT DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0
    );`,
    // 10.1 daily_analytics
    `CREATE TABLE IF NOT EXISTS daily_analytics (
      id VARCHAR(50) PRIMARY KEY,
      period_type VARCHAR(20) NOT NULL,
      date VARCHAR(50) NOT NULL,
      trade_count INT DEFAULT 0,
      winning_trades INT DEFAULT 0,
      losing_trades INT DEFAULT 0,
      net_pnl NUMERIC DEFAULT 0,
      gross_profit NUMERIC DEFAULT 0,
      gross_loss NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0,
      average_rr NUMERIC DEFAULT 0,
      largest_winner NUMERIC DEFAULT 0,
      largest_loser NUMERIC DEFAULT 0,
      capital_used NUMERIC DEFAULT 0,
      return_percentage NUMERIC DEFAULT 0,
      best_strategy VARCHAR(100),
      worst_strategy VARCHAR(100),
      best_symbol VARCHAR(50),
      worst_symbol VARCHAR(50),
      day_review_score INT DEFAULT 0,
      score_breakdown JSONB,
      ai_review JSONB,
      treasury JSONB
    );`,
    // 10.2 weekly_analytics
    `CREATE TABLE IF NOT EXISTS weekly_analytics (
      id VARCHAR(50) PRIMARY KEY,
      period_type VARCHAR(20) NOT NULL,
      date VARCHAR(50) NOT NULL,
      trade_count INT DEFAULT 0,
      winning_trades INT DEFAULT 0,
      losing_trades INT DEFAULT 0,
      net_pnl NUMERIC DEFAULT 0,
      gross_profit NUMERIC DEFAULT 0,
      gross_loss NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0,
      average_rr NUMERIC DEFAULT 0,
      largest_winner NUMERIC DEFAULT 0,
      largest_loser NUMERIC DEFAULT 0,
      capital_used NUMERIC DEFAULT 0,
      return_percentage NUMERIC DEFAULT 0,
      best_strategy VARCHAR(100),
      worst_strategy VARCHAR(100),
      best_symbol VARCHAR(50),
      worst_symbol VARCHAR(50),
      day_review_score INT DEFAULT 0,
      score_breakdown JSONB,
      ai_review JSONB,
      treasury JSONB
    );`,
    // 10.3 monthly_analytics
    `CREATE TABLE IF NOT EXISTS monthly_analytics (
      id VARCHAR(50) PRIMARY KEY,
      period_type VARCHAR(20) NOT NULL,
      date VARCHAR(50) NOT NULL,
      trade_count INT DEFAULT 0,
      winning_trades INT DEFAULT 0,
      losing_trades INT DEFAULT 0,
      net_pnl NUMERIC DEFAULT 0,
      gross_profit NUMERIC DEFAULT 0,
      gross_loss NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0,
      average_rr NUMERIC DEFAULT 0,
      largest_winner NUMERIC DEFAULT 0,
      largest_loser NUMERIC DEFAULT 0,
      capital_used NUMERIC DEFAULT 0,
      return_percentage NUMERIC DEFAULT 0,
      best_strategy VARCHAR(100),
      worst_strategy VARCHAR(100),
      best_symbol VARCHAR(50),
      worst_symbol VARCHAR(50),
      day_review_score INT DEFAULT 0,
      score_breakdown JSONB,
      ai_review JSONB,
      treasury JSONB
    );`,
    // 10.4 quarterly_analytics
    `CREATE TABLE IF NOT EXISTS quarterly_analytics (
      id VARCHAR(50) PRIMARY KEY,
      period_type VARCHAR(20) NOT NULL,
      date VARCHAR(50) NOT NULL,
      trade_count INT DEFAULT 0,
      winning_trades INT DEFAULT 0,
      losing_trades INT DEFAULT 0,
      net_pnl NUMERIC DEFAULT 0,
      gross_profit NUMERIC DEFAULT 0,
      gross_loss NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0,
      average_rr NUMERIC DEFAULT 0,
      largest_winner NUMERIC DEFAULT 0,
      largest_loser NUMERIC DEFAULT 0,
      capital_used NUMERIC DEFAULT 0,
      return_percentage NUMERIC DEFAULT 0,
      best_strategy VARCHAR(100),
      worst_strategy VARCHAR(100),
      best_symbol VARCHAR(50),
      worst_symbol VARCHAR(50),
      day_review_score INT DEFAULT 0,
      score_breakdown JSONB,
      ai_review JSONB,
      treasury JSONB
    );`,
    // 10.5 yearly_analytics
    `CREATE TABLE IF NOT EXISTS yearly_analytics (
      id VARCHAR(50) PRIMARY KEY,
      period_type VARCHAR(20) NOT NULL,
      date VARCHAR(50) NOT NULL,
      trade_count INT DEFAULT 0,
      winning_trades INT DEFAULT 0,
      losing_trades INT DEFAULT 0,
      net_pnl NUMERIC DEFAULT 0,
      gross_profit NUMERIC DEFAULT 0,
      gross_loss NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0,
      average_rr NUMERIC DEFAULT 0,
      largest_winner NUMERIC DEFAULT 0,
      largest_loser NUMERIC DEFAULT 0,
      capital_used NUMERIC DEFAULT 0,
      return_percentage NUMERIC DEFAULT 0,
      best_strategy VARCHAR(100),
      worst_strategy VARCHAR(100),
      best_symbol VARCHAR(50),
      worst_symbol VARCHAR(50),
      day_review_score INT DEFAULT 0,
      score_breakdown JSONB,
      ai_review JSONB,
      treasury JSONB
    );`,
    // 11. goals
    `CREATE TABLE IF NOT EXISTS goals (
      id VARCHAR(50) PRIMARY KEY,
      title VARCHAR(100) NOT NULL,
      target_value NUMERIC NOT NULL,
      current_value NUMERIC DEFAULT 0,
      start_date VARCHAR(50) NOT NULL,
      end_date VARCHAR(50) NOT NULL,
      type VARCHAR(50) NOT NULL,
      is_achieved BOOLEAN DEFAULT FALSE
    );`,
    // 12. trade_import_batches
    `CREATE TABLE IF NOT EXISTS trade_import_batches (
      id VARCHAR(50) PRIMARY KEY,
      file_name VARCHAR(100) NOT NULL,
      upload_date VARCHAR(50) NOT NULL,
      broker_name VARCHAR(50) NOT NULL,
      trades_count INT DEFAULT 0,
      failed_rows INT DEFAULT 0,
      status VARCHAR(20) NOT NULL
    );`
  ];

  for (const q of queries) {
    await client.query(q);
  }
}

export async function getStoreData(): Promise<any | null> {
  if (pool) {
    let client: any;
    try {
      client = await pool.connect();
      await ensurePostgresSchema(client);

      // Fetch brokers
      const brokersRes = await client.query('SELECT * FROM broker_profiles');
      
      // Fetch bank accounts
      const banksRes = await client.query('SELECT * FROM bank_accounts');
      
      // Fetch ledger (transfers)
      const ledgerRes = await client.query('SELECT * FROM capital_transfers');
      
      // Fetch trades combined with notes and reflections
      const tradesQuery = `
        SELECT t.*, n.notes as trade_notes, r.emotion, r.mistakes, r.lessons_learned, r.analysis as trade_analysis
        FROM trades t
        LEFT JOIN trade_notes n ON t.id = n.trade_id
        LEFT JOIN trade_reflections r ON t.id = r.trade_id
      `;
      const tradesRes = await client.query(tradesQuery);
      
      // Fetch screenshots
      const screenshotsRes = await client.query('SELECT * FROM trade_screenshots');
      const screenshotMap: Record<string, string[]> = {};
      screenshotsRes.rows.forEach((s: any) => {
        if (!screenshotMap[s.trade_id]) screenshotMap[s.trade_id] = [];
        screenshotMap[s.trade_id].push(s.screenshot_url);
      });

      // Fetch goals
      const goalsRes = await client.query('SELECT * FROM goals');

      // Fetch import batches
      const batchesRes = await client.query('SELECT * FROM trade_import_batches');

      // Fetch uploaded files (vault)
      const vaultRes = await client.query('SELECT * FROM uploaded_files');

      // Fetch analytics snapshots
      const dailyRes = await client.query('SELECT * FROM daily_analytics');
      const weeklyRes = await client.query('SELECT * FROM weekly_analytics');
      const monthlyRes = await client.query('SELECT * FROM monthly_analytics');
      const quarterlyRes = await client.query('SELECT * FROM quarterly_analytics');
      const yearlyRes = await client.query('SELECT * FROM yearly_analytics');

      // If database has records, reconstruct the Zustand state structure
      if (brokersRes.rows.length > 0 || banksRes.rows.length > 0 || tradesRes.rows.length > 0) {
        const brokers = brokersRes.rows.map((b: any) => ({
          id: b.id,
          name: b.name,
          initialCapital: parseFloat(b.initial_capital || 0),
          currentCapital: parseFloat(b.current_capital || 0),
          totalPnL: parseFloat(b.total_pnl || 0),
          winRate: parseFloat(b.win_rate || 0),
          tradesCount: parseInt(b.trades_count || 0),
          drawdown: parseFloat(b.drawdown || 0)
        }));

        const bankAccounts = banksRes.rows.map((b: any) => ({
          id: b.id,
          bankName: b.bank_name,
          accountNickname: b.account_nickname,
          purpose: b.purpose || '',
          currentBalance: parseFloat(b.current_balance || 0)
        }));

        const ledger = ledgerRes.rows.map((l: any) => ({
          id: l.id,
          fromAccountName: l.from_account_name,
          toAccountName: l.to_account_name,
          amount: parseFloat(l.amount || 0),
          date: l.date,
          notes: l.notes || ''
        }));

        const trades = tradesRes.rows.map((t: any) => ({
          id: t.id,
          date: t.date,
          symbol: t.symbol,
          setup: t.setup,
          side: t.side,
          quantity: parseInt(t.quantity || 0),
          entryPrice: parseFloat(t.entry_price || 0),
          exitPrice: t.exit_price ? parseFloat(t.exit_price) : null,
          pnl: t.pnl ? parseFloat(t.pnl) : null,
          rr: t.rr ? parseFloat(t.rr) : 2.0,
          brokerId: t.broker_id,
          status: t.status,
          tags: t.tags || [],
          notes: t.trade_notes || t.notes || '',
          emotion: t.emotion || 'Disciplined',
          mistakes: t.mistakes || [],
          lessonsLearned: t.lessons_learned || '',
          screenshots: screenshotMap[t.id] || t.screenshots || [],
          returnPercentage: t.return_percentage ? parseFloat(t.return_percentage) : undefined,
          holdingPeriod: t.holding_period || undefined,
          analysis: t.trade_analysis || t.analysis || undefined,
          chartLink: t.chart_link || undefined,
          stoplossValue: t.stoploss_value ? parseFloat(t.stoploss_value) : undefined,
          importBatchId: t.import_batch_id || undefined
        }));

        const goals = goalsRes.rows.map((g: any) => ({
          id: g.id,
          title: g.title,
          targetValue: parseFloat(g.target_value || 0),
          currentValue: parseFloat(g.current_value || 0),
          startDate: g.start_date,
          endDate: g.end_date,
          type: g.type,
          timeframe: 'MONTHLY',
          isAchieved: !!g.is_achieved
        }));

        // Reconstruct import batches
        const importBatches = batchesRes.rows.map((b: any) => {
          const batchTradeIds = trades
            .filter((t: any) => t.importBatchId === b.id)
            .map((t: any) => t.id);
          return {
            id: b.id,
            fileName: b.file_name,
            uploadDate: b.upload_date,
            brokerName: b.broker_name,
            tradesCount: parseInt(b.trades_count || 0),
            failedRows: parseInt(b.failed_rows || 0),
            status: b.status,
            tradeIds: batchTradeIds
          };
        });

        const vault = vaultRes.rows.map((v: any) => ({
          id: v.id,
          name: v.name,
          size: v.size,
          type: v.type,
          uploadedAt: v.uploaded_at,
          url: v.url
        }));

        const parseSnapshot = (row: any) => ({
          id: row.id,
          periodType: row.period_type,
          date: row.date,
          tradeCount: parseInt(row.trade_count || 0),
          winningTrades: parseInt(row.winning_trades || 0),
          losingTrades: parseInt(row.losing_trades || 0),
          netPnL: parseFloat(row.net_pnl || 0),
          grossProfit: parseFloat(row.gross_profit || 0),
          grossLoss: parseFloat(row.gross_loss || 0),
          winRate: parseFloat(row.win_rate || 0),
          profitFactor: parseFloat(row.profit_factor || 0),
          averageRR: parseFloat(row.average_rr || 0),
          largestWinner: parseFloat(row.largest_winner || 0),
          largestLoser: parseFloat(row.largest_loser || 0),
          capitalUsed: parseFloat(row.capital_used || 0),
          returnPercentage: parseFloat(row.return_percentage || 0),
          bestStrategy: row.best_strategy || '',
          worstStrategy: row.worst_strategy || '',
          bestSymbol: row.best_symbol || '',
          worstSymbol: row.worst_symbol || '',
          dayReviewScore: parseInt(row.day_review_score || 0),
          scoreBreakdown: typeof row.score_breakdown === 'string' ? JSON.parse(row.score_breakdown) : row.score_breakdown || {},
          aiReview: typeof row.ai_review === 'string' ? JSON.parse(row.ai_review) : row.ai_review || {},
          treasury: typeof row.treasury === 'string' ? JSON.parse(row.treasury) : row.treasury || {}
        });

        const dailyAnalytics = dailyRes.rows.map(parseSnapshot);
        const weeklyAnalytics = weeklyRes.rows.map(parseSnapshot);
        const monthlyAnalytics = monthlyRes.rows.map(parseSnapshot);
        const quarterlyAnalytics = quarterlyRes.rows.map(parseSnapshot);
        const yearlyAnalytics = yearlyRes.rows.map(parseSnapshot);

        return {
          brokers,
          bankAccounts,
          ledger,
          trades,
          goals,
          importBatches,
          vault,
          dailyAnalytics,
          weeklyAnalytics,
          monthlyAnalytics,
          quarterlyAnalytics,
          yearlyAnalytics
        };
      }
    } catch (err) {
      console.warn('PostgreSQL query failed, falling back to local file storage:', err);
    } finally {
      if (client) client.release();
    }
  }

  // Fallback to local file
  try {
    if (fs.existsSync(localDbPath)) {
      const dataStr = await fs.promises.readFile(localDbPath, 'utf-8');
      return JSON.parse(dataStr);
    }
  } catch (err) {
    console.error('Failed to read from local JSON database:', err);
  }

  return null;
}

export async function saveStoreData(data: any): Promise<boolean> {
  if (pool) {
    let client: any;
    try {
      client = await pool.connect();
      await ensurePostgresSchema(client);
      
      // Start transaction block
      await client.query('BEGIN');

      // Clear existing records
      await client.query('DELETE FROM trade_screenshots');
      await client.query('DELETE FROM trade_reflections');
      await client.query('DELETE FROM trade_notes');
      await client.query('DELETE FROM trades');
      await client.query('DELETE FROM capital_transfers');
      await client.query('DELETE FROM bank_accounts');
      await client.query('DELETE FROM broker_profiles');
      await client.query('DELETE FROM goals');
      await client.query('DELETE FROM trade_import_batches');
      await client.query('DELETE FROM uploaded_files');
      await client.query('DELETE FROM daily_analytics');
      await client.query('DELETE FROM weekly_analytics');
      await client.query('DELETE FROM monthly_analytics');
      await client.query('DELETE FROM quarterly_analytics');
      await client.query('DELETE FROM yearly_analytics');

      // Insert broker profiles
      if (data.brokers && Array.isArray(data.brokers)) {
        for (const b of data.brokers) {
          await client.query(
            `INSERT INTO broker_profiles (id, name, initial_capital, current_capital, total_pnl, win_rate, trades_count, drawdown)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [b.id, b.name, b.initialCapital, b.currentCapital, b.totalPnL, b.winRate, b.tradesCount, b.drawdown]
          );
        }
      }

      // Insert bank accounts
      if (data.bankAccounts && Array.isArray(data.bankAccounts)) {
        for (const ba of data.bankAccounts) {
          await client.query(
            `INSERT INTO bank_accounts (id, bank_name, account_nickname, purpose, current_balance)
             VALUES ($1, $2, $3, $4, $5)`,
            [ba.id, ba.bankName, ba.accountNickname, ba.purpose, ba.currentBalance]
          );
        }
      }

      // Insert capital transfers
      if (data.ledger && Array.isArray(data.ledger)) {
        for (const l of data.ledger) {
          await client.query(
            `INSERT INTO capital_transfers (id, from_account_name, to_account_name, amount, date, notes)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [l.id, l.fromAccountName, l.toAccountName, l.amount, l.date, l.notes]
          );
        }
      }

      // Insert trades, notes, and reflections
      if (data.trades && Array.isArray(data.trades)) {
        for (const t of data.trades) {
          await client.query(
            `INSERT INTO trades (id, date, symbol, setup, side, quantity, entry_price, exit_price, pnl, rr, broker_id, status, tags, return_percentage, holding_period, analysis, chart_link, stoploss_value, import_batch_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
            [
              t.id, t.date, t.symbol, t.setup, t.side, t.quantity, t.entryPrice, t.exitPrice, t.pnl, t.rr, t.brokerId, t.status, t.tags || [],
              t.returnPercentage || null, t.holdingPeriod || null, t.analysis || null, t.chartLink || null, t.stoplossValue || null, t.importBatchId || null
            ]
          );

          // Notes table
          if (t.notes) {
            await client.query(
              `INSERT INTO trade_notes (trade_id, notes) VALUES ($1, $2)`,
              [t.id, t.notes]
            );
          }

          // Reflections table
          if (t.emotion || (t.mistakes && t.mistakes.length > 0) || t.lessonsLearned || t.analysis) {
            await client.query(
              `INSERT INTO trade_reflections (trade_id, emotion, mistakes, lessons_learned, analysis)
               VALUES ($1, $2, $3, $4, $5)`,
              [t.id, t.emotion || 'Disciplined', t.mistakes || [], t.lessonsLearned || '', t.analysis || '']
            );
          }

          // Screenshots table
          if (t.screenshots && Array.isArray(t.screenshots)) {
            for (const s of t.screenshots) {
              await client.query(
                `INSERT INTO trade_screenshots (trade_id, screenshot_url) VALUES ($1, $2)`,
                [t.id, s]
              );
            }
          }
        }
      }

      // Insert goals
      if (data.goals && Array.isArray(data.goals)) {
        for (const g of data.goals) {
          await client.query(
            `INSERT INTO goals (id, title, target_value, current_value, start_date, end_date, type, is_achieved)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [g.id, g.title, g.targetValue, g.currentValue, g.startDate, g.endDate, g.type, g.isAchieved]
          );
        }
      }

      // Insert import batches
      if (data.importBatches && Array.isArray(data.importBatches)) {
        for (const b of data.importBatches) {
          await client.query(
            `INSERT INTO trade_import_batches (id, file_name, upload_date, broker_name, trades_count, failed_rows, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [b.id, b.fileName, b.uploadDate, b.brokerName, b.tradesCount, b.failedRows, b.status]
          );
        }
      }

      // Insert uploaded files (vault)
      if (data.vault && Array.isArray(data.vault)) {
        for (const v of data.vault) {
          await client.query(
            `INSERT INTO uploaded_files (id, name, size, type, uploaded_at, url)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [v.id, v.name, v.size, v.type, v.uploadedAt, v.url]
          );
        }
      }

      // Write analytics snapshot
      const closedTrades = (data.trades || []).filter((t: any) => t.status === 'CLOSED');
      const totalPnL = closedTrades.reduce((sum: number, t: any) => sum + (t.pnl || 0), 0);
      const winRate = closedTrades.length > 0 ? (closedTrades.filter((t: any) => t.pnl > 0).length / closedTrades.length) * 100 : 0;
      const winningTrades = closedTrades.filter((t: any) => t.pnl > 0);
      const losingTrades = closedTrades.filter((t: any) => t.pnl < 0);
      const grossWin = winningTrades.reduce((sum: number, t: any) => sum + t.pnl, 0);
      const grossLoss = losingTrades.reduce((sum: number, t: any) => sum + Math.abs(t.pnl), 0);
      const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 99.9 : 0;

      await client.query(
        `INSERT INTO analytics_snapshots (id, date, total_pnl, win_rate, total_trades, profit_factor)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [`snap_${Date.now()}`, new Date().toISOString().split('T')[0], totalPnL, winRate, closedTrades.length, profitFactor]
      );

      const insertSnapshot = async (table: string, list: any[]) => {
        if (!list || !Array.isArray(list)) return;
        for (const item of list) {
          await client.query(
            `INSERT INTO ${table} (
              id, period_type, date, trade_count, winning_trades, losing_trades, net_pnl, gross_profit, gross_loss,
              win_rate, profit_factor, average_rr, largest_winner, largest_loser, capital_used, return_percentage,
              best_strategy, worst_strategy, best_symbol, worst_symbol, day_review_score, score_breakdown, ai_review, treasury
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)`,
            [
              item.id, item.periodType, item.date, item.tradeCount, item.winningTrades, item.losingTrades, item.netPnL, item.grossProfit, item.grossLoss,
              item.winRate, item.profitFactor, item.averageRR, item.largestWinner, item.largestLoser, item.capitalUsed, item.returnPercentage,
              item.bestStrategy, item.worstStrategy, item.bestSymbol, item.worstSymbol, item.dayReviewScore,
              JSON.stringify(item.scoreBreakdown || {}), JSON.stringify(item.aiReview || {}), JSON.stringify(item.treasury || {})
            ]
          );
        }
      };

      await insertSnapshot('daily_analytics', data.dailyAnalytics);
      await insertSnapshot('weekly_analytics', data.weeklyAnalytics);
      await insertSnapshot('monthly_analytics', data.monthlyAnalytics);
      await insertSnapshot('quarterly_analytics', data.quarterlyAnalytics);
      await insertSnapshot('yearly_analytics', data.yearlyAnalytics);

      await client.query('COMMIT');
      return true;
    } catch (err) {
      if (client) await client.query('ROLLBACK');
      console.warn('PostgreSQL write failed, falling back to local file storage:', err);
    } finally {
      if (client) client.release();
    }
  }

  // Fallback to local file
  try {
    const scratchDir = path.dirname(localDbPath);
    if (!fs.existsSync(scratchDir)) {
      await fs.promises.mkdir(scratchDir, { recursive: true });
    }
    
    await fs.promises.writeFile(localDbPath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Failed to write to local JSON database:', err);
    return false;
  }
}
