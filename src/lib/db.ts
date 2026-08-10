import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { initQueueSystem, startSyncScheduler } from './queue/queue';
import { initSocketServer } from './socket/websocket';
import { verifyToken } from './jwt';

let isQueueSystemInitialized = false;
function ensureQueueSystem() {
  if (!isQueueSystemInitialized) {
    isQueueSystemInitialized = true;
    try {
      initQueueSystem();
      startSyncScheduler();
      initSocketServer();
    } catch (e) {
      console.error('Failed to initialize Queue System or Scheduler:', e);
    }
  }
}

const isProd = process.env.NODE_ENV === 'production';
const connectionString = 
  process.env.DATABASE_URL || 
  process.env.POSTGRES_URL || 
  process.env.NEON_DATABASE_URL || 
  process.env.POSTGRES_PRISMA_URL || 
  process.env.POSTGRES_URL_NON_POOLING;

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

// Seeding variables
const DEFAULT_PLANS = [
  {
    id: 'free',
    name: 'Free Tier',
    priceMonthly: 0,
    priceYearly: 0,
    features: ['Manual Trade Log', 'Basic Portfolio Analysis', 'Single Broker Sync', 'Support Tickets'],
    trialDays: 0,
    limitTrades: 100,
    limitImports: 5,
    isPopular: false,
    isRecommended: false
  },
  {
    id: 'pro',
    name: 'Pro Tier',
    priceMonthly: 999,
    priceYearly: 9990,
    features: ['Auto Broker Sync', 'Advanced Analytics (Locks Free)', 'AI Coach (Locks Free)', 'Unlimited Trades', 'Unlimited Imports', 'Live Chat Support'],
    trialDays: 14,
    limitTrades: 999999,
    limitImports: 999999,
    isPopular: true,
    isRecommended: true
  },
  {
    id: 'enterprise',
    name: 'Enterprise Tier',
    priceMonthly: 4999,
    priceYearly: 49990,
    features: ['Everything in Pro', 'Custom Integrations', 'Co-branded Portal', 'Vault Storage (Locks Free)', 'Dedicated Support Desk', 'SLA Guarantee'],
    trialDays: 0,
    limitTrades: 999999,
    limitImports: 999999,
    isPopular: false,
    isRecommended: false
  }
];

const DEFAULT_COUPONS = [
  {
    id: 'zella30',
    code: 'ZELLA30',
    percentage: 30,
    flat: 0,
    expiry: null,
    usageLimit: 1000,
    timesUsed: 0,
    minPurchase: 0,
    status: 'ACTIVE',
    firstTimeOnly: false
  }
];

const DEFAULT_AGENTS = [
  {
    id: 'agent_1',
    name: 'Sarah Connor',
    email: 'sarah.connor@zellaos.local',
    status: 'ONLINE',
    concurrentChats: 5,
    workingHours: '09:00-18:00',
    department: 'SUPPORT',
    skills: ['Billing', 'API Integration', 'General']
  },
  {
    id: 'agent_2',
    name: 'John Doe',
    email: 'john.doe@zellaos.local',
    status: 'ONLINE',
    concurrentChats: 3,
    workingHours: '09:00-18:00',
    department: 'GENERAL',
    skills: ['General Support', 'Broker Connection']
  }
];

let isSchemaInitialized = false;

// Ensured all relational database tables exist in PostgreSQL/CockroachDB
async function ensurePostgresSchema(client: any): Promise<void> {
  if (isSchemaInitialized) return;
  const queries = [
    // 1. users
    `CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(50) PRIMARY KEY,
      email VARCHAR(100) UNIQUE NOT NULL,
      username VARCHAR(50) UNIQUE,
      first_name VARCHAR(100),
      last_name VARCHAR(100),
      phone VARCHAR(50),
      country VARCHAR(100),
      password_hash VARCHAR(255) NOT NULL,
      status VARCHAR(50) DEFAULT 'ACTIVE',
      role VARCHAR(50) DEFAULT 'USER',
      kyc VARCHAR(50) DEFAULT 'PENDING',
      signup_date VARCHAR(50) NOT NULL,
      force_password_change BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
      drawdown NUMERIC DEFAULT 0,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 3. bank_accounts
    `CREATE TABLE IF NOT EXISTS bank_accounts (
      id VARCHAR(50) PRIMARY KEY,
      bank_name VARCHAR(50) NOT NULL,
      account_nickname VARCHAR(100) NOT NULL,
      purpose TEXT,
      current_balance NUMERIC DEFAULT 0,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 4. capital_transfers
    `CREATE TABLE IF NOT EXISTS capital_transfers (
      id VARCHAR(50) PRIMARY KEY,
      from_account_name VARCHAR(100) NOT NULL,
      to_account_name VARCHAR(100) NOT NULL,
      amount NUMERIC NOT NULL,
      date VARCHAR(50) NOT NULL,
      notes TEXT,
      user_id VARCHAR(50) DEFAULT 'default'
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
      import_batch_id VARCHAR(50),
      user_id VARCHAR(50) DEFAULT 'default'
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
    // 9. uploaded_files (Vault)
    `CREATE TABLE IF NOT EXISTS uploaded_files (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      size VARCHAR(20) NOT NULL,
      type VARCHAR(20) NOT NULL,
      uploaded_at VARCHAR(50) NOT NULL,
      url TEXT NOT NULL,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 10. analytics_snapshots
    `CREATE TABLE IF NOT EXISTS analytics_snapshots (
      id VARCHAR(50) PRIMARY KEY,
      date VARCHAR(50) NOT NULL,
      total_pnl NUMERIC DEFAULT 0,
      win_rate NUMERIC DEFAULT 0,
      total_trades INT DEFAULT 0,
      profit_factor NUMERIC DEFAULT 0,
      user_id VARCHAR(50) DEFAULT 'default'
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
      treasury JSONB,
      user_id VARCHAR(50) DEFAULT 'default'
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
      treasury JSONB,
      user_id VARCHAR(50) DEFAULT 'default'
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
      treasury JSONB,
      user_id VARCHAR(50) DEFAULT 'default'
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
      treasury JSONB,
      user_id VARCHAR(50) DEFAULT 'default'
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
      treasury JSONB,
      user_id VARCHAR(50) DEFAULT 'default'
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
      is_achieved BOOLEAN DEFAULT FALSE,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 12. trade_import_batches
    `CREATE TABLE IF NOT EXISTS trade_import_batches (
      id VARCHAR(50) PRIMARY KEY,
      file_name VARCHAR(100) NOT NULL,
      upload_date VARCHAR(50) NOT NULL,
      broker_name VARCHAR(50) NOT NULL,
      trades_count INT DEFAULT 0,
      failed_rows INT DEFAULT 0,
      status VARCHAR(20) NOT NULL,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 13. portfolio_trades
    `CREATE TABLE IF NOT EXISTS portfolio_trades (
      trade_id VARCHAR(100) PRIMARY KEY,
      order_id VARCHAR(100),
      exchange_order_id VARCHAR(100),
      symbol VARCHAR(50) NOT NULL,
      isin VARCHAR(50),
      exchange VARCHAR(50),
      segment VARCHAR(50) NOT NULL,
      product VARCHAR(50),
      buy_sell VARCHAR(10) NOT NULL,
      quantity INT NOT NULL,
      price NUMERIC NOT NULL,
      trade_date VARCHAR(50) NOT NULL,
      trade_time VARCHAR(50),
      brokerage NUMERIC DEFAULT 0,
      stt NUMERIC DEFAULT 0,
      gst NUMERIC DEFAULT 0,
      exchange_charges NUMERIC DEFAULT 0,
      sebi_charges NUMERIC DEFAULT 0,
      stamp_duty NUMERIC DEFAULT 0,
      net_amount NUMERIC NOT NULL,
      settlement_number VARCHAR(100),
      source_broker VARCHAR(50) NOT NULL,
      import_batch_id VARCHAR(50),
      notes TEXT,
      emotion VARCHAR(50),
      mistakes TEXT[],
      lessons_learned TEXT,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 14. fifo_lots
    `CREATE TABLE IF NOT EXISTS fifo_lots (
      id VARCHAR(100) PRIMARY KEY,
      symbol VARCHAR(50) NOT NULL,
      quantity INT NOT NULL,
      price NUMERIC NOT NULL,
      date VARCHAR(50) NOT NULL,
      time VARCHAR(50),
      segment VARCHAR(50) NOT NULL,
      source_trade_id VARCHAR(100) NOT NULL,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 15. portfolio_holdings
    `CREATE TABLE IF NOT EXISTS portfolio_holdings (
      symbol VARCHAR(50) PRIMARY KEY,
      remaining_quantity INT NOT NULL,
      fifo_cost NUMERIC NOT NULL,
      average_cost NUMERIC NOT NULL,
      invested_amount NUMERIC NOT NULL,
      current_price NUMERIC NOT NULL,
      current_value NUMERIC NOT NULL,
      unrealized_profit NUMERIC NOT NULL,
      unrealized_pct NUMERIC NOT NULL,
      last_updated VARCHAR(50) NOT NULL,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 16. realized_trades
    `CREATE TABLE IF NOT EXISTS realized_trades (
      trade_id VARCHAR(100) PRIMARY KEY,
      matched_buy_trade_ids TEXT[] NOT NULL,
      fifo_cost NUMERIC NOT NULL,
      sell_value NUMERIC NOT NULL,
      gross_profit NUMERIC NOT NULL,
      charges NUMERIC NOT NULL,
      net_profit NUMERIC NOT NULL,
      holding_period INT NOT NULL,
      tax_category VARCHAR(50) NOT NULL,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 17. daily_portfolio_snapshots
    `CREATE TABLE IF NOT EXISTS daily_portfolio_snapshots (
      date VARCHAR(50) PRIMARY KEY,
      portfolio_value NUMERIC NOT NULL,
      invested_value NUMERIC NOT NULL,
      cash NUMERIC NOT NULL,
      realized_pnl NUMERIC NOT NULL,
      unrealized_pnl NUMERIC NOT NULL,
      total_pnl NUMERIC NOT NULL,
      daily_return NUMERIC NOT NULL,
      cumulative_return NUMERIC NOT NULL,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 18. corporate_actions
    `CREATE TABLE IF NOT EXISTS corporate_actions (
      id VARCHAR(100) PRIMARY KEY,
      date VARCHAR(50) NOT NULL,
      symbol VARCHAR(50) NOT NULL,
      type VARCHAR(20) NOT NULL,
      ratio NUMERIC,
      cash_amount NUMERIC,
      notes TEXT,
      user_id VARCHAR(50) DEFAULT 'default'
    );`,
    // 19. user_sessions
    `CREATE TABLE IF NOT EXISTS user_sessions (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token VARCHAR(255) UNIQUE NOT NULL,
      browser VARCHAR(100),
      device VARCHAR(100),
      ip VARCHAR(50),
      location VARCHAR(100),
      last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP NOT NULL,
      remember_token VARCHAR(255)
    );`,
    // 20. subscription_plans
    `CREATE TABLE IF NOT EXISTS subscription_plans (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) UNIQUE NOT NULL,
      price_monthly NUMERIC DEFAULT 0,
      price_yearly NUMERIC DEFAULT 0,
      features JSONB,
      trial_days INT DEFAULT 0,
      limit_trades INT DEFAULT 100,
      limit_imports INT DEFAULT 5,
      is_popular BOOLEAN DEFAULT FALSE,
      is_recommended BOOLEAN DEFAULT FALSE
    );`,
    // 21. subscriptions
    `CREATE TABLE IF NOT EXISTS subscriptions (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id VARCHAR(50) NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
      status VARCHAR(50) NOT NULL,
      trial_start TIMESTAMP,
      trial_end TIMESTAMP,
      period_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      period_end TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    // 22. coupons
    `CREATE TABLE IF NOT EXISTS coupons (
      id VARCHAR(50) PRIMARY KEY,
      code VARCHAR(50) UNIQUE NOT NULL,
      percentage NUMERIC DEFAULT 0,
      flat NUMERIC DEFAULT 0,
      expiry TIMESTAMP,
      usage_limit INT DEFAULT 100,
      times_used INT DEFAULT 0,
      min_purchase NUMERIC DEFAULT 0,
      status VARCHAR(50) DEFAULT 'ACTIVE',
      first_time_only BOOLEAN DEFAULT FALSE
    );`,
    // 23. support_tickets
    `CREATE TABLE IF NOT EXISTS support_tickets (
      id VARCHAR(50) PRIMARY KEY,
      ticket_id VARCHAR(50) UNIQUE NOT NULL,
      user_id VARCHAR(50) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      priority VARCHAR(50) NOT NULL,
      description TEXT NOT NULL,
      status VARCHAR(50) DEFAULT 'OPEN',
      browser_details TEXT,
      assigned_agent VARCHAR(100),
      notes TEXT,
      ai_summary TEXT,
      created_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    // 24. support_messages
    `CREATE TABLE IF NOT EXISTS support_messages (
      id VARCHAR(50) PRIMARY KEY,
      ticket_id VARCHAR(50) NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      sender_id VARCHAR(50) NOT NULL,
      sender_type VARCHAR(50) NOT NULL,
      sender_name VARCHAR(100) NOT NULL,
      message_text TEXT NOT NULL,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      attachment_url TEXT
    );`,
    // 25. agents
    `CREATE TABLE IF NOT EXISTS agents (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      status VARCHAR(50) DEFAULT 'OFFLINE',
      concurrent_chats INT DEFAULT 3,
      working_hours VARCHAR(50) DEFAULT '09:00-18:00',
      department VARCHAR(100) DEFAULT 'GENERAL',
      skills TEXT[]
    );`,
    // 26. audit_logs
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id VARCHAR(50) PRIMARY KEY,
      user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
      admin VARCHAR(100) NOT NULL,
      action VARCHAR(255) NOT NULL,
      target VARCHAR(255) NOT NULL,
      date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      ip VARCHAR(50),
      location VARCHAR(100),
      details TEXT,
      before_val TEXT,
      after_val TEXT
    );`
  ];

  for (const q of queries) {
    await client.query(q);
  }

  // Alter existing table columns to add user_id for multi-user isolation
  const alterQueries = [
    `ALTER TABLE broker_profiles ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE capital_transfers ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE trades ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE goals ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE trade_import_batches ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE uploaded_files ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE daily_analytics ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE weekly_analytics ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE monthly_analytics ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE quarterly_analytics ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE yearly_analytics ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE portfolio_trades ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE fifo_lots ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE portfolio_holdings ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE realized_trades ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE daily_portfolio_snapshots ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE corporate_actions ADD COLUMN IF NOT EXISTS user_id VARCHAR(50) DEFAULT 'default';`,
    `ALTER TABLE portfolio_trades ADD COLUMN IF NOT EXISTS import_batch_id VARCHAR(50);`,
    `ALTER TABLE portfolio_trades ADD COLUMN IF NOT EXISTS notes TEXT;`,
    `ALTER TABLE portfolio_trades ADD COLUMN IF NOT EXISTS emotion VARCHAR(50);`,
    `ALTER TABLE portfolio_trades ADD COLUMN IF NOT EXISTS mistakes TEXT[];`,
    `ALTER TABLE portfolio_trades ADD COLUMN IF NOT EXISTS lessons_learned TEXT;`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS force_password_change BOOLEAN DEFAULT FALSE;`
  ];
  for (const aq of alterQueries) {
    try {
      await client.query(aq);
    } catch (e) {
      // safe skip
    }
  }

  // Seed default data in Postgres
  await seedPostgresDefaultData(client);
  isSchemaInitialized = true;
}

// Global run helper that manages client connections and falls back to JSON
export async function runDb<T>(
  pgQuery: (client: any) => Promise<T>,
  jsonQuery: (db: any) => Promise<T>,
  mutateJson: boolean = false
): Promise<T> {
  ensureQueueSystem();
  const isVercel = process.env.VERCEL === '1';

  if (pool) {
    let client: any;
    try {
      client = await pool.connect();
      await ensurePostgresSchema(client);
      return await pgQuery(client);
    } catch (err: any) {
      console.warn('PostgreSQL query failed, falling back to local JSON database:', err);
      if (mutateJson && isVercel) {
        throw new Error(`Database write failed on Vercel: PostgreSQL connection was active but the query failed: ${err.message || err}`);
      }
    } finally {
      if (client) client.release();
    }
  }

  // JSON Fallback
  if (mutateJson && isVercel) {
    throw new Error('Database write failed on Vercel: Persistent database connection (PostgreSQL) is not configured in your settings. Please link a PostgreSQL database via the Vercel dashboard to save data permanently.');
  }

  const db = await readJsonDb();
  const result = await jsonQuery(db);
  if (mutateJson) {
    await writeJsonDb(db);
  }
  return result;
}

// JSON Database operations
async function readJsonDb(): Promise<any> {
  let db: any = {
    users: [],
    user_sessions: [],
    subscription_plans: [],
    subscriptions: [],
    coupons: [],
    support_tickets: [],
    support_messages: [],
    agents: [],
    audit_logs: [],
    user_data: {}
  };

  try {
    if (fs.existsSync(localDbPath)) {
      const dataStr = await fs.promises.readFile(localDbPath, 'utf-8');
      const parsed = JSON.parse(dataStr);
      
      let migrated = false;
      if (parsed && !parsed.user_data && (parsed.brokers || parsed.trades || parsed.bankAccounts)) {
        // Move old state to user_data["default"]
        db.user_data["default"] = {
          brokers: parsed.brokers || [],
          bankAccounts: parsed.bankAccounts || [],
          ledger: parsed.ledger || [],
          trades: parsed.trades || [],
          goals: parsed.goals || [],
          importBatches: parsed.importBatches || [],
          vault: parsed.vault || [],
          dailyAnalytics: parsed.dailyAnalytics || [],
          weeklyAnalytics: parsed.weeklyAnalytics || [],
          monthlyAnalytics: parsed.monthlyAnalytics || [],
          quarterlyAnalytics: parsed.quarterlyAnalytics || [],
          yearlyAnalytics: parsed.yearlyAnalytics || [],
          portfolioTrades: parsed.portfolioTrades || [],
          fifoLots: parsed.fifoLots || [],
          portfolioHoldings: parsed.portfolioHoldings || [],
          realizedTrades: parsed.realizedTrades || [],
          dailySnapshots: parsed.dailySnapshots || [],
          corporateActions: parsed.corporateActions || []
        };
        migrated = true;
      } else if (parsed) {
        db = { ...db, ...parsed };
      }
      
      if (seedDefaultData(db) || migrated) {
        await writeJsonDb(db);
      }
    } else {
      seedDefaultData(db);
      await writeJsonDb(db);
    }
  } catch (err) {
    console.error('Failed to read local JSON database:', err);
  }
  return db;
}

async function writeJsonDb(db: any): Promise<boolean> {
  try {
    const scratchDir = path.dirname(localDbPath);
    if (!fs.existsSync(scratchDir)) {
      await fs.promises.mkdir(scratchDir, { recursive: true });
    }
    await fs.promises.writeFile(localDbPath, JSON.stringify(db, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Failed to write to local JSON database:', err);
    return false;
  }
}

function seedDefaultData(db: any): boolean {
  let changed = false;
  if (!db.subscription_plans || db.subscription_plans.length === 0) {
    db.subscription_plans = DEFAULT_PLANS;
    changed = true;
  }
  if (!db.coupons || db.coupons.length === 0) {
    db.coupons = DEFAULT_COUPONS;
    changed = true;
  }
  if (!db.agents || db.agents.length === 0) {
    db.agents = DEFAULT_AGENTS;
    changed = true;
  }
  if (!db.users || !db.users.some((u: any) => u.email === 'admin@zellaos.local')) {
    if (!db.users) db.users = [];
    const adminUser = {
      id: 'admin_default',
      email: 'admin@zellaos.local',
      username: 'admin',
      firstName: 'ZellaOS',
      lastName: 'Administrator',
      phone: '+15555555',
      country: 'IN',
      passwordHash: bcrypt.hashSync('ZellaOS@Admin#2026', 10),
      status: 'ACTIVE',
      role: 'ADMIN',
      kyc: 'APPROVED',
      signupDate: new Date().toISOString().split('T')[0],
      forcePasswordChange: false
    };
    db.users.push(adminUser);
    changed = true;
  }

  if (!db.users || !db.users.some((u: any) => u.id === 'admin_portal_static')) {
    if (!db.users) db.users = [];
    const staticAdminUser = {
      id: 'admin_portal_static',
      email: 'admin@zellaos.portal',
      username: 'admin_portal',
      firstName: 'Admin',
      lastName: 'Portal',
      phone: '+15555555',
      country: 'IN',
      passwordHash: bcrypt.hashSync('ZellaOS@Admin#2026', 10),
      status: 'ACTIVE',
      role: 'ADMIN',
      kyc: 'APPROVED',
      signupDate: new Date().toISOString().split('T')[0],
      forcePasswordChange: false
    };
    db.users.push(staticAdminUser);
    changed = true;
  }

  if (!db.users || !db.users.some((u: any) => u.email === 'inamannkk@gmail.com')) {
    if (!db.users) db.users = [];
    const regularUser = {
      id: 'user_default',
      email: 'inamannkk@gmail.com',
      username: 'inamul',
      firstName: 'Inamul',
      lastName: 'M.',
      phone: '+919999999999',
      country: 'IN',
      passwordHash: bcrypt.hashSync('zella2026', 10),
      status: 'ACTIVE',
      role: 'USER',
      kyc: 'APPROVED',
      signupDate: new Date().toISOString().split('T')[0],
      forcePasswordChange: false
    };
    db.users.push(regularUser);

    if (!db.subscriptions) db.subscriptions = [];
    db.subscriptions.push({
      id: 'sub_default',
      userId: 'user_default',
      planId: 'pro',
      status: 'ACTIVE',
      periodStart: new Date().toISOString(),
      periodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString()
    });

    changed = true;
  }
  return changed;
}

async function seedPostgresDefaultData(client: any): Promise<void> {
  const plansCheck = await client.query('SELECT * FROM subscription_plans');
  if (plansCheck.rows.length === 0) {
    for (const plan of DEFAULT_PLANS) {
      await client.query(
        `INSERT INTO subscription_plans (id, name, price_monthly, price_yearly, features, trial_days, limit_trades, limit_imports, is_popular, is_recommended)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [plan.id, plan.name, plan.priceMonthly, plan.priceYearly, JSON.stringify(plan.features), plan.trialDays, plan.limitTrades, plan.limitImports, plan.isPopular, plan.isRecommended]
      );
    }
  }

  const adminCheck = await client.query('SELECT * FROM users WHERE email = $1', ['admin@zellaos.local']);
  if (adminCheck.rows.length === 0) {
    const adminHash = bcrypt.hashSync('ZellaOS@Admin#2026', 10);
    await client.query(
      `INSERT INTO users (id, email, username, first_name, last_name, phone, country, password_hash, status, role, kyc, signup_date, force_password_change)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      ['admin_default', 'admin@zellaos.local', 'admin', 'ZellaOS', 'Administrator', '+15555555', 'IN', adminHash, 'ACTIVE', 'ADMIN', 'APPROVED', new Date().toISOString().split('T')[0], false]
    );
  }

  const portalAdminCheck = await client.query('SELECT * FROM users WHERE id = $1', ['admin_portal_static']);
  if (portalAdminCheck.rows.length === 0) {
    const portalAdminHash = bcrypt.hashSync('ZellaOS@Admin#2026', 10);
    await client.query(
      `INSERT INTO users (id, email, username, first_name, last_name, phone, country, password_hash, status, role, kyc, signup_date, force_password_change)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      ['admin_portal_static', 'admin@zellaos.portal', 'admin_portal', 'Admin', 'Portal', '+15555555', 'IN', portalAdminHash, 'ACTIVE', 'ADMIN', 'APPROVED', new Date().toISOString().split('T')[0], false]
    );
  }

  const userCheck = await client.query('SELECT * FROM users WHERE email = $1', ['inamannkk@gmail.com']);
  if (userCheck.rows.length === 0) {
    const userHash = bcrypt.hashSync('zella2026', 10);
    await client.query(
      `INSERT INTO users (id, email, username, first_name, last_name, phone, country, password_hash, status, role, kyc, signup_date, force_password_change)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      ['user_default', 'inamannkk@gmail.com', 'inamul', 'Inamul', 'M.', '+919999999999', 'IN', userHash, 'ACTIVE', 'USER', 'APPROVED', new Date().toISOString().split('T')[0], false]
    );
    
    // Seed a subscription on 'pro' plan for this user
    await client.query(
      `INSERT INTO subscriptions (id, user_id, plan_id, status, period_start, period_end)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, $5)`,
      ['sub_default', 'user_default', 'pro', 'ACTIVE', new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()]
    );
  }

  const couponsCheck = await client.query('SELECT * FROM coupons');
  if (couponsCheck.rows.length === 0) {
    for (const coupon of DEFAULT_COUPONS) {
      await client.query(
        `INSERT INTO coupons (id, code, percentage, flat, expiry, usage_limit, times_used, min_purchase, status, first_time_only)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [coupon.id, coupon.code, coupon.percentage, coupon.flat, coupon.expiry, coupon.usageLimit, coupon.timesUsed, coupon.minPurchase, coupon.status, coupon.firstTimeOnly]
      );
    }
  }

  const agentsCheck = await client.query('SELECT * FROM agents');
  if (agentsCheck.rows.length === 0) {
    for (const agent of DEFAULT_AGENTS) {
      await client.query(
        `INSERT INTO agents (id, name, email, status, concurrent_chats, working_hours, department, skills)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [agent.id, agent.name, agent.email, agent.status, agent.concurrentChats, agent.workingHours, agent.department, agent.skills]
      );
    }
  }
}

// -------------------------------------------------------------
// Core API: getStoreData and saveStoreData (User isolated)
// -------------------------------------------------------------

export async function getStoreData(userId?: string): Promise<any | null> {
  const targetUserId = userId || 'default';
  
  return await runDb(
    async (client) => {
      const brokersRes = await client.query('SELECT * FROM broker_profiles WHERE user_id = $1', [targetUserId]);
      const banksRes = await client.query('SELECT * FROM bank_accounts WHERE user_id = $1', [targetUserId]);
      const ledgerRes = await client.query('SELECT * FROM capital_transfers WHERE user_id = $1', [targetUserId]);
      
      const tradesQuery = `
        SELECT t.*, n.notes as trade_notes, r.emotion, r.mistakes, r.lessons_learned, r.analysis as trade_analysis
        FROM trades t
        LEFT JOIN trade_notes n ON t.id = n.trade_id
        LEFT JOIN trade_reflections r ON t.id = r.trade_id
        WHERE t.user_id = $1
      `;
      const tradesRes = await client.query(tradesQuery, [targetUserId]);
      
      const screenshotsRes = await client.query(
        `SELECT ts.* FROM trade_screenshots ts JOIN trades t ON ts.trade_id = t.id WHERE t.user_id = $1`, 
        [targetUserId]
      );
      const screenshotMap: Record<string, string[]> = {};
      screenshotsRes.rows.forEach((s: any) => {
        if (!screenshotMap[s.trade_id]) screenshotMap[s.trade_id] = [];
        screenshotMap[s.trade_id].push(s.screenshot_url);
      });

      const goalsRes = await client.query('SELECT * FROM goals WHERE user_id = $1', [targetUserId]);
      const batchesRes = await client.query('SELECT * FROM trade_import_batches WHERE user_id = $1', [targetUserId]);
      const vaultRes = await client.query('SELECT * FROM uploaded_files WHERE user_id = $1', [targetUserId]);

      const dailyRes = await client.query('SELECT * FROM daily_analytics WHERE user_id = $1', [targetUserId]);
      const weeklyRes = await client.query('SELECT * FROM weekly_analytics WHERE user_id = $1', [targetUserId]);
      const monthlyRes = await client.query('SELECT * FROM monthly_analytics WHERE user_id = $1', [targetUserId]);
      const quarterlyRes = await client.query('SELECT * FROM quarterly_analytics WHERE user_id = $1', [targetUserId]);
      const yearlyRes = await client.query('SELECT * FROM yearly_analytics WHERE user_id = $1', [targetUserId]);

      const portfolioTradesRes = await client.query('SELECT * FROM portfolio_trades WHERE user_id = $1', [targetUserId]);
      const fifoLotsRes = await client.query('SELECT * FROM fifo_lots WHERE user_id = $1', [targetUserId]);
      const holdingsRes = await client.query('SELECT * FROM portfolio_holdings WHERE user_id = $1', [targetUserId]);
      const realizedRes = await client.query('SELECT * FROM realized_trades WHERE user_id = $1', [targetUserId]);
      const snapshotsRes = await client.query('SELECT * FROM daily_portfolio_snapshots WHERE user_id = $1', [targetUserId]);
      const corpActionsRes = await client.query('SELECT * FROM corporate_actions WHERE user_id = $1', [targetUserId]);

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

      const portfolioTrades = portfolioTradesRes.rows.map((row: any) => ({
        tradeId: row.trade_id,
        orderId: row.order_id || undefined,
        exchangeOrderId: row.exchange_order_id || undefined,
        symbol: row.symbol,
        isin: row.isin || undefined,
        exchange: row.exchange || undefined,
        segment: row.segment,
        product: row.product || undefined,
        buySell: row.buy_sell,
        quantity: parseInt(row.quantity || 0),
        price: parseFloat(row.price || 0),
        tradeDate: row.trade_date,
        tradeTime: row.trade_time || undefined,
        brokerage: parseFloat(row.brokerage || 0),
        stt: parseFloat(row.stt || 0),
        gst: parseFloat(row.gst || 0),
        exchangeCharges: parseFloat(row.exchange_charges || 0),
        sebiCharges: parseFloat(row.sebi_charges || 0),
        stampDuty: parseFloat(row.stamp_duty || 0),
        netAmount: parseFloat(row.net_amount || 0),
        settlementNumber: row.settlement_number || undefined,
        sourceBroker: row.source_broker,
        importBatchId: row.import_batch_id || undefined,
        notes: row.notes || undefined,
        emotion: row.emotion || undefined,
        mistakes: row.mistakes || undefined,
        lessonsLearned: row.lessons_learned || undefined
      }));

      const fifoLots = fifoLotsRes.rows.map((row: any) => ({
        id: row.id,
        symbol: row.symbol,
        quantity: parseInt(row.quantity || 0),
        price: parseFloat(row.price || 0),
        date: row.date,
        time: row.time || undefined,
        segment: row.segment,
        sourceTradeId: row.source_trade_id
      }));

      const portfolioHoldings = holdingsRes.rows.map((row: any) => ({
        symbol: row.symbol,
        remainingQuantity: parseInt(row.remaining_quantity || 0),
        fifoCost: parseFloat(row.fifo_cost || 0),
        averageCost: parseFloat(row.average_cost || 0),
        investedAmount: parseFloat(row.invested_amount || 0),
        currentPrice: parseFloat(row.current_price || 0),
        currentValue: parseFloat(row.current_value || 0),
        unrealizedProfit: parseFloat(row.unrealized_profit || 0),
        unrealizedPct: parseFloat(row.unrealized_pct || 0),
        lastUpdated: row.last_updated
      }));

      const realizedTrades = realizedRes.rows.map((row: any) => ({
        tradeId: row.trade_id,
        matchedBuyTradeIds: row.matched_buy_trade_ids || [],
        fifoCost: parseFloat(row.fifo_cost || 0),
        sellValue: parseFloat(row.sell_value || 0),
        grossProfit: parseFloat(row.gross_profit || 0),
        charges: parseFloat(row.charges || 0),
        netProfit: parseFloat(row.net_profit || 0),
        holdingPeriod: parseInt(row.holding_period || 0),
        taxCategory: row.tax_category
      }));

      const dailySnapshots = snapshotsRes.rows.map((row: any) => ({
        date: row.date,
        portfolioValue: parseFloat(row.portfolio_value || 0),
        investedValue: parseFloat(row.invested_value || 0),
        cash: parseFloat(row.cash || 0),
        realizedPnL: parseFloat(row.realized_pnl || 0),
        unrealizedPnL: parseFloat(row.unrealized_pnl || 0),
        totalPnL: parseFloat(row.total_pnl || 0),
        dailyReturn: parseFloat(row.daily_return || 0),
        cumulativeReturn: parseFloat(row.cumulative_return || 0)
      }));

      const corporateActions = corpActionsRes.rows.map((row: any) => ({
        id: row.id,
        date: row.date,
        symbol: row.symbol,
        type: row.type,
        ratio: row.ratio ? parseFloat(row.ratio) : undefined,
        cashAmount: row.cash_amount ? parseFloat(row.cash_amount) : undefined,
        notes: row.notes || undefined
      }));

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
        yearlyAnalytics,
        portfolioTrades,
        fifoLots,
        portfolioHoldings,
        realizedTrades,
        dailySnapshots,
        corporateActions
      };
    },
    async (db) => {
      if (!db.user_data[targetUserId]) {
        db.user_data[targetUserId] = {
          brokers: [],
          bankAccounts: [],
          ledger: [],
          trades: [],
          goals: [],
          importBatches: [],
          vault: [],
          dailyAnalytics: [],
          weeklyAnalytics: [],
          monthlyAnalytics: [],
          quarterlyAnalytics: [],
          yearlyAnalytics: [],
          portfolioTrades: [],
          fifoLots: [],
          portfolioHoldings: [],
          realizedTrades: [],
          dailySnapshots: [],
          corporateActions: []
        };
      }
      return db.user_data[targetUserId];
    }
  );
}

export async function saveStoreData(data: any, userId?: string): Promise<boolean> {
  const targetUserId = userId || 'default';

  return await runDb(
    async (client) => {
      await client.query('BEGIN');
      
      // Clear existing records for this user
      await client.query(
        `DELETE FROM trade_screenshots WHERE trade_id IN (SELECT id FROM trades WHERE user_id = $1)`, 
        [targetUserId]
      );
      await client.query(
        `DELETE FROM trade_reflections WHERE trade_id IN (SELECT id FROM trades WHERE user_id = $1)`, 
        [targetUserId]
      );
      await client.query(
        `DELETE FROM trade_notes WHERE trade_id IN (SELECT id FROM trades WHERE user_id = $1)`, 
        [targetUserId]
      );
      await client.query('DELETE FROM trades WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM capital_transfers WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM bank_accounts WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM broker_profiles WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM goals WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM trade_import_batches WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM uploaded_files WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM daily_analytics WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM weekly_analytics WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM monthly_analytics WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM quarterly_analytics WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM yearly_analytics WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM portfolio_trades WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM fifo_lots WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM portfolio_holdings WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM realized_trades WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM daily_portfolio_snapshots WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM corporate_actions WHERE user_id = $1', [targetUserId]);

      if (data.brokers && Array.isArray(data.brokers)) {
        for (const b of data.brokers) {
          await client.query(
            `INSERT INTO broker_profiles (id, name, initial_capital, current_capital, total_pnl, win_rate, trades_count, drawdown, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [b.id, b.name, b.initialCapital, b.currentCapital, b.totalPnL, b.winRate, b.tradesCount, b.drawdown, targetUserId]
          );
        }
      }

      if (data.bankAccounts && Array.isArray(data.bankAccounts)) {
        for (const ba of data.bankAccounts) {
          await client.query(
            `INSERT INTO bank_accounts (id, bank_name, account_nickname, purpose, current_balance, user_id)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [ba.id, ba.bankName, ba.accountNickname, ba.purpose, ba.currentBalance, targetUserId]
          );
        }
      }

      if (data.ledger && Array.isArray(data.ledger)) {
        for (const l of data.ledger) {
          await client.query(
            `INSERT INTO capital_transfers (id, from_account_name, to_account_name, amount, date, notes, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [l.id, l.fromAccountName, l.toAccountName, l.amount, l.date, l.notes, targetUserId]
          );
        }
      }

      if (data.trades && Array.isArray(data.trades)) {
        for (const t of data.trades) {
          await client.query(
            `INSERT INTO trades (id, date, symbol, setup, side, quantity, entry_price, exit_price, pnl, rr, broker_id, status, tags, return_percentage, holding_period, analysis, chart_link, stoploss_value, import_batch_id, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
            [
              t.id, t.date, t.symbol, t.setup, t.side, t.quantity, t.entryPrice, t.exitPrice, t.pnl, t.rr, t.brokerId, t.status, t.tags || [],
              t.returnPercentage || null, t.holdingPeriod || null, t.analysis || null, t.chartLink || null, t.stoplossValue || null, t.importBatchId || null,
              targetUserId
            ]
          );

          if (t.notes) {
            await client.query(
              `INSERT INTO trade_notes (trade_id, notes) VALUES ($1, $2)`,
              [t.id, t.notes]
            );
          }

          if (t.emotion || (t.mistakes && t.mistakes.length > 0) || t.lessonsLearned || t.analysis) {
            await client.query(
              `INSERT INTO trade_reflections (trade_id, emotion, mistakes, lessons_learned, analysis)
               VALUES ($1, $2, $3, $4, $5)`,
              [t.id, t.emotion || 'Disciplined', t.mistakes || [], t.lessonsLearned || '', t.analysis || '']
            );
          }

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

      if (data.goals && Array.isArray(data.goals)) {
        for (const g of data.goals) {
          await client.query(
            `INSERT INTO goals (id, title, target_value, current_value, start_date, end_date, type, is_achieved, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [g.id, g.title, g.targetValue, g.currentValue, g.startDate, g.endDate, g.type, g.isAchieved, targetUserId]
          );
        }
      }

      if (data.importBatches && Array.isArray(data.importBatches)) {
        for (const b of data.importBatches) {
          await client.query(
            `INSERT INTO trade_import_batches (id, file_name, upload_date, broker_name, trades_count, failed_rows, status, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [b.id, b.fileName, b.uploadDate, b.brokerName, b.tradesCount, b.failedRows, b.status, targetUserId]
          );
        }
      }

      if (data.vault && Array.isArray(data.vault)) {
        for (const v of data.vault) {
          await client.query(
            `INSERT INTO uploaded_files (id, name, size, type, uploaded_at, url, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [v.id, v.name, v.size, v.type, v.uploadedAt, v.url, targetUserId]
          );
        }
      }

      const insertSnapshot = async (table: string, list: any[]) => {
        if (!list || !Array.isArray(list)) return;
        for (const item of list) {
          await client.query(
            `INSERT INTO ${table} (
              id, period_type, date, trade_count, winning_trades, losing_trades, net_pnl, gross_profit, gross_loss,
              win_rate, profit_factor, average_rr, largest_winner, largest_loser, capital_used, return_percentage,
              best_strategy, worst_strategy, best_symbol, worst_symbol, day_review_score, score_breakdown, ai_review, treasury, user_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25)`,
            [
              item.id, item.periodType, item.date, item.tradeCount, item.winningTrades, item.losingTrades, item.netPnL, item.grossProfit, item.grossLoss,
              item.winRate, item.profitFactor, item.averageRR, item.largestWinner, item.largestLoser, item.capitalUsed, item.returnPercentage,
              item.bestStrategy, item.worstStrategy, item.bestSymbol, item.worstSymbol, item.dayReviewScore,
              JSON.stringify(item.scoreBreakdown || {}), JSON.stringify(item.aiReview || {}), JSON.stringify(item.treasury || {}),
              targetUserId
            ]
          );
        }
      };

      await insertSnapshot('daily_analytics', data.dailyAnalytics);
      await insertSnapshot('weekly_analytics', data.weeklyAnalytics);
      await insertSnapshot('monthly_analytics', data.monthlyAnalytics);
      await insertSnapshot('quarterly_analytics', data.quarterlyAnalytics);
      await insertSnapshot('yearly_analytics', data.yearlyAnalytics);

      if (data.portfolioTrades && Array.isArray(data.portfolioTrades)) {
        for (const pt of data.portfolioTrades) {
          await client.query(
            `INSERT INTO portfolio_trades (
              trade_id, order_id, exchange_order_id, symbol, isin, exchange, segment, product, buy_sell,
              quantity, price, trade_date, trade_time, brokerage, stt, gst, exchange_charges, sebi_charges, stamp_duty, net_amount, settlement_number, source_broker,
              import_batch_id, notes, emotion, mistakes, lessons_learned, user_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28)`,
            [
              pt.tradeId, pt.orderId || null, pt.exchangeOrderId || null, pt.symbol, pt.isin || null, pt.exchange || null, pt.segment, pt.product || null, pt.buySell,
              pt.quantity, pt.price, pt.tradeDate, pt.tradeTime || null, pt.brokerage || 0, pt.stt || 0, pt.gst || 0, pt.exchangeCharges || 0, pt.sebiCharges || 0, pt.stampDuty || 0, pt.netAmount, pt.settlementNumber || null, pt.sourceBroker,
              pt.importBatchId || null, pt.notes || null, pt.emotion || null, pt.mistakes || null, pt.lessonsLearned || null, targetUserId
            ]
          );
        }
      }

      if (data.fifoLots && Array.isArray(data.fifoLots)) {
        for (const lot of data.fifoLots) {
          await client.query(
            `INSERT INTO fifo_lots (id, symbol, quantity, price, date, time, segment, source_trade_id, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [lot.id, lot.symbol, lot.quantity, lot.price, lot.date, lot.time || null, lot.segment, lot.sourceTradeId, targetUserId]
          );
        }
      }

      if (data.portfolioHoldings && Array.isArray(data.portfolioHoldings)) {
        for (const h of data.portfolioHoldings) {
          await client.query(
            `INSERT INTO portfolio_holdings (symbol, remaining_quantity, fifo_cost, average_cost, invested_amount, current_price, current_value, unrealized_profit, unrealized_pct, last_updated, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [h.symbol, h.remainingQuantity, h.fifoCost, h.averageCost, h.investedAmount, h.currentPrice, h.currentValue, h.unrealizedProfit, h.unrealizedPct, h.lastUpdated, targetUserId]
          );
        }
      }

      if (data.realizedTrades && Array.isArray(data.realizedTrades)) {
        for (const rt of data.realizedTrades) {
          await client.query(
            `INSERT INTO realized_trades (trade_id, matched_buy_trade_ids, fifo_cost, sell_value, gross_profit, charges, net_profit, holding_period, tax_category, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [rt.tradeId, rt.matchedBuyTradeIds, rt.fifoCost, rt.sellValue, rt.grossProfit, rt.charges, rt.netProfit, rt.holdingPeriod, rt.taxCategory, targetUserId]
          );
        }
      }

      if (data.dailySnapshots && Array.isArray(data.dailySnapshots)) {
        for (const snap of data.dailySnapshots) {
          await client.query(
            `INSERT INTO daily_portfolio_snapshots (date, portfolio_value, invested_value, cash, realized_pnl, unrealized_pnl, total_pnl, daily_return, cumulative_return, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [snap.date, snap.portfolioValue, snap.investedValue, snap.cash, snap.realizedPnL, snap.unrealizedPnL, snap.totalPnL, snap.dailyReturn, snap.cumulativeReturn, targetUserId]
          );
        }
      }

      if (data.corporateActions && Array.isArray(data.corporateActions)) {
        for (const ca of data.corporateActions) {
          await client.query(
            `INSERT INTO corporate_actions (id, date, symbol, type, ratio, cash_amount, notes, user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [ca.id, ca.date, ca.symbol, ca.type, ca.ratio || null, ca.cashAmount || null, ca.notes || null, targetUserId]
          );
        }
      }

      await client.query('COMMIT');
      return true;
    },
    async (db) => {
      db.user_data[targetUserId] = data;
      db.dashboardCaches = [];
      db.analyticsCaches = [];
      return true;
    },
    true
  );
}

// -------------------------------------------------------------
// Enterprise Features Database CRUD Helpers
// -------------------------------------------------------------

// --- User CRUD ---
export async function getUserByEmail(email: string) {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
      return res.rows[0] ? {
        id: res.rows[0].id,
        email: res.rows[0].email,
        username: res.rows[0].username,
        firstName: res.rows[0].first_name,
        lastName: res.rows[0].last_name,
        phone: res.rows[0].phone,
        country: res.rows[0].country,
        passwordHash: res.rows[0].password_hash,
        status: res.rows[0].status,
        role: res.rows[0].role,
        kyc: res.rows[0].kyc,
        signupDate: res.rows[0].signup_date,
        forcePasswordChange: res.rows[0].force_password_change
      } : null;
    },
    async (db) => {
      const u = db.users.find((x: any) => x.email.toLowerCase() === email.toLowerCase());
      return u ? { ...u } : null;
    }
  );
}

export async function getUserById(id: string) {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM users WHERE id = $1', [id]);
      return res.rows[0] ? {
        id: res.rows[0].id,
        email: res.rows[0].email,
        username: res.rows[0].username,
        firstName: res.rows[0].first_name,
        lastName: res.rows[0].last_name,
        phone: res.rows[0].phone,
        country: res.rows[0].country,
        passwordHash: res.rows[0].password_hash,
        status: res.rows[0].status,
        role: res.rows[0].role,
        kyc: res.rows[0].kyc,
        signupDate: res.rows[0].signup_date,
        forcePasswordChange: res.rows[0].force_password_change
      } : null;
    },
    async (db) => {
      const u = db.users.find((x: any) => x.id === id);
      return u ? { ...u } : null;
    }
  );
}

export async function createUser(user: any) {
  return await runDb(
    async (client) => {
      await client.query(
        `INSERT INTO users (id, email, username, first_name, last_name, phone, country, password_hash, status, role, kyc, signup_date, force_password_change)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [user.id, user.email, user.username || null, user.firstName || null, user.lastName || null, user.phone || null, user.country || null, user.passwordHash, user.status || 'ACTIVE', user.role || 'USER', user.kyc || 'PENDING', user.signupDate, user.forcePasswordChange || false]
      );
      return user;
    },
    async (db) => {
      db.users.push({ ...user });
      return user;
    },
    true
  );
}

export async function updateUser(id: string, updates: any) {
  return await runDb(
    async (client) => {
      const setParts: string[] = [];
      const values: any[] = [];
      let idx = 1;
      
      const mapping: Record<string, string> = {
        email: 'email',
        username: 'username',
        firstName: 'first_name',
        lastName: 'last_name',
        phone: 'phone',
        country: 'country',
        passwordHash: 'password_hash',
        status: 'status',
        role: 'role',
        kyc: 'kyc',
        forcePasswordChange: 'force_password_change'
      };

      for (const [key, val] of Object.entries(updates)) {
        if (mapping[key]) {
          setParts.push(`${mapping[key]} = $${idx}`);
          values.push(val);
          idx++;
        }
      }

      if (setParts.length === 0) return null;

      values.push(id);
      await client.query(
        `UPDATE users SET ${setParts.join(', ')}, updated_at = NOW() WHERE id = $${idx}`,
        values
      );
      return true;
    },
    async (db) => {
      const idx = db.users.findIndex((x: any) => x.id === id);
      if (idx !== -1) {
        db.users[idx] = { ...db.users[idx], ...updates };
        return true;
      }
      return false;
    },
    true
  );
}

export async function getAllUsers() {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM users ORDER BY created_at DESC');
      return res.rows.map((row: any) => ({
        id: row.id,
        email: row.email,
        username: row.username,
        firstName: row.first_name,
        lastName: row.last_name,
        phone: row.phone,
        country: row.country,
        status: row.status,
        role: row.role,
        kyc: row.kyc,
        signupDate: row.signup_date
      }));
    },
    async (db) => {
      return db.users.map((u: any) => ({ ...u, passwordHash: undefined }));
    }
  );
}

// --- Session CRUD ---
export async function createSession(session: any) {
  return await runDb(
    async (client) => {
      await client.query(
        `INSERT INTO user_sessions (id, user_id, token, browser, device, ip, location, expires_at, remember_token)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [session.id, session.userId, session.token, session.browser, session.device, session.ip, session.location, new Date(session.expiresAt), session.rememberToken || null]
      );
      return session;
    },
    async (db) => {
      db.user_sessions.push({ ...session });
      return session;
    },
    true
  );
}

export async function getSessionByToken(token: string) {
  return await runDb(
    async (client) => {
      const res = await client.query(
        `SELECT s.*, u.email, u.role, u.username, u.status as user_status 
         FROM user_sessions s 
         JOIN users u ON s.user_id = u.id 
         WHERE s.token = $1`,
        [token]
      );
      return res.rows[0] ? {
        id: res.rows[0].id,
        userId: res.rows[0].user_id,
        token: res.rows[0].token,
        browser: res.rows[0].browser,
        device: res.rows[0].device,
        ip: res.rows[0].ip,
        location: res.rows[0].location,
        lastActive: res.rows[0].last_active,
        createdAt: res.rows[0].created_at,
        expiresAt: res.rows[0].expires_at,
        rememberToken: res.rows[0].remember_token,
        user: {
          id: res.rows[0].user_id,
          email: res.rows[0].email,
          role: res.rows[0].role,
          username: res.rows[0].username,
          status: res.rows[0].user_status
        }
      } : null;
    },
    async (db) => {
      let s = db.user_sessions.find((x: any) => x.token === token);
      let userId = s?.userId;

      if (!s) {
        try {
          const decoded = verifyToken(token);
          if (decoded && decoded.userId) {
            userId = decoded.userId;
            s = {
              id: 'sess_fallback',
              userId: decoded.userId,
              token,
              browser: 'Vercel Fallback',
              device: 'Desktop',
              ip: '127.0.0.1',
              location: 'IN',
              lastActive: new Date().toISOString(),
              createdAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
              rememberToken: null
            };
          }
        } catch (e) {
          // ignore
        }
      }

      if (!s || !userId) return null;
      const u = db.users.find((x: any) => x.id === userId);
      return u ? {
        ...s,
        user: {
          id: u.id,
          email: u.email,
          role: u.role,
          username: u.username,
          status: u.status
        }
      } : null;
    }
  );
}

export async function deleteSessionByToken(token: string) {
  return await runDb(
    async (client) => {
      await client.query('DELETE FROM user_sessions WHERE token = $1', [token]);
      return true;
    },
    async (db) => {
      db.user_sessions = db.user_sessions.filter((x: any) => x.token !== token);
      return true;
    },
    true
  );
}

export async function updateSessionLastActive(token: string) {
  return await runDb(
    async (client) => {
      await client.query('UPDATE user_sessions SET last_active = NOW() WHERE token = $1', [token]);
      return true;
    },
    async (db) => {
      const s = db.user_sessions.find((x: any) => x.token === token);
      if (s) {
        s.lastActive = new Date().toISOString();
        return true;
      }
      return false;
    },
    true
  );
}

// --- Subscription Plans CRUD ---
export async function getPlans() {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM subscription_plans');
      return res.rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        priceMonthly: parseFloat(row.price_monthly),
        priceYearly: parseFloat(row.price_yearly),
        features: typeof row.features === 'string' ? JSON.parse(row.features) : row.features || [],
        trialDays: row.trial_days,
        limitTrades: row.limit_trades,
        limitImports: row.limit_imports,
        isPopular: row.is_popular,
        isRecommended: row.is_recommended
      }));
    },
    async (db) => {
      return db.subscription_plans;
    }
  );
}

export async function getPlanById(id: string) {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM subscription_plans WHERE id = $1', [id]);
      return res.rows[0] ? {
        id: res.rows[0].id,
        name: res.rows[0].name,
        priceMonthly: parseFloat(res.rows[0].price_monthly),
        priceYearly: parseFloat(res.rows[0].price_yearly),
        features: typeof res.rows[0].features === 'string' ? JSON.parse(res.rows[0].features) : res.rows[0].features || [],
        trialDays: res.rows[0].trial_days,
        limitTrades: res.rows[0].limit_trades,
        limitImports: res.rows[0].limit_imports,
        isPopular: res.rows[0].is_popular,
        isRecommended: res.rows[0].is_recommended
      } : null;
    },
    async (db) => {
      return db.subscription_plans.find((x: any) => x.id === id) || null;
    }
  );
}

// --- Subscription Mapping CRUD ---
export async function getSubscriptionByUserId(userId: string) {
  return await runDb(
    async (client) => {
      const res = await client.query(
        `SELECT s.*, p.name as plan_name, p.features, p.price_monthly, p.limit_trades, p.limit_imports
         FROM subscriptions s
         JOIN subscription_plans p ON s.plan_id = p.id
         WHERE s.user_id = $1
         ORDER BY s.created_at DESC
         LIMIT 1`,
        [userId]
      );
      return res.rows[0] ? {
        id: res.rows[0].id,
        userId: res.rows[0].user_id,
        planId: res.rows[0].plan_id,
        status: res.rows[0].status,
        trialStart: res.rows[0].trial_start,
        trialEnd: res.rows[0].trial_end,
        periodStart: res.rows[0].period_start,
        periodEnd: res.rows[0].period_end,
        createdAt: res.rows[0].created_at,
        plan: {
          id: res.rows[0].plan_id,
          name: res.rows[0].plan_name,
          priceMonthly: parseFloat(res.rows[0].price_monthly),
          features: typeof res.rows[0].features === 'string' ? JSON.parse(res.rows[0].features) : res.rows[0].features || [],
          limitTrades: res.rows[0].limit_trades,
          limitImports: res.rows[0].limit_imports
        }
      } : {
        // Fallback default
        id: 'free_sub',
        userId,
        planId: 'free',
        status: 'ACTIVE',
        periodStart: new Date(),
        periodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        plan: DEFAULT_PLANS.find(p => p.id === 'free')
      };
    },
    async (db) => {
      const s = db.subscriptions
        .filter((x: any) => x.userId === userId)
        .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())[0];
      
      const plan = db.subscription_plans.find((p: any) => p.id === (s?.planId || 'free'));
      return {
        id: s?.id || 'free_sub',
        userId,
        planId: s?.planId || 'free',
        status: s?.status || 'ACTIVE',
        trialStart: s?.trialStart,
        trialEnd: s?.trialEnd,
        periodStart: s?.periodStart || new Date().toISOString(),
        periodEnd: s?.periodEnd || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        plan
      };
    }
  );
}

export async function getAllSubscriptions() {
  return await runDb(
    async (client) => {
      const res = await client.query(
        `SELECT s.*, p.name as plan_name, u.email as user_email
         FROM subscriptions s
         JOIN subscription_plans p ON s.plan_id = p.id
         JOIN users u ON s.user_id = u.id
         ORDER BY s.created_at DESC`
      );
      return res.rows.map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        userEmail: row.user_email,
        planId: row.plan_id,
        planName: row.plan_name,
        status: row.status,
        trialStart: row.trial_start,
        trialEnd: row.trial_end,
        periodStart: row.period_start,
        periodEnd: row.period_end,
        createdAt: row.created_at
      }));
    },
    async (db) => {
      return db.subscriptions.map((s: any) => {
        const u = db.users.find((x: any) => x.id === s.userId);
        const p = db.subscription_plans.find((x: any) => x.id === s.planId);
        return {
          ...s,
          userEmail: u?.email || 'unknown@zellaos.local',
          planName: p?.name || 'Unknown Plan'
        };
      });
    }
  );
}

export async function createSubscription(sub: any) {
  return await runDb(
    async (client) => {
      await client.query(
        `INSERT INTO subscriptions (id, user_id, plan_id, status, trial_start, trial_end, period_start, period_end)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [sub.id, sub.userId, sub.planId, sub.status, sub.trialStart ? new Date(sub.trialStart) : null, sub.trialEnd ? new Date(sub.trialEnd) : null, new Date(sub.periodStart), new Date(sub.periodEnd)]
      );
      return sub;
    },
    async (db) => {
      db.subscriptions.push({ ...sub, createdAt: new Date().toISOString() });
      return sub;
    },
    true
  );
}

export async function updateSubscription(id: string, updates: any) {
  return await runDb(
    async (client) => {
      const setParts: string[] = [];
      const values: any[] = [];
      let idx = 1;
      
      const mapping: Record<string, string> = {
        planId: 'plan_id',
        status: 'status',
        trialStart: 'trial_start',
        trialEnd: 'trial_end',
        periodStart: 'period_start',
        periodEnd: 'period_end'
      };

      for (const [key, val] of Object.entries(updates)) {
        if (mapping[key]) {
          setParts.push(`${mapping[key]} = $${idx}`);
          values.push(val === null ? null : (key.toLowerCase().includes('date') || key.toLowerCase().includes('end') || key.toLowerCase().includes('start') ? new Date(val as any) : val));
          idx++;
        }
      }

      if (setParts.length === 0) return null;

      values.push(id);
      await client.query(
        `UPDATE subscriptions SET ${setParts.join(', ')} WHERE id = $${idx}`,
        values
      );
      return true;
    },
    async (db) => {
      const idx = db.subscriptions.findIndex((x: any) => x.id === id);
      if (idx !== -1) {
        db.subscriptions[idx] = { ...db.subscriptions[idx], ...updates };
        return true;
      }
      return false;
    },
    true
  );
}

// --- Coupon CRUD ---
export async function getCoupons() {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM coupons ORDER BY code ASC');
      return res.rows.map((row: any) => ({
        id: row.id,
        code: row.code,
        percentage: parseFloat(row.percentage || 0),
        flat: parseFloat(row.flat || 0),
        expiry: row.expiry,
        usageLimit: row.usage_limit,
        timesUsed: row.times_used,
        minPurchase: parseFloat(row.min_purchase || 0),
        status: row.status,
        firstTimeOnly: row.first_time_only
      }));
    },
    async (db) => {
      return db.coupons;
    }
  );
}

export async function getCouponByCode(code: string) {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM coupons WHERE UPPER(code) = UPPER($1)', [code]);
      return res.rows[0] ? {
        id: res.rows[0].id,
        code: res.rows[0].code,
        percentage: parseFloat(res.rows[0].percentage || 0),
        flat: parseFloat(res.rows[0].flat || 0),
        expiry: res.rows[0].expiry,
        usageLimit: res.rows[0].usage_limit,
        timesUsed: res.rows[0].times_used,
        minPurchase: parseFloat(res.rows[0].min_purchase || 0),
        status: res.rows[0].status,
        firstTimeOnly: res.rows[0].first_time_only
      } : null;
    },
    async (db) => {
      return db.coupons.find((x: any) => x.code.toUpperCase() === code.toUpperCase()) || null;
    }
  );
}

export async function createCoupon(coupon: any) {
  return await runDb(
    async (client) => {
      await client.query(
        `INSERT INTO coupons (id, code, percentage, flat, expiry, usage_limit, times_used, min_purchase, status, first_time_only)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [coupon.id, coupon.code.toUpperCase(), coupon.percentage || 0, coupon.flat || 0, coupon.expiry ? new Date(coupon.expiry) : null, coupon.usageLimit || 100, coupon.timesUsed || 0, coupon.minPurchase || 0, coupon.status || 'ACTIVE', coupon.firstTimeOnly || false]
      );
      return coupon;
    },
    async (db) => {
      db.coupons.push({ ...coupon, code: coupon.code.toUpperCase() });
      return coupon;
    },
    true
  );
}

export async function updateCoupon(id: string, updates: any) {
  return await runDb(
    async (client) => {
      const setParts: string[] = [];
      const values: any[] = [];
      let idx = 1;
      
      const mapping: Record<string, string> = {
        code: 'code',
        percentage: 'percentage',
        flat: 'flat',
        expiry: 'expiry',
        usageLimit: 'usage_limit',
        timesUsed: 'times_used',
        minPurchase: 'min_purchase',
        status: 'status',
        firstTimeOnly: 'first_time_only'
      };

      for (const [key, val] of Object.entries(updates)) {
        if (mapping[key] !== undefined) {
          setParts.push(`${mapping[key]} = $${idx}`);
          values.push(key === 'expiry' && val ? new Date(val as any) : val);
          idx++;
        }
      }

      if (setParts.length === 0) return null;

      values.push(id);
      await client.query(`UPDATE coupons SET ${setParts.join(', ')} WHERE id = $${idx}`, values);
      return true;
    },
    async (db) => {
      const idx = db.coupons.findIndex((x: any) => x.id === id);
      if (idx !== -1) {
        db.coupons[idx] = { ...db.coupons[idx], ...updates };
        return true;
      }
      return false;
    },
    true
  );
}

export async function deleteCoupon(id: string) {
  return await runDb(
    async (client) => {
      await client.query('DELETE FROM coupons WHERE id = $1', [id]);
      return true;
    },
    async (db) => {
      db.coupons = db.coupons.filter((x: any) => x.id !== id);
      return true;
    },
    true
  );
}

// --- Ticket & Support CRUD ---
export async function getTicketsByUserId(userId: string) {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_time DESC', [userId]);
      return res.rows.map((row: any) => ({
        id: row.id,
        ticketId: row.ticket_id,
        userId: row.user_id,
        subject: row.subject,
        category: row.category,
        priority: row.priority,
        description: row.description,
        status: row.status,
        browserDetails: row.browser_details,
        assignedAgent: row.assigned_agent,
        notes: row.notes,
        aiSummary: row.ai_summary,
        createdTime: row.created_time,
        updatedTime: row.updated_time
      }));
    },
    async (db) => {
      return db.support_tickets.filter((x: any) => x.userId === userId);
    }
  );
}

export async function getAllTickets() {
  return await runDb(
    async (client) => {
      const res = await client.query(
        `SELECT t.*, u.email as user_email
         FROM support_tickets t
         JOIN users u ON t.user_id = u.id
         ORDER BY t.created_time DESC`
      );
      return res.rows.map((row: any) => ({
        id: row.id,
        ticketId: row.ticket_id,
        userId: row.user_id,
        userEmail: row.user_email,
        subject: row.subject,
        category: row.category,
        priority: row.priority,
        description: row.description,
        status: row.status,
        browserDetails: row.browser_details,
        assignedAgent: row.assigned_agent,
        notes: row.notes,
        aiSummary: row.ai_summary,
        createdTime: row.created_time,
        updatedTime: row.updated_time
      }));
    },
    async (db) => {
      return db.support_tickets.map((t: any) => {
        const u = db.users.find((x: any) => x.id === t.userId);
        return {
          ...t,
          userEmail: u?.email || 'unknown@zellaos.local'
        };
      });
    }
  );
}

export async function getTicketById(id: string) {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM support_tickets WHERE id = $1 OR ticket_id = $1', [id]);
      return res.rows[0] ? {
        id: res.rows[0].id,
        ticketId: res.rows[0].ticket_id,
        userId: res.rows[0].user_id,
        subject: res.rows[0].subject,
        category: res.rows[0].category,
        priority: res.rows[0].priority,
        description: res.rows[0].description,
        status: res.rows[0].status,
        browserDetails: res.rows[0].browser_details,
        assignedAgent: res.rows[0].assigned_agent,
        notes: res.rows[0].notes,
        aiSummary: res.rows[0].ai_summary,
        createdTime: res.rows[0].created_time,
        updatedTime: res.rows[0].updated_time
      } : null;
    },
    async (db) => {
      return db.support_tickets.find((x: any) => x.id === id || x.ticketId === id) || null;
    }
  );
}

export async function createTicket(ticket: any) {
  return await runDb(
    async (client) => {
      await client.query(
        `INSERT INTO support_tickets (id, ticket_id, user_id, subject, category, priority, description, status, browser_details, assigned_agent, notes, ai_summary)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [ticket.id, ticket.ticketId, ticket.userId, ticket.subject, ticket.category, ticket.priority, ticket.description, ticket.status || 'OPEN', ticket.browserDetails || null, ticket.assignedAgent || null, ticket.notes || null, ticket.aiSummary || null]
      );
      return ticket;
    },
    async (db) => {
      db.support_tickets.push({ ...ticket, createdTime: new Date().toISOString(), updatedTime: new Date().toISOString() });
      return ticket;
    },
    true
  );
}

export async function updateTicket(id: string, updates: any) {
  return await runDb(
    async (client) => {
      const setParts: string[] = [];
      const values: any[] = [];
      let idx = 1;
      
      const mapping: Record<string, string> = {
        status: 'status',
        assignedAgent: 'assigned_agent',
        notes: 'notes',
        aiSummary: 'ai_summary'
      };

      for (const [key, val] of Object.entries(updates)) {
        if (mapping[key]) {
          setParts.push(`${mapping[key]} = $${idx}`);
          values.push(val);
          idx++;
        }
      }

      if (setParts.length === 0) return null;

      values.push(id);
      await client.query(
        `UPDATE support_tickets SET ${setParts.join(', ')}, updated_time = NOW() WHERE id = $${idx} OR ticket_id = $${idx}`,
        values
      );
      return true;
    },
    async (db) => {
      const idx = db.support_tickets.findIndex((x: any) => x.id === id || x.ticketId === id);
      if (idx !== -1) {
        db.support_tickets[idx] = { ...db.support_tickets[idx], ...updates, updatedTime: new Date().toISOString() };
        return true;
      }
      return false;
    },
    true
  );
}

// --- Messages CRUD ---
export async function getTicketMessages(ticketId: string) {
  return await runDb(
    async (client) => {
      // Resolve ID first
      const ticketRes = await client.query('SELECT id FROM support_tickets WHERE id = $1 OR ticket_id = $1', [ticketId]);
      if (ticketRes.rows.length === 0) return [];
      const realId = ticketRes.rows[0].id;

      const res = await client.query(
        'SELECT * FROM support_messages WHERE ticket_id = $1 ORDER BY timestamp ASC', 
        [realId]
      );
      return res.rows.map((row: any) => ({
        id: row.id,
        ticketId: row.ticket_id,
        senderId: row.sender_id,
        senderType: row.sender_type,
        senderName: row.sender_name,
        messageText: row.message_text,
        timestamp: row.timestamp,
        attachmentUrl: row.attachment_url
      }));
    },
    async (db) => {
      const ticket = db.support_tickets.find((x: any) => x.id === ticketId || x.ticketId === ticketId);
      if (!ticket) return [];
      return db.support_messages.filter((x: any) => x.ticketId === ticket.id);
    }
  );
}

export async function createTicketMessage(message: any) {
  return await runDb(
    async (client) => {
      // Resolve ID first
      const ticketRes = await client.query('SELECT id FROM support_tickets WHERE id = $1 OR ticket_id = $1', [message.ticketId]);
      if (ticketRes.rows.length === 0) throw new Error('Ticket not found');
      const realId = ticketRes.rows[0].id;

      await client.query(
        `INSERT INTO support_messages (id, ticket_id, sender_id, sender_type, sender_name, message_text, attachment_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [message.id, realId, message.senderId, message.senderType, message.senderName, message.messageText, message.attachmentUrl || null]
      );
      return message;
    },
    async (db) => {
      const ticket = db.support_tickets.find((x: any) => x.id === message.ticketId || x.ticketId === message.ticketId);
      if (!ticket) throw new Error('Ticket not found');
      const newMsg = { ...message, ticketId: ticket.id, timestamp: new Date().toISOString() };
      db.support_messages.push(newMsg);
      return newMsg;
    },
    true
  );
}

// --- Agents CRUD ---
export async function getAgents() {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM agents');
      return res.rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        status: row.status,
        concurrentChats: row.concurrent_chats,
        workingHours: row.working_hours,
        department: row.department,
        skills: row.skills || []
      }));
    },
    async (db) => {
      return db.agents;
    }
  );
}

export async function updateAgentStatus(id: string, status: string) {
  return await runDb(
    async (client) => {
      await client.query('UPDATE agents SET status = $1 WHERE id = $2', [status, id]);
      return true;
    },
    async (db) => {
      const agent = db.agents.find((x: any) => x.id === id);
      if (agent) {
        agent.status = status;
        return true;
      }
      return false;
    },
    true
  );
}

// --- Audit Log CRUD ---
export async function createAuditLog(log: any) {
  return await runDb(
    async (client) => {
      await client.query(
        `INSERT INTO audit_logs (id, user_id, admin, action, target, ip, location, details, before_val, after_val)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [log.id, log.userId || null, log.admin, log.action, log.target, log.ip || null, log.location || null, log.details || null, log.beforeVal || null, log.afterVal || null]
      );
      return log;
    },
    async (db) => {
      db.audit_logs.push({ ...log, date: new Date().toISOString() });
      return log;
    },
    true
  );
}

export async function getAuditLogs() {
  return await runDb(
    async (client) => {
      const res = await client.query('SELECT * FROM audit_logs ORDER BY date DESC LIMIT 200');
      return res.rows.map((row: any) => ({
        id: row.id,
        userId: row.user_id,
        admin: row.admin,
        action: row.action,
        target: row.target,
        date: row.date,
        ip: row.ip,
        location: row.location,
        details: row.details,
        beforeVal: row.before_val,
        afterVal: row.after_val
      }));
    },
    async (db) => {
      return [...db.audit_logs].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 200);
    }
  );
}
