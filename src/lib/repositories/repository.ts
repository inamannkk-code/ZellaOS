import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// Define the Database state interfaces to support both JSON and Prisma
export interface ZellaRepository {
  // User & Broker Accounts
  getBrokerAccount(brokerUserId: string): Promise<any | null>;
  saveBrokerAccount(data: any): Promise<any>;
  updateBrokerAccountSync(id: string, syncStatus: string, lastSync: Date): Promise<void>;
  
  // Trades & Orders
  upsertOrders(orders: any[]): Promise<void>;
  upsertTrades(trades: any[]): Promise<void>;
  
  // Positions & Holdings
  updatePositions(brokerAccountId: string, positions: any[]): Promise<void>;
  updateHoldings(brokerAccountId: string, holdings: any[]): Promise<void>;
  
  // PnL logs
  saveDailyPnLs(brokerAccountId: string, dailyPnLs: any[]): Promise<void>;
  saveMonthlyPnLs(brokerAccountId: string, monthlyPnLs: any[]): Promise<void>;
  
  // Caching
  getDashboardCache(brokerAccountId: string): Promise<any | null>;
  saveDashboardCache(brokerAccountId: string, data: any): Promise<void>;
  getAnalyticsCache(brokerAccountId: string): Promise<any | null>;
  saveAnalyticsCache(brokerAccountId: string, key: string, value: any): Promise<void>;
  
  // Sync history and logs
  logSyncHistory(history: any): Promise<void>;
  logBrokerSync(log: any): Promise<void>;
  
  // Core store sync (for backward compatibility)
  getLegacyStoreData(): Promise<any | null>;
  saveLegacyStoreData(data: any): Promise<void>;
}

// Global Prisma Client instance
let prismaInstance: PrismaClient | null = null;
export function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient();
  }
  return prismaInstance;
}

// ----------------------------------------------------
// 1. PRISMA POSTGRESQL IMPLEMENTATION
// ----------------------------------------------------
class PrismaRepository implements ZellaRepository {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = getPrismaClient();
  }

  async getBrokerAccount(brokerUserId: string): Promise<any | null> {
    return this.prisma.brokerAccount.findUnique({
      where: { brokerUserId }
    });
  }

  async saveBrokerAccount(data: any): Promise<any> {
    return this.prisma.brokerAccount.upsert({
      where: { brokerUserId: data.brokerUserId },
      update: {
        accessToken: data.accessToken,
        expiry: data.expiry,
        connectionStatus: data.connectionStatus,
        syncStatus: data.syncStatus
      },
      create: {
        userId: data.userId || 'default-user-id', // Make sure a default user exists
        brokerName: data.brokerName,
        brokerUserId: data.brokerUserId,
        accessToken: data.accessToken,
        expiry: data.expiry,
        connectionStatus: data.connectionStatus,
        syncStatus: data.syncStatus
      }
    });
  }

  async updateBrokerAccountSync(id: string, syncStatus: string, lastSync: Date): Promise<void> {
    await this.prisma.brokerAccount.update({
      where: { id },
      data: { syncStatus, lastSync }
    });
  }

  async upsertOrders(orders: any[]): Promise<void> {
    for (const o of orders) {
      await this.prisma.order.upsert({
        where: { orderId: o.order_id },
        update: { status: o.status, price: o.price, quantity: o.quantity },
        create: {
          brokerAccountId: o.brokerAccountId,
          orderId: o.order_id,
          symbol: o.symbol,
          exchange: o.exchange,
          orderType: o.order_type,
          transactionType: o.transaction_type,
          quantity: o.quantity,
          price: o.price,
          status: o.status,
          orderTimestamp: new Date(o.order_timestamp)
        }
      });
    }
  }

  async upsertTrades(trades: any[]): Promise<void> {
    for (const t of trades) {
      await this.prisma.brokerTrade.upsert({
        where: { tradeId: t.trade_id },
        update: { price: t.price, quantity: t.quantity },
        create: {
          brokerAccountId: t.brokerAccountId,
          tradeId: t.trade_id,
          orderId: t.order_id,
          symbol: t.symbol,
          exchange: t.exchange,
          segment: t.segment,
          product: t.product,
          transactionType: t.transaction_type,
          quantity: t.quantity,
          price: t.price,
          tradeTimestamp: new Date(t.trade_timestamp),
          netAmount: t.quantity * t.price,
          charges: {
            create: {
              brokerage: t.brokerage || 0,
              stt: t.stt || 0,
              gst: t.gst || 0,
              exchangeCharges: t.exchange_charges || 0,
              sebiCharges: t.sebi_charges || 0,
              stampDuty: t.stamp_duty || 0,
              totalCharges: (t.brokerage || 0) + (t.stt || 0) + (t.gst || 0) + (t.exchange_charges || 0) + (t.sebi_charges || 0) + (t.stamp_duty || 0)
            }
          }
        }
      });
    }
  }

  async updatePositions(brokerAccountId: string, positions: any[]): Promise<void> {
    await this.prisma.position.deleteMany({ where: { brokerAccountId } });
    for (const p of positions) {
      await this.prisma.position.create({
        data: {
          brokerAccountId,
          symbol: p.symbol,
          quantity: p.quantity,
          averagePrice: p.average_price,
          currentPrice: p.current_price,
          unrealizedPnL: p.unrealized_pnl
        }
      });
    }
  }

  async updateHoldings(brokerAccountId: string, holdings: any[]): Promise<void> {
    await this.prisma.holding.deleteMany({ where: { brokerAccountId } });
    for (const h of holdings) {
      await this.prisma.holding.create({
        data: {
          brokerAccountId,
          symbol: h.symbol,
          isin: h.isin,
          quantity: h.quantity,
          averagePrice: h.average_price,
          currentPrice: h.current_price,
          marketValue: h.market_value,
          unrealizedPnL: h.unrealized_pnl
        }
      });
    }
  }

  async saveDailyPnLs(brokerAccountId: string, dailyPnLs: any[]): Promise<void> {
    await this.prisma.dailyPnL.deleteMany({ where: { brokerAccountId } });
    for (const d of dailyPnLs) {
      await this.prisma.dailyPnL.create({
        data: {
          brokerAccountId,
          date: new Date(d.date),
          realizedPnL: d.realizedPnL,
          unrealizedPnL: d.unrealizedPnL,
          netPnL: d.netPnL
        }
      });
    }
  }

  async saveMonthlyPnLs(brokerAccountId: string, monthlyPnLs: any[]): Promise<void> {
    await this.prisma.monthlyPnL.deleteMany({ where: { brokerAccountId } });
    for (const m of monthlyPnLs) {
      await this.prisma.monthlyPnL.create({
        data: {
          brokerAccountId,
          month: m.month,
          year: m.year,
          realizedPnL: m.realizedPnL,
          netPnL: m.netPnL
        }
      });
    }
  }

  async getDashboardCache(brokerAccountId: string): Promise<any | null> {
    const cache = await this.prisma.dashboardCache.findUnique({
      where: { brokerAccountId }
    });
    return cache ? cache.cacheData : null;
  }

  async saveDashboardCache(brokerAccountId: string, data: any): Promise<void> {
    await this.prisma.dashboardCache.upsert({
      where: { brokerAccountId },
      update: { cacheData: data, updatedAt: new Date() },
      create: { brokerAccountId, cacheData: data, updatedAt: new Date() }
    });
  }

  async getAnalyticsCache(brokerAccountId: string): Promise<any | null> {
    const items = await this.prisma.analyticsCache.findMany({
      where: { brokerAccountId }
    });
    const res: Record<string, any> = {};
    items.forEach(i => {
      res[i.key] = i.value;
    });
    return Object.keys(res).length > 0 ? res : null;
  }

  async saveAnalyticsCache(brokerAccountId: string, key: string, value: any): Promise<void> {
    const existing = await this.prisma.analyticsCache.findFirst({
      where: { brokerAccountId, key }
    });
    if (existing) {
      await this.prisma.analyticsCache.update({
        where: { id: existing.id },
        data: { value, calculatedAt: new Date() }
      });
    } else {
      await this.prisma.analyticsCache.create({
        data: { brokerAccountId, key, value }
      });
    }
  }

  async logSyncHistory(h: any): Promise<void> {
    await this.prisma.syncHistory.create({
      data: {
        brokerAccountId: h.brokerAccountId,
        syncType: h.syncType,
        status: h.status,
        recordCount: h.recordCount,
        startedAt: h.startedAt,
        completedAt: h.completedAt,
        error: h.error
      }
    });
  }

  async logBrokerSync(l: any): Promise<void> {
    await this.prisma.brokerSyncLog.create({
      data: {
        brokerAccountId: l.brokerAccountId,
        event: l.event,
        status: l.status,
        message: l.message
      }
    });
  }

  // Legacy sync backup
  async getLegacyStoreData(): Promise<any | null> {
    // Falls back to direct db select or schema mapping if needed
    return null;
  }

  async saveLegacyStoreData(data: any): Promise<void> {
    // Falls back to direct db save
  }
}

// ----------------------------------------------------
// 2. JSON FILE STORAGE FALLBACK IMPLEMENTATION
// ----------------------------------------------------
class JsonFileRepository implements ZellaRepository {
  private localDbPath: string;

  constructor() {
    this.localDbPath = path.join(process.cwd(), 'scratch', 'db_store.json');
  }

  private async readData(): Promise<any> {
    try {
      if (fs.existsSync(this.localDbPath)) {
        const dataStr = await fs.promises.readFile(this.localDbPath, 'utf-8');
        return JSON.parse(dataStr);
      }
    } catch (err) {
      console.error('Failed to read JSON DB fallback:', err);
    }
    return {};
  }

  private async writeData(data: any): Promise<void> {
    try {
      const dir = path.dirname(this.localDbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      await fs.promises.writeFile(this.localDbPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write JSON DB fallback:', err);
    }
  }

  async getBrokerAccount(brokerUserId: string): Promise<any | null> {
    const db = await this.readData();
    const accounts = db.brokerAccounts || [];
    return accounts.find((a: any) => a.brokerUserId === brokerUserId) || null;
  }

  async saveBrokerAccount(data: any): Promise<any> {
    const db = await this.readData();
    if (!db.brokerAccounts) db.brokerAccounts = [];
    
    let existing = db.brokerAccounts.find((a: any) => a.brokerUserId === data.brokerUserId);
    if (existing) {
      Object.assign(existing, data);
    } else {
      existing = { id: `acc_${Date.now()}`, ...data };
      db.brokerAccounts.push(existing);
    }
    await this.writeData(db);
    return existing;
  }

  async updateBrokerAccountSync(id: string, syncStatus: string, lastSync: Date): Promise<void> {
    const db = await this.readData();
    const accounts = db.brokerAccounts || [];
    const account = accounts.find((a: any) => a.id === id);
    if (account) {
      account.syncStatus = syncStatus;
      account.lastSync = lastSync.toISOString();
    }
    await this.writeData(db);
  }

  async upsertOrders(orders: any[]): Promise<void> {
    const db = await this.readData();
    if (!db.orders) db.orders = [];
    orders.forEach(o => {
      const idx = db.orders.findIndex((item: any) => item.orderId === o.order_id);
      if (idx !== -1) {
        db.orders[idx] = { ...db.orders[idx], ...o };
      } else {
        db.orders.push({ id: `o_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`, ...o });
      }
    });
    await this.writeData(db);
  }

  async upsertTrades(trades: any[]): Promise<void> {
    const db = await this.readData();
    if (!db.trades) db.trades = [];
    trades.forEach(t => {
      const idx = db.trades.findIndex((item: any) => item.tradeId === t.trade_id);
      if (idx !== -1) {
        db.trades[idx] = { ...db.trades[idx], ...t };
      } else {
        db.trades.push({ id: `t_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`, ...t });
      }
    });
    await this.writeData(db);
  }

  async updatePositions(brokerAccountId: string, positions: any[]): Promise<void> {
    const db = await this.readData();
    if (!db.positions) db.positions = [];
    db.positions = db.positions.filter((p: any) => p.brokerAccountId !== brokerAccountId);
    positions.forEach(p => {
      db.positions.push({ id: `pos_${Date.now()}_${Math.random()}`, brokerAccountId, ...p });
    });
    await this.writeData(db);
  }

  async updateHoldings(brokerAccountId: string, holdings: any[]): Promise<void> {
    const db = await this.readData();
    if (!db.holdings) db.holdings = [];
    db.holdings = db.holdings.filter((h: any) => h.brokerAccountId !== brokerAccountId);
    holdings.forEach(h => {
      db.holdings.push({ id: `h_${Date.now()}_${Math.random()}`, brokerAccountId, ...h });
    });
    await this.writeData(db);
  }

  async saveDailyPnLs(brokerAccountId: string, dailyPnLs: any[]): Promise<void> {
    const db = await this.readData();
    if (!db.dailyPnLs) db.dailyPnLs = [];
    db.dailyPnLs = db.dailyPnLs.filter((d: any) => d.brokerAccountId !== brokerAccountId);
    dailyPnLs.forEach(d => {
      db.dailyPnLs.push({ id: `dp_${Date.now()}_${Math.random()}`, brokerAccountId, ...d });
    });
    await this.writeData(db);
  }

  async saveMonthlyPnLs(brokerAccountId: string, monthlyPnLs: any[]): Promise<void> {
    const db = await this.readData();
    if (!db.monthlyPnLs) db.monthlyPnLs = [];
    db.monthlyPnLs = db.monthlyPnLs.filter((m: any) => m.brokerAccountId !== brokerAccountId);
    monthlyPnLs.forEach(m => {
      db.monthlyPnLs.push({ id: `mp_${Date.now()}_${Math.random()}`, brokerAccountId, ...m });
    });
    await this.writeData(db);
  }

  async getDashboardCache(brokerAccountId: string): Promise<any | null> {
    const db = await this.readData();
    const caches = db.dashboardCaches || [];
    const cache = caches.find((c: any) => c.brokerAccountId === brokerAccountId);
    return cache ? cache.cacheData : null;
  }

  async saveDashboardCache(brokerAccountId: string, data: any): Promise<void> {
    const db = await this.readData();
    if (!db.dashboardCaches) db.dashboardCaches = [];
    const idx = db.dashboardCaches.findIndex((c: any) => c.brokerAccountId === brokerAccountId);
    if (idx !== -1) {
      db.dashboardCaches[idx].cacheData = data;
      db.dashboardCaches[idx].updatedAt = new Date().toISOString();
    } else {
      db.dashboardCaches.push({
        id: `dc_${Date.now()}`,
        brokerAccountId,
        cacheData: data,
        updatedAt: new Date().toISOString()
      });
    }
    await this.writeData(db);
  }

  async getAnalyticsCache(brokerAccountId: string): Promise<any | null> {
    const db = await this.readData();
    const items = db.analyticsCaches || [];
    const res: Record<string, any> = {};
    items.filter((i: any) => i.brokerAccountId === brokerAccountId).forEach((i: any) => {
      res[i.key] = i.value;
    });
    return Object.keys(res).length > 0 ? res : null;
  }

  async saveAnalyticsCache(brokerAccountId: string, key: string, value: any): Promise<void> {
    const db = await this.readData();
    if (!db.analyticsCaches) db.analyticsCaches = [];
    const idx = db.analyticsCaches.findIndex((i: any) => i.brokerAccountId === brokerAccountId && i.key === key);
    if (idx !== -1) {
      db.analyticsCaches[idx].value = value;
      db.analyticsCaches[idx].calculatedAt = new Date().toISOString();
    } else {
      db.analyticsCaches.push({
        id: `ac_${Date.now()}_${Math.random()}`,
        brokerAccountId,
        key,
        value,
        calculatedAt: new Date().toISOString()
      });
    }
    await this.writeData(db);
  }

  async logSyncHistory(h: any): Promise<void> {
    const db = await this.readData();
    if (!db.syncHistories) db.syncHistories = [];
    db.syncHistories.push({ id: `sh_${Date.now()}`, ...h });
    await this.writeData(db);
  }

  async logBrokerSync(l: any): Promise<void> {
    const db = await this.readData();
    if (!db.syncLogs) db.syncLogs = [];
    db.syncLogs.push({ id: `sl_${Date.now()}`, ...l });
    await this.writeData(db);
  }

  async getLegacyStoreData(): Promise<any | null> {
    const db = await this.readData();
    return db.legacyStore || null;
  }

  async saveLegacyStoreData(data: any): Promise<void> {
    const db = await this.readData();
    db.legacyStore = data;
    await this.writeData(db);
  }
}

// ----------------------------------------------------
// 3. REPOSITORY FACTORY
// ----------------------------------------------------
let repositoryInstance: ZellaRepository | null = null;

export function getRepository(): ZellaRepository {
  if (!repositoryInstance) {
    const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (connectionString) {
      console.log('ZellaOS Repository: Using Prisma Postgres implementation.');
      repositoryInstance = new PrismaRepository();
    } else {
      console.log('ZellaOS Repository: Using local JSON file fallback storage.');
      repositoryInstance = new JsonFileRepository();
    }
  }
  return repositoryInstance;
}
