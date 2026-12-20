-- Rollback Migration 002: Remove seed data for flights and seats
-- Description: Deletes all seed data inserted by migration 002

-- ============================================================================
-- ROLLBACK SEED DATA
-- ============================================================================

-- Delete all seats (will cascade from flights due to FK constraint)
DELETE FROM seats;

-- Delete all flights
DELETE FROM flights;

-- Reset sequences if needed (PostgreSQL will handle UUID generation automatically)

-- ============================================================================
-- VERIFICATION
-- ============================================================================
SELECT 
  'Flights remaining: ' || COUNT(*) AS flights_count
FROM flights;

SELECT 
  'Seats remaining: ' || COUNT(*) AS seats_count
FROM seats;

-- Display success message
SELECT 'Seed data rollback completed successfully!' AS status;
