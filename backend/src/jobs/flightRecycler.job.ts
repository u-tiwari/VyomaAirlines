import { pool } from '../config/database';
import { logger } from '../utils/logger';

/**
 * Background job to recycle old flights into the future
 * so searches don't run out of available dates permanently.
 * Checks immediately on start, then periodically (e.g. every hour).
 */

let recyclerInterval: NodeJS.Timeout | null = null;

export function startFlightRecyclerJob(): void {
  if (recyclerInterval) {
    logger.warn('Flight recycler job is already running');
    return;
  }

  logger.info('Starting flight recycler job (runs every hour)');

  // Run immediately on start
  recycleExpiredFlights();

  // Then run every hour (3600000 ms)
  recyclerInterval = setInterval(() => {
    recycleExpiredFlights();
  }, 3600000); 
}

export function stopFlightRecyclerJob(): void {
  if (recyclerInterval) {
    clearInterval(recyclerInterval);
    recyclerInterval = null;
    logger.info('Flight recycler job stopped');
  }
}

/**
 * Executes the SQL to advance flights and reset seats
 */
async function recycleExpiredFlights(): Promise<void> {
  const client = await pool.connect();
  
  try {
    // We start a transaction because we delete bookings and update flights.
    await client.query('BEGIN');

    // 1. Find flights which are fully in the past (departure < yesterday)
    // We do this to ensure we don't accidentally shift flights that are currently mid-air.
    const expiredFlightsQuery = `
      SELECT id FROM flights WHERE departure_time < NOW() - INTERVAL '1 day'
    `;
    const expiredResult = await client.query(expiredFlightsQuery);
    
    if (expiredResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return; // Nothing to recycle
    }

    const flightIds = expiredResult.rows.map(row => row.id);
    logger.info(`Recycling ${flightIds.length} expired flights...`);

    // We must pass the array into the IN clause using = ANY($1) 
    // Which is the preferred Postgres array parameterization method.
    
    // 2. Erase old seat locks for these flights
    await client.query(`DELETE FROM seat_locks WHERE flight_id = ANY($1::uuid[])`, [flightIds]);
    
    // 3. Erase bookings spanning these flights (since the flight ID is physically recycled)
    await client.query(`DELETE FROM bookings WHERE flight_id = ANY($1::uuid[])`, [flightIds]);
    
    // 4. Reset seats to available
    await client.query(`UPDATE seats SET status = 'available' WHERE flight_id = ANY($1::uuid[])`, [flightIds]);
    
    // 5. Shift flight times to exactly X weeks in the future to preserve weekday mapping
    // We add 7 days per week until the flight is strictly in the future.
    // Time interval math: CEIL(EXTRACT(EPOCH FROM (NOW() - departure_time)) / 604800) * 7 days
    const shiftFlightsQuery = `
      UPDATE flights 
      SET 
        departure_time = departure_time + (CEIL(EXTRACT(EPOCH FROM (NOW() - departure_time)) / 604800) * INTERVAL '7 days'),
        arrival_time = arrival_time + (CEIL(EXTRACT(EPOCH FROM (NOW() - departure_time)) / 604800) * INTERVAL '7 days'),
        status = 'scheduled'
      WHERE id = ANY($1::uuid[])
    `;
    
    await client.query(shiftFlightsQuery, [flightIds]);
    
    await client.query('COMMIT');
    logger.info(`Successfully recycled ${flightIds.length} flights to future dates and restored their seats.`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Flight recycler job encountered an error', error);
  } finally {
    client.release();
  }
}
