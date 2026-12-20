import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables FIRST
dotenv.config({ path: path.join(__dirname, '../../.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'airline_booking',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

const AIRLINES = ['IndiGo', 'Air India', 'Vistara', 'SpiceJet', 'Akasa Air'];
const AIRCRAFT_TYPES = ['Airbus A320', 'Boeing 737', 'Airbus A321'];
const INT_AIRCRAFT_TYPES = ['Boeing 777', 'Airbus A350', 'Boeing 787'];

// Top Major Indian Airports
const DOMESTIC_HUBS = [
  { id: 'DEL', name: 'New Delhi', code: 'DEL', display_name: 'Delhi (DEL)' },
  { id: 'BOM', name: 'Mumbai', code: 'BOM', display_name: 'Mumbai (BOM)' },
  { id: 'BLR', name: 'Bangalore', code: 'BLR', display_name: 'Bangalore (BLR)' },
  { id: 'HYD', name: 'Hyderabad', code: 'HYD', display_name: 'Hyderabad (HYD)' },
  { id: 'MAA', name: 'Chennai', code: 'MAA', display_name: 'Chennai (MAA)' },
  { id: 'CCU', name: 'Kolkata', code: 'CCU', display_name: 'Kolkata (CCU)' },
];

const DOMESTIC_SPOKES = [
  'Ahmedabad (AMD)', 'Pune (PNQ)', 'Goa (GOI)', 'Jaipur (JAI)', 'Kochi (COK)',
  'Lucknow (LKO)', 'Guwahati (GAU)', 'Thiruvananthapuram (TRV)', 'Bhubaneswar (BBI)',
  'Kozhikode (CCJ)', 'Indore (IDR)', 'Nagpur (NAG)', 'Coimbatore (CJB)', 'Varanasi (VNS)',
  'Srinagar (SXR)', 'Patna (PAT)', 'Amritsar (ATQ)', 'Chandigarh (IXC)', 'Ranchi (IXR)',
  'Mangalore (IXE)', 'Madurai (IXM)', 'Surat (STV)', 'Bagdogra (IXB)', 'Bhopal (BHO)',
  'Port Blair (IXZ)', 'Vadodara (BDQ)', 'Jammu (IXJ)', 'Agartala (IXA)', 'Raipur (RPR)',
  'Tiruchirappalli (TRZ)', 'Udaipur (UDR)', 'Jodhpur (JDH)', 'Aurangabad (IXU)', 'Dehradun (DED)',
];

const INTERNATIONAL_HUBS = [
  'Dubai (DXB)', 'London (LHR)', 'Singapore (SIN)', 'New York (JFK)', 'Paris (CDG)'
];

const getRandomItem = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// Generate flights logic
async function runDynamicSeed() {
  console.log('==========================================');
  console.log(`Running Dynamic Migration: 002_seed_dynamic.ts`);
  console.log(`Database: ${process.env.DB_NAME || 'airline_booking'}`);
  console.log(`Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}`);
  console.log('==========================================\n');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    
    // Clear out existing flights (if any)
    await client.query('DELETE FROM flights');
    
    // Config: Dates
    const baseDate = new Date();
    baseDate.setHours(0, 0, 0, 0); // Start of today
    
    let flightsInserted = 0;
    const flightsData: any[] = [];
    
    // Loop through next 7 days
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const flightDate = new Date(baseDate);
      flightDate.setDate(flightDate.getDate() + dayOffset);
      
      const insertDailyFlights = async (routeType: string, count: number, getOrigin: () => string, getDest: () => string, pMin: number, pMax: number, aircraftTypes: string[]) => {
        for (let i = 0; i < count; i++) {
          let origin = getOrigin();
          let dest = getDest();
          while (origin === dest) {
            dest = getDest(); // Ensure no circular flights
          }
          
          const hour = getRandomInt(0, 23);
          const minute = getRandomItem([0, 15, 30, 45]);
          const durationHours = getRandomInt(1, routeType === 'international' ? 14 : 3);
          const durationMinutes = getRandomItem([0, 15, 30, 45]);
          
          const departure = new Date(flightDate);
          departure.setHours(hour, minute, 0, 0);
          
          const arrival = new Date(departure);
          arrival.setHours(arrival.getHours() + durationHours, arrival.getMinutes() + durationMinutes);
          
          const airline = getRandomItem(AIRLINES);
          const flightNum = `${airline.substring(0, 2).toUpperCase()}${getRandomInt(100, 9999)}`;
          const price = getRandomInt(pMin / 100, pMax / 100) * 100; // Round to 100
          const aircraft = getRandomItem(aircraftTypes);
          
          const query = `
            INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'scheduled')
            RETURNING id, aircraft_type;
          `;
          const values = [airline, flightNum, origin, dest, departure, arrival, price, aircraft];
          const result = await client.query(query, values);
          
          flightsInserted++;
          flightsData.push(result.rows[0]);
        }
      };

      // Tier 1: Hub to Hub (Multiple flights per day per connection)
      // Since it's dynamic random, we'll generate around 40 flights between hubs daily
      await insertDailyFlights('tier1', 40, 
        () => getRandomItem(DOMESTIC_HUBS).display_name, 
        () => getRandomItem(DOMESTIC_HUBS).display_name, 
        4500, 8000, AIRCRAFT_TYPES);

      // Tier 2: Hub to Spoke (1-2 flights)
      // We'll generate around 60 flights randomly between hubs and spokes
      await insertDailyFlights('tier2_out', 30, 
        () => getRandomItem(DOMESTIC_HUBS).display_name, 
        () => getRandomItem(DOMESTIC_SPOKES), 
        3000, 6000, AIRCRAFT_TYPES);
        
      await insertDailyFlights('tier2_in', 30, 
        () => getRandomItem(DOMESTIC_SPOKES), 
        () => getRandomItem(DOMESTIC_HUBS).display_name, 
        3000, 6000, AIRCRAFT_TYPES);

      // Tier 3: Spoke to Spoke (Limited)
      await insertDailyFlights('tier3', 15, 
        () => getRandomItem(DOMESTIC_SPOKES), 
        () => getRandomItem(DOMESTIC_SPOKES), 
        3500, 7500, AIRCRAFT_TYPES);
        
      // International
      await insertDailyFlights('international_out', 10, 
        () => getRandomItem(['Delhi (DEL)', 'Mumbai (BOM)', 'Bangalore (BLR)']), 
        () => getRandomItem(INTERNATIONAL_HUBS), 
        25000, 80000, INT_AIRCRAFT_TYPES);
        
      await insertDailyFlights('international_in', 10, 
        () => getRandomItem(INTERNATIONAL_HUBS), 
        () => getRandomItem(['Delhi (DEL)', 'Mumbai (BOM)', 'Bangalore (BLR)']), 
        25000, 80000, INT_AIRCRAFT_TYPES);
    }
    
    console.log(`Inserted ${flightsInserted} flights for the next 7 days.`);
    console.log('Generating seats...');

    const seatValues = [];
    let seatValueStr = [];
    let seatCount = 0;

    for (const flight of flightsData) {
      const flightId = flight.id;
      const aircraft = flight.aircraft_type;
      
      let config = { business: { rows: 4, seats: ['A','B','C','D'] }, economy: { rows: [] as number[], seats: ['A','B','C','D','E','F'] } };
      
      if (aircraft === 'Boeing 737' || aircraft === 'Airbus A320' || aircraft === 'Airbus A321') {
        config.economy.rows = Array.from({length: 25}, (_, i) => i + 5);
      } else {
        // Wide body
        config.business.rows = 8;
        config.economy.rows = Array.from({length: 35}, (_, i) => i + 9);
      }
      
      // Business
      for(let r=1; r<=config.business.rows; r++) {
         for(const s of config.business.seats) {
           seatCount++;
           seatValues.push(flightId, `${r}${s}`, 'business', 'available');
           seatValueStr.push(`($${seatValues.length-3}, $${seatValues.length-2}, $${seatValues.length-1}, $${seatValues.length})`);
           
           if(seatValues.length >= 4000) { // Keep batch size reasonable
             await client.query(`INSERT INTO seats (flight_id, seat_number, seat_class, status) VALUES ${seatValueStr.join(',')}`, seatValues);
             seatValues.length = 0;
             seatValueStr = [];
           }
         }
      }
      
      // Economy
      for(const r of config.economy.rows) {
         for(const s of config.economy.seats) {
           seatCount++;
           seatValues.push(flightId, `${r}${s}`, 'economy', 'available');
           seatValueStr.push(`($${seatValues.length-3}, $${seatValues.length-2}, $${seatValues.length-1}, $${seatValues.length})`);
           
           if(seatValues.length >= 4000) {
             await client.query(`INSERT INTO seats (flight_id, seat_number, seat_class, status) VALUES ${seatValueStr.join(',')}`, seatValues);
             seatValues.length = 0;
             seatValueStr = [];
           }
         }
      }
    }
    
    // Insert any remaining seats
    if(seatValues.length > 0) {
      await client.query(`INSERT INTO seats (flight_id, seat_number, seat_class, status) VALUES ${seatValueStr.join(',')}`, seatValues);
    }

    console.log(`Generated ${seatCount} seats.`);

    await client.query('COMMIT');
    console.log('\n==========================================');
    console.log('Dynamic Seed Migration completed successfully!');
    console.log('==========================================');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n==========================================');
    console.error('Dynamic Seed Migration failed!');
    console.error('==========================================');
    console.error('Error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runDynamicSeed();
