import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { syncService } from '../broker/syncService';
import { getRepository } from '../repositories/repository';

let syncQueue: Queue | null = null;
let syncWorker: Worker | null = null;
let redisConnection: IORedis | null = null;
let inMemoryQueue: string[] = [];
let isProcessingInMemory = false;

// Initialize Redis and BullMQ if possible, otherwise fall back to in-memory
export function initQueueSystem() {
  const redisUrl = process.env.REDIS_URL;
  const isVercel = process.env.VERCEL === '1';

  if (redisUrl) {
    try {
      console.log('Sync Queue: Initializing BullMQ with Redis connection:', redisUrl);
      redisConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

      syncQueue = new Queue('BrokerSyncQueue', { connection: redisConnection as any });

      syncWorker = new Worker(
        'BrokerSyncQueue',
        async (job: Job) => {
          const { brokerAccountId } = job.data;
          console.log(`Sync Worker (BullMQ): Processing sync job for ${brokerAccountId}...`);
          await syncService.runSync(brokerAccountId);
        },
        { connection: redisConnection as any }
      );

      syncWorker.on('completed', (job) => {
        console.log(`Sync Worker (BullMQ): Job ${job.id} completed successfully.`);
      });

      syncWorker.on('failed', (job, err) => {
        console.error(`Sync Worker (BullMQ): Job ${job?.id} failed:`, err);
      });
      return;
    } catch (err) {
      console.warn('Sync Queue: Failed to connect to Redis. Falling back to in-memory processing queue:', err);
    }
  }

  // Local/Offline Mode Fallback Queue
  console.log('Sync Queue: Running in offline in-memory queue fallback mode.');
  if (!isVercel) {
    startInMemoryWorker();
  }
}

// Process in-memory queue sequentially
async function startInMemoryWorker() {
  if (isProcessingInMemory) return;
  isProcessingInMemory = true;

  while (true) {
    if (inMemoryQueue.length > 0) {
      const brokerAccountId = inMemoryQueue.shift();
      if (brokerAccountId) {
        try {
          console.log(`Sync Worker (InMemory): Processing sync for ${brokerAccountId}...`);
          await syncService.runSync(brokerAccountId);
        } catch (err) {
          console.error(`Sync Worker (InMemory): Sync failed for ${brokerAccountId}:`, err);
        }
      }
    }
    // Check queue every 2 seconds
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

// Dispatch sync job to queue
export async function dispatchSyncJob(brokerAccountId: string) {
  const isVercel = process.env.VERCEL === '1';
  if (syncQueue) {
    await syncQueue.add(`sync_${brokerAccountId}`, { brokerAccountId }, {
      removeOnComplete: true,
      removeOnFail: true
    });
    console.log(`Sync Queue (BullMQ): Dispatched job for ${brokerAccountId}.`);
  } else {
    if (isVercel) {
      console.log(`Sync Queue (Vercel Inline): Running sync inline for ${brokerAccountId}.`);
      syncService.runSync(brokerAccountId).catch(err => {
        console.error(`Sync Queue (Vercel Inline): Sync failed for ${brokerAccountId}:`, err);
      });
    } else {
      if (!inMemoryQueue.includes(brokerAccountId)) {
        inMemoryQueue.push(brokerAccountId);
        console.log(`Sync Queue (InMemory): Dispatched job for ${brokerAccountId}.`);
      }
    }
  }
}

// Scheduler: Synchronize all active accounts every 5 minutes
let schedulerInterval: NodeJS.Timeout | null = null;

export function startSyncScheduler() {
  const isVercel = process.env.VERCEL === '1';
  if (isVercel) {
    return;
  }

  if (schedulerInterval) return;

  console.log('Sync Scheduler: Starting background synchronization loop (runs every 5 minutes).');
  
  // Run once immediately on startup
  triggerAllAccountsSync();

  // Run every 5 minutes
  schedulerInterval = setInterval(() => {
    console.log('Sync Scheduler: Triggering periodic background synchronization...');
    triggerAllAccountsSync();
  }, 5 * 60 * 1000);
}

async function triggerAllAccountsSync() {
  try {
    const db = getRepository();
    const data = await db.getLegacyStoreData();
    if (!data || !data.brokerAccounts) return;

    const accounts = data.brokerAccounts.filter((a: any) => a.connectionStatus === 'CONNECTED');
    for (const account of accounts) {
      await dispatchSyncJob(account.id);
    }
  } catch (err) {
    console.error('Sync Scheduler: Failed to read accounts for synchronization:', err);
  }
}
