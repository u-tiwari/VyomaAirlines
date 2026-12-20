import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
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

async function runMigration(migrationFile: string): Promise<void> {
  const migrationPath = path.join(__dirname, migrationFile);

  // Check if migration file exists
  if (!fs.existsSync(migrationPath)) {
    console.error(`Error: Migration file '${migrationFile}' not found`);
    process.exit(1);
  }

  // Read migration SQL
  const sql = fs.readFileSync(migrationPath, 'utf-8');

  console.log('==========================================');
  console.log(`Running Migration: ${migrationFile}`);
  console.log(`Database: ${process.env.DB_NAME || 'airline_booking'}`);
  console.log(`Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`);
  console.log('==========================================\n');

  const client = await pool.connect();

  try {
    // Execute migration
    await client.query(sql);

    console.log('\n==========================================');
    console.log('Migration completed successfully!');
    console.log('==========================================');
  } catch (error) {
    console.error('\n==========================================');
    console.error('Migration failed!');
    console.error('==========================================');
    console.error('Error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Get migration file from command line arguments
const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error('Error: Migration file not specified');
  console.error('Usage: npm run migrate <migration_file>');
  console.error('Example: npm run migrate 001_create_schema.sql');
  process.exit(1);
}

// Run migration
runMigration(migrationFile).catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
