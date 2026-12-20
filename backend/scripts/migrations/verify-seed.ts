import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';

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

async function verifySeedData(): Promise<void> {
  console.log('==========================================');
  console.log('Verifying Seed Data');
  console.log(`Database: ${process.env.DB_NAME || 'airline_booking'}`);
  console.log(`Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`);
  console.log('==========================================\n');

  const client = await pool.connect();

  try {
    // Check flight count
    const flightCount = await client.query('SELECT COUNT(*) FROM flights');
    console.log(`✓ Total Flights: ${flightCount.rows[0].count}`);

    // Check seat count
    const seatCount = await client.query('SELECT COUNT(*) FROM seats');
    console.log(`✓ Total Seats: ${seatCount.rows[0].count}`);

    // Check seats by aircraft type
    console.log('\n--- Seats by Aircraft Type ---');
    const seatsByAircraft = await client.query(`
      SELECT 
        f.aircraft_type,
        COUNT(s.id) AS total_seats,
        SUM(CASE WHEN s.seat_class = 'first' THEN 1 ELSE 0 END) AS first_class,
        SUM(CASE WHEN s.seat_class = 'business' THEN 1 ELSE 0 END) AS business_class,
        SUM(CASE WHEN s.seat_class = 'economy' THEN 1 ELSE 0 END) AS economy_class
      FROM flights f
      LEFT JOIN seats s ON f.id = s.flight_id
      GROUP BY f.aircraft_type
      ORDER BY f.aircraft_type
    `);

    seatsByAircraft.rows.forEach((row) => {
      console.log(`\n${row.aircraft_type}:`);
      console.log(`  Total: ${row.total_seats}`);
      if (parseInt(row.first_class) > 0) {
        console.log(`  First Class: ${row.first_class}`);
      }
      console.log(`  Business: ${row.business_class}`);
      console.log(`  Economy: ${row.economy_class}`);
    });

    // Check flight summary
    console.log('\n--- Flight Summary ---');
    const flights = await client.query(`
      SELECT 
        airline_name,
        flight_number,
        origin,
        destination,
        aircraft_type,
        base_price,
        (SELECT COUNT(*) FROM seats WHERE flight_id = f.id) AS total_seats
      FROM flights f
      ORDER BY departure_time
    `);

    flights.rows.forEach((flight, index) => {
      console.log(`\n${index + 1}. ${flight.airline_name} ${flight.flight_number}`);
      console.log(`   ${flight.origin} → ${flight.destination}`);
      console.log(`   Aircraft: ${flight.aircraft_type}`);
      console.log(`   Base Price: $${flight.base_price}`);
      console.log(`   Seats: ${flight.total_seats}`);
    });

    console.log('\n==========================================');
    console.log('✓ Seed data verification completed!');
    console.log('==========================================');
  } catch (error) {
    console.error('\n==========================================');
    console.error('✗ Verification failed!');
    console.error('==========================================');
    console.error('Error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run verification
verifySeedData().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
