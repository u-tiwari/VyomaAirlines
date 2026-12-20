-- Database initialization script for Airline Ticket Booking System
-- Run this script to create the database and required extensions

-- Create database (run this as postgres superuser)
-- CREATE DATABASE airline_booking;

-- Connect to the database
\c airline_booking;

-- Enable UUID extension for generating UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create pgcrypto extension for additional crypto functions (optional)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Verify extensions
SELECT * FROM pg_extension WHERE extname IN ('uuid-ossp', 'pgcrypto');

-- Display success message
SELECT 'Database initialized successfully!' AS status;
