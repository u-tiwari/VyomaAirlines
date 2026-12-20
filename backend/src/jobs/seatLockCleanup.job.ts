import { cleanupExpiredLocks } from '../services/seatLock.service';
import { logger } from '../utils/logger';

/**
 * Background job to clean up expired seat locks
 * Runs every 60 seconds
 * Requirements: 7.7, 8.3
 */

let cleanupInterval: NodeJS.Timeout | null = null;

/**
 * Start the seat lock cleanup job
 */
export function startSeatLockCleanupJob(): void {
  if (cleanupInterval) {
    logger.warn('Seat lock cleanup job is already running');
    return;
  }

  logger.info('Starting seat lock cleanup job (runs every 60 seconds)');

  // Run immediately on start
  runCleanup();

  // Then run every 60 seconds
  cleanupInterval = setInterval(() => {
    runCleanup();
  }, 60000); // 60 seconds
}

/**
 * Stop the seat lock cleanup job
 */
export function stopSeatLockCleanupJob(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    logger.info('Seat lock cleanup job stopped');
  }
}

/**
 * Run the cleanup process
 */
async function runCleanup(): Promise<void> {
  try {
    const cleanedCount = await cleanupExpiredLocks();
    if (cleanedCount > 0) {
      logger.info(`Cleaned up ${cleanedCount} expired seat locks`);
    }
  } catch (error) {
    logger.error('Seat lock cleanup job error', error);
  }
}
