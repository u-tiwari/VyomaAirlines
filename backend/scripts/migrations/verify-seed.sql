-- Verification queries for seed data
-- Run this file to manually verify seed data was loaded correctly

-- ============================================================================
-- SUMMARY COUNTS
-- ============================================================================
\echo '=========================================='
\echo 'Seed Data Verification'
\echo '=========================================='
\echo ''

\echo 'Total Counts:'
SELECT 'Flights' AS entity, COUNT(*)::text AS count FROM flights
UNION ALL
SELECT 'Seats' AS entity, COUNT(*)::text AS count FROM seats;

\echo ''
\echo '=========================================='
\echo 'Seats by Aircraft Type'
\echo '=========================================='
SELECT 
  f.aircraft_type AS "Aircraft Type",
  COUNT(s.id) AS "Total Seats",
  SUM(CASE WHEN s.seat_class = 'first' THEN 1 ELSE 0 END) AS "First Class",
  SUM(CASE WHEN s.seat_class = 'business' THEN 1 ELSE 0 END) AS "Business",
  SUM(CASE WHEN s.seat_class = 'economy' THEN 1 ELSE 0 END) AS "Economy"
FROM flights f
LEFT JOIN seats s ON f.id = s.flight_id
GROUP BY f.aircraft_type
ORDER BY f.aircraft_type;

\echo ''
\echo '=========================================='
\echo 'Flight Summary'
\echo '=========================================='
SELECT 
  airline_name AS "Airline",
  flight_number AS "Flight #",
  origin AS "Origin",
  destination AS "Destination",
  aircraft_type AS "Aircraft",
  base_price AS "Base Price",
  (SELECT COUNT(*) FROM seats WHERE flight_id = f.id) AS "Seats"
FROM flights f
ORDER BY departure_time;

\echo ''
\echo '=========================================='
\echo 'Seat Status Distribution'
\echo '=========================================='
SELECT 
  status AS "Status",
  COUNT(*) AS "Count"
FROM seats
GROUP BY status
ORDER BY status;

\echo ''
\echo '=========================================='
\echo 'Seat Class Distribution'
\echo '=========================================='
SELECT 
  seat_class AS "Class",
  COUNT(*) AS "Count"
FROM seats
GROUP BY seat_class
ORDER BY 
  CASE seat_class
    WHEN 'first' THEN 1
    WHEN 'business' THEN 2
    WHEN 'economy' THEN 3
  END;

\echo ''
\echo '=========================================='
\echo 'Sample Seat Layout (First Flight)'
\echo '=========================================='
SELECT 
  f.airline_name || ' ' || f.flight_number AS "Flight",
  f.aircraft_type AS "Aircraft",
  s.seat_number AS "Seat",
  s.seat_class AS "Class",
  s.status AS "Status"
FROM flights f
JOIN seats s ON f.id = s.flight_id
ORDER BY f.departure_time, s.seat_number
LIMIT 20;

\echo ''
\echo '=========================================='
\echo 'Verification Complete!'
\echo '=========================================='
