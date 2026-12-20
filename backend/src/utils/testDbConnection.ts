import dotenv from 'dotenv';
// Load environment variables FIRST
dotenv.config();

import { testConnection, closePool } from '../config/database';
import { logger } from './logger';

/**
 * Test database connection
 * This utility can be run standalone to verify database connectivity
 */
async function main() {
  logger.info('Testing database connection...');
  
  try {
    const isConnected = await testConnection();
    
    if (isConnected) {
      logger.info('✓ Database connection test passed');
      process.exit(0);
    } else {
      logger.error('✗ Database connection test failed');
      process.exit(1);
    }
  } catch (error) {
    logger.error('✗ Database connection test failed with error', error);
    process.exit(1);
  } finally {
    await closePool();
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { main as testDbConnection };
