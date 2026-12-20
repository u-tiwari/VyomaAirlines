-- Migration 002: Seed data for flights and seats
-- Description: Inserts weekly repeating flight schedule with 3-5 flights per day per route
-- Requirements: 18.8

-- ============================================================================
-- FLIGHTS SEED DATA - WEEKLY REPEATING SCHEDULE
-- ============================================================================
-- This creates a weekly flight schedule that repeats every 7 days
-- Flights are scheduled for the next 7 days starting from current date
-- Each major route has 3-5 flights per day at different times

-- Helper function to generate dates for next 7 days
DO $$
DECLARE
  base_date DATE := CURRENT_DATE;
  day_offset INTEGER;
  flight_date DATE;
BEGIN
  -- Loop through 7 days (Monday to Sunday)
  FOR day_offset IN 0..6 LOOP
    flight_date := base_date + day_offset;
    
    -- ========================================================================
    -- DOMESTIC ROUTES
    -- ========================================================================
    
    -- Delhi → Mumbai (4 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('IndiGo', '6E101', 'Delhi (DEL)', 'Mumbai (BOM)', flight_date + TIME '06:00:00', flight_date + TIME '08:15:00', 4500.00, 'Airbus A320', 'scheduled'),
    ('Air India', 'AI202', 'Delhi (DEL)', 'Mumbai (BOM)', flight_date + TIME '10:30:00', flight_date + TIME '12:45:00', 5200.00, 'Boeing 737', 'scheduled'),
    ('Vistara', 'UK303', 'Delhi (DEL)', 'Mumbai (BOM)', flight_date + TIME '14:00:00', flight_date + TIME '16:15:00', 4800.00, 'Airbus A320', 'scheduled'),
    ('SpiceJet', 'SG404', 'Delhi (DEL)', 'Mumbai (BOM)', flight_date + TIME '18:30:00', flight_date + TIME '20:45:00', 4200.00, 'Boeing 737', 'scheduled');
    
    -- Mumbai → Bangalore (3 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('IndiGo', '6E505', 'Mumbai (BOM)', 'Bangalore (BLR)', flight_date + TIME '07:30:00', flight_date + TIME '09:15:00', 5200.00, 'Airbus A320', 'scheduled'),
    ('Air India', 'AI606', 'Mumbai (BOM)', 'Bangalore (BLR)', flight_date + TIME '13:00:00', flight_date + TIME '14:45:00', 5500.00, 'Boeing 737', 'scheduled'),
    ('Vistara', 'UK707', 'Mumbai (BOM)', 'Bangalore (BLR)', flight_date + TIME '19:00:00', flight_date + TIME '20:45:00', 5000.00, 'Airbus A320', 'scheduled');
    
    -- Bangalore → Hyderabad (3 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('SpiceJet', 'SG808', 'Bangalore (BLR)', 'Hyderabad (HYD)', flight_date + TIME '08:00:00', flight_date + TIME '09:15:00', 2800.00, 'Boeing 737', 'scheduled'),
    ('IndiGo', '6E909', 'Bangalore (BLR)', 'Hyderabad (HYD)', flight_date + TIME '14:30:00', flight_date + TIME '15:45:00', 3000.00, 'Airbus A320', 'scheduled'),
    ('Air India', 'AI010', 'Bangalore (BLR)', 'Hyderabad (HYD)', flight_date + TIME '20:00:00', flight_date + TIME '21:15:00', 3200.00, 'Boeing 737', 'scheduled');
    
    -- Delhi → Kolkata (3 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('Vistara', 'UK111', 'Delhi (DEL)', 'Kolkata (CCU)', flight_date + TIME '06:15:00', flight_date + TIME '08:45:00', 6200.00, 'Airbus A320', 'scheduled'),
    ('IndiGo', '6E212', 'Delhi (DEL)', 'Kolkata (CCU)', flight_date + TIME '12:00:00', flight_date + TIME '14:30:00', 5800.00, 'Boeing 737', 'scheduled'),
    ('Air India', 'AI313', 'Delhi (DEL)', 'Kolkata (CCU)', flight_date + TIME '17:30:00', flight_date + TIME '20:00:00', 6000.00, 'Airbus A320', 'scheduled');
    
    -- Chennai → Goa (2 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('Air Asia India', 'I5414', 'Chennai (MAA)', 'Goa (GOI)', flight_date + TIME '07:30:00', flight_date + TIME '09:15:00', 3500.00, 'Airbus A320', 'scheduled'),
    ('SpiceJet', 'SG515', 'Chennai (MAA)', 'Goa (GOI)', flight_date + TIME '15:00:00', flight_date + TIME '16:45:00', 3300.00, 'Boeing 737', 'scheduled');
    
    -- ========================================================================
    -- INTERNATIONAL ROUTES
    -- ========================================================================
    
    -- Delhi → London (2 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('Air India', 'AI191', 'Delhi (DEL)', 'London (LHR)', flight_date + TIME '02:00:00', flight_date + TIME '07:30:00', 42000.00, 'Boeing 777', 'scheduled'),
    ('British Airways', 'BA142', 'Delhi (DEL)', 'London (LHR)', flight_date + TIME '14:30:00', flight_date + TIME '20:00:00', 45000.00, 'Boeing 777', 'scheduled');
    
    -- Mumbai → Dubai (2 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('Emirates', 'EK501', 'Mumbai (BOM)', 'Dubai (DXB)', flight_date + TIME '03:00:00', flight_date + TIME '05:15:00', 18500.00, 'Boeing 777', 'scheduled'),
    ('Air India', 'AI995', 'Mumbai (BOM)', 'Dubai (DXB)', flight_date + TIME '22:00:00', (flight_date + 1) + TIME '00:15:00', 17500.00, 'Boeing 737', 'scheduled');
    
    -- Bangalore → Singapore (2 flights per day)
    INSERT INTO flights (airline_name, flight_number, origin, destination, departure_time, arrival_time, base_price, aircraft_type, status) VALUES
    ('Singapore Airlines', 'SQ406', 'Bangalore (BLR)', 'Singapore (SIN)', flight_date + TIME '01:30:00', flight_date + TIME '07:45:00', 22000.00, 'Boeing 777', 'scheduled'),
    ('IndiGo', '6E1077', 'Bangalore (BLR)', 'Singapore (SIN)', flight_date + TIME '23:30:00', (flight_date + 1) + TIME '05:45:00', 20000.00, 'Airbus A320', 'scheduled');
    
  END LOOP;
END $$;

-- ============================================================================
-- SEATS SEED DATA
-- ============================================================================
-- Generate seat configurations for each flight based on aircraft type
-- Boeing 737: Economy (30 rows x 6 seats), Business (4 rows x 4 seats)
-- Airbus A320: Economy (28 rows x 6 seats), Business (4 rows x 4 seats)
-- Boeing 777: First (4 rows x 4 seats), Business (8 rows x 4 seats), Economy (35 rows x 6 seats)

-- Function to generate seats for a flight
DO $$
DECLARE
  flight_record RECORD;
  row_num INTEGER;
  seat_letter CHAR(1);
BEGIN
  -- Loop through all flights
  FOR flight_record IN SELECT id, aircraft_type FROM flights LOOP
    
    -- Boeing 737 configuration
    IF flight_record.aircraft_type = 'Boeing 737' THEN
      -- Business class: Rows 1-4, seats A-D
      FOR row_num IN 1..4 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'business', 'available');
        END LOOP;
      END LOOP;
      
      -- Economy class: Rows 5-34, seats A-F
      FOR row_num IN 5..34 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D', 'E', 'F'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'economy', 'available');
        END LOOP;
      END LOOP;
    
    -- Airbus A320 configuration
    ELSIF flight_record.aircraft_type = 'Airbus A320' THEN
      -- Business class: Rows 1-4, seats A-D
      FOR row_num IN 1..4 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'business', 'available');
        END LOOP;
      END LOOP;
      
      -- Economy class: Rows 5-32, seats A-F
      FOR row_num IN 5..32 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D', 'E', 'F'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'economy', 'available');
        END LOOP;
      END LOOP;
    
    -- Boeing 777 configuration (larger international aircraft)
    ELSIF flight_record.aircraft_type = 'Boeing 777' THEN
      -- First class: Rows 1-4, seats A-D
      FOR row_num IN 1..4 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'first', 'available');
        END LOOP;
      END LOOP;
      
      -- Business class: Rows 5-12, seats A-D
      FOR row_num IN 5..12 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'business', 'available');
        END LOOP;
      END LOOP;
      
      -- Economy class: Rows 13-47, seats A-F
      FOR row_num IN 13..47 LOOP
        FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D', 'E', 'F'] LOOP
          INSERT INTO seats (flight_id, seat_number, seat_class, status)
          VALUES (flight_record.id, row_num || seat_letter, 'economy', 'available');
        END LOOP;
      END LOOP;
    END IF;
    
  END LOOP;
END $$;

-- ============================================================================
-- VERIFICATION
-- ============================================================================
-- Display flight count
SELECT 
  'Total Flights: ' || COUNT(*) AS summary
FROM flights;

-- Display flights per day
SELECT 
  DATE(departure_time) AS flight_date,
  COUNT(*) AS flights_per_day
FROM flights
GROUP BY DATE(departure_time)
ORDER BY flight_date;

-- Display flights per route
SELECT 
  origin || ' → ' || destination AS route,
  COUNT(*) AS total_flights,
  COUNT(*) / 7 AS flights_per_day
FROM flights
GROUP BY origin, destination
ORDER BY total_flights DESC;

-- Display seat count by aircraft type
SELECT 
  f.aircraft_type,
  COUNT(DISTINCT f.id) AS total_flights,
  COUNT(s.id) / COUNT(DISTINCT f.id) AS seats_per_flight,
  SUM(CASE WHEN s.seat_class = 'first' THEN 1 ELSE 0 END) / COUNT(DISTINCT f.id) AS first_class_per_flight,
  SUM(CASE WHEN s.seat_class = 'business' THEN 1 ELSE 0 END) / COUNT(DISTINCT f.id) AS business_class_per_flight,
  SUM(CASE WHEN s.seat_class = 'economy' THEN 1 ELSE 0 END) / COUNT(DISTINCT f.id) AS economy_class_per_flight
FROM flights f
LEFT JOIN seats s ON f.id = s.flight_id
GROUP BY f.aircraft_type
ORDER BY f.aircraft_type;

-- Display success message
SELECT 'Seed data migration 002 completed successfully!' AS status;
SELECT 'Weekly flight schedule created with ' || COUNT(*) || ' flights across 7 days' AS info FROM flights;
