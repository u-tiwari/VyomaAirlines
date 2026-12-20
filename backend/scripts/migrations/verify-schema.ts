import { Pool } from 'pg';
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

interface TableInfo {
  table_name: string;
  column_count: number;
}

interface ColumnInfo {
  column_name: string;
  data_type: string;
  is_nullable: string;
}

interface ConstraintInfo {
  constraint_name: string;
  constraint_type: string;
  table_name: string;
}

interface IndexInfo {
  index_name: string;
  table_name: string;
  column_name: string;
}

interface ForeignKeyInfo {
  table_name: string;
  column_name: string;
  foreign_table_name: string;
  foreign_column_name: string;
}

async function verifySchema(): Promise<void> {
  console.log('==========================================');
  console.log('Database Schema Verification');
  console.log(`Database: ${process.env.DB_NAME || 'airline_booking'}`);
  console.log(`Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`);
  console.log('==========================================\n');

  const client = await pool.connect();

  try {
    // 1. List all tables
    console.log('📋 Tables:');
    console.log('─'.repeat(50));
    const tablesResult = await client.query<TableInfo>(`
      SELECT 
        table_name,
        (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    if (tablesResult.rows.length === 0) {
      console.log('❌ No tables found! Schema migration may not have run.');
      process.exit(1);
    }

    tablesResult.rows.forEach((row) => {
      console.log(`  ✓ ${row.table_name} (${row.column_count} columns)`);
    });

    const expectedTables = ['users', 'flights', 'seats', 'seat_locks', 'payments', 'bookings', 'sessions'];
    const actualTables = tablesResult.rows.map(r => r.table_name);
    const missingTables = expectedTables.filter(t => !actualTables.includes(t));

    if (missingTables.length > 0) {
      console.log(`\n❌ Missing tables: ${missingTables.join(', ')}`);
      process.exit(1);
    }

    // 2. Check constraints
    console.log('\n🔒 Constraints:');
    console.log('─'.repeat(50));
    const constraintsResult = await client.query<ConstraintInfo>(`
      SELECT 
        constraint_name,
        constraint_type,
        table_name
      FROM information_schema.table_constraints
      WHERE table_schema = 'public'
      ORDER BY table_name, constraint_type
    `);

    const constraintsByType: Record<string, number> = {};
    constraintsResult.rows.forEach((row) => {
      constraintsByType[row.constraint_type] = (constraintsByType[row.constraint_type] || 0) + 1;
    });

    Object.entries(constraintsByType).forEach(([type, count]) => {
      console.log(`  ✓ ${type}: ${count}`);
    });

    // 3. Check indexes
    console.log('\n📊 Indexes:');
    console.log('─'.repeat(50));
    const indexesResult = await client.query<IndexInfo>(`
      SELECT 
        i.relname as index_name,
        t.relname as table_name,
        a.attname as column_name
      FROM pg_class t
      JOIN pg_index ix ON t.oid = ix.indrelid
      JOIN pg_class i ON i.oid = ix.indexrelid
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
      WHERE t.relkind = 'r'
        AND t.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
        AND i.relname NOT LIKE '%_pkey'
      ORDER BY t.relname, i.relname
    `);

    const indexesByTable: Record<string, number> = {};
    indexesResult.rows.forEach((row) => {
      indexesByTable[row.table_name] = (indexesByTable[row.table_name] || 0) + 1;
    });

    Object.entries(indexesByTable).forEach(([table, count]) => {
      console.log(`  ✓ ${table}: ${count} indexes`);
    });

    // 4. Check foreign keys
    console.log('\n🔗 Foreign Keys:');
    console.log('─'.repeat(50));
    const foreignKeysResult = await client.query<ForeignKeyInfo>(`
      SELECT
        tc.table_name, 
        kcu.column_name, 
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
      ORDER BY tc.table_name
    `);

    foreignKeysResult.rows.forEach((row) => {
      console.log(`  ✓ ${row.table_name}.${row.column_name} → ${row.foreign_table_name}.${row.foreign_column_name}`);
    });

    // 5. Verify specific table structures
    console.log('\n🔍 Table Details:');
    console.log('─'.repeat(50));

    const tablesToVerify = ['users', 'flights', 'seats', 'seat_locks', 'payments', 'bookings', 'sessions'];

    for (const tableName of tablesToVerify) {
      const columnsResult = await client.query<ColumnInfo>(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [tableName]);

      console.log(`\n  ${tableName.toUpperCase()}:`);
      columnsResult.rows.forEach((col) => {
        const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(NOT NULL)';
        console.log(`    - ${col.column_name}: ${col.data_type} ${nullable}`);
      });
    }

    console.log('\n==========================================');
    console.log('✅ Schema verification completed successfully!');
    console.log('==========================================');
    console.log('\nSummary:');
    console.log(`  • Tables: ${tablesResult.rows.length}`);
    console.log(`  • Constraints: ${constraintsResult.rows.length}`);
    console.log(`  • Indexes: ${indexesResult.rows.length}`);
    console.log(`  • Foreign Keys: ${foreignKeysResult.rows.length}`);

  } catch (error) {
    console.error('\n==========================================');
    console.error('❌ Schema verification failed!');
    console.error('==========================================');
    console.error('Error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run verification
verifySchema().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
