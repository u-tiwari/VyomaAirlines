import { Pool, PoolConfig } from 'pg';
import { logger } from '../utils/logger';

// Ensure password is a string (defensive programming)
const dbPassword = process.env.DB_PASSWORD || '';

// Add validation
if (!dbPassword) {
  console.error('FATAL: DB_PASSWORD environment variable is not set!');
  console.error('Current env keys:', Object.keys(process.env).filter(k => k.startsWith('DB_')));
  process.exit(1);
}

// Database configuration
const poolConfig: PoolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'airline_booking',
  user: process.env.DB_USER || 'postgres',
  password: String(dbPassword), // Force string type
  // Connection pool settings
  max: 20,
  min: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
};

// Create connection pool
export const pool = new Pool(poolConfig);

// Handle pool errors
pool.on('error', (err) => {
  logger.error('Unexpected error on idle database client', err);
  process.exit(-1);
});

// Test database connection
export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    logger.info('Database connection successful', {
      timestamp: result.rows[0].now,
      database: poolConfig.database,
      host: poolConfig.host,
    });
    client.release();
    return true;
  } catch (error) {
    logger.error('Database connection failed', error);
    return false;
  }
}

// Graceful shutdown
export async function closePool(): Promise<void> {
  try {
    await pool.end();
    logger.info('Database pool closed successfully');
  } catch (error) {
    logger.error('Error closing database pool', error);
    throw error;
  }
}

// Export query helper for convenience
export const query = (text: string, params?: any[]) => pool.query(text, params);
