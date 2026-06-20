import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

const isProd = process.env.NODE_ENV === 'production';
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

// Path to local file fallback
const localDbPath = path.join(process.cwd(), 'scratch', 'db_store.json');

let pool: Pool | null = null;

// Initialize Postgres Pool if connection string exists
if (connectionString) {
  try {
    pool = new Pool({
      connectionString,
      ssl: isProd ? { rejectUnauthorized: false } : undefined,
      connectionTimeoutMillis: 5000 // 5 seconds timeout
    });
  } catch (err) {
    console.error('Failed to initialize PostgreSQL pool:', err);
  }
}

// Ensures the schema exists on PostgreSQL
async function ensurePostgresSchema(client: any): Promise<void> {
  const query = `
    CREATE TABLE IF NOT EXISTS zella_store (
      id VARCHAR(50) PRIMARY KEY,
      state_data JSONB NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;
  await client.query(query);
}

export async function getStoreData(): Promise<any | null> {
  if (pool) {
    let client;
    try {
      client = await pool.connect();
      await ensurePostgresSchema(client);
      const res = await client.query("SELECT state_data FROM zella_store WHERE id = 'global'");
      if (res.rows.length > 0) {
        return res.rows[0].state_data;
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
    let client;
    try {
      client = await pool.connect();
      await ensurePostgresSchema(client);
      
      const checkRes = await client.query("SELECT id FROM zella_store WHERE id = 'global'");
      if (checkRes.rows.length > 0) {
        await client.query(
          "UPDATE zella_store SET state_data = $1, updated_at = CURRENT_TIMESTAMP WHERE id = 'global'",
          [JSON.stringify(data)]
        );
      } else {
        await client.query(
          "INSERT INTO zella_store (id, state_data) VALUES ('global', $1)",
          [JSON.stringify(data)]
        );
      }
      return true;
    } catch (err) {
      console.warn('PostgreSQL write failed, falling back to local file storage:', err);
    } finally {
      if (client) client.release();
    }
  }

  // Fallback to local file
  try {
    // Ensure scratch folder exists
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
