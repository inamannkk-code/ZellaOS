import { NextRequest, NextResponse } from 'next/server';
import { runDb, getUserByEmail } from '@/lib/db';
import { Pool } from 'pg';

export async function GET(req: NextRequest) {
  const result: any = {
    env: {
      hasDatabaseUrl: !!(
        process.env.DATABASE_URL || 
        process.env.POSTGRES_URL || 
        process.env.NEON_DATABASE_URL || 
        process.env.POSTGRES_PRISMA_URL || 
        process.env.POSTGRES_URL_NON_POOLING
      ),
      nodeEnv: process.env.NODE_ENV,
      isVercel: process.env.VERCEL === '1'
    },
    postgres: {
      status: 'unknown',
      error: null
    },
    activeDatabase: 'unknown',
    usersInDb: []
  };

  const connectionString = 
    process.env.DATABASE_URL || 
    process.env.POSTGRES_URL || 
    process.env.NEON_DATABASE_URL || 
    process.env.POSTGRES_PRISMA_URL || 
    process.env.POSTGRES_URL_NON_POOLING;

  if (connectionString) {
    const testPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 3000
    });

    try {
      const client = await testPool.connect();
      result.postgres.status = 'connected';
      
      const tablesRes = await client.query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
      );
      result.postgres.tables = tablesRes.rows.map(r => r.table_name);
      client.release();
    } catch (err: any) {
      result.postgres.status = 'failed';
      result.postgres.error = err.message || err;
    } finally {
      await testPool.end();
    }
  } else {
    result.postgres.status = 'no_connection_string';
  }

  try {
    const dbType = await runDb(
      async () => 'postgresql',
      async () => 'json_fallback'
    );
    result.activeDatabase = dbType;

    // Check if seeded users exist
    const adminUser = await getUserByEmail('admin@zellaos.local');
    const regularUser = await getUserByEmail('inamannkk@gmail.com');

    result.seededUsers = {
      adminExists: !!adminUser,
      regularExists: !!regularUser
    };
  } catch (err: any) {
    result.error = err.message || err;
  }

  return NextResponse.json(result);
}
