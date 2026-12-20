import { Pool } from 'pg';
import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Database configuration
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'airline_booking',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

async function runMigration(): Promise<void> {
  console.log('==========================================');
  console.log('Running Migration 003: Add password reset tokens table');
  console.log(`Database: ${process.env.DB_NAME || 'airline_booking'}`);
  console.log(`Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`);
  console.log('==========================================\n');

  const client = await pool.connect();

  try {
    // Read migration file
    const migrationPath = path.join(__dirname, '003_add_password_reset_tokens.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Execute migration
    await client.query(migrationSQL);

    console.log('✅ Migration 003 completed successfully!');
    console.log('==========================================');

  } catch (error) {
    console.error('❌ Migration failed!');
    console.error('==========================================');
    console.error('Error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run migration
runMigration().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
