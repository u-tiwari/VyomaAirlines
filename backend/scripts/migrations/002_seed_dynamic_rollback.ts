import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'airline_booking',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function runDynamicSeedRollback() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM flights'); // This will cascade delete seats, bookings, etc.
    await client.query('COMMIT');
    console.log('Dynamic seed rolled back successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error rolling back:', error);
    process.exit(1);
  } finally {
    client.release();
    pool.end();
  }
}

runDynamicSeedRollback();
