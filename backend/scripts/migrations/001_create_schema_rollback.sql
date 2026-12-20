-- Rollback Migration 001: Drop all tables
-- Description: Removes all tables created in migration 001
-- WARNING: This will delete all data in the database

-- Drop tables in reverse order of dependencies
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS seat_locks CASCADE;
DROP TABLE IF EXISTS seats CASCADE;
DROP TABLE IF EXISTS flights CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Display success message
SELECT 'Schema migration 001 rolled back successfully!' AS status;
