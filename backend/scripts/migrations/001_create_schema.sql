-- Migration 001: Create database schema with all tables
-- Description: Creates all tables with constraints, indexes, and foreign key relationships
-- Requirements: 18.1-18.8

-- ============================================================================
-- USERS TABLE
-- ============================================================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- FLIGHTS TABLE
-- ============================================================================
CREATE TABLE flights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airline_name VARCHAR(100) NOT NULL,
  flight_number VARCHAR(20) NOT NULL,
  origin VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  departure_time TIMESTAMP NOT NULL,
  arrival_time TIMESTAMP NOT NULL,
  base_price DECIMAL(10, 2) NOT NULL,
  aircraft_type VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT valid_times CHECK (arrival_time > departure_time),
  CONSTRAINT positive_price CHECK (base_price > 0)
);

CREATE INDEX idx_flights_route ON flights(origin, destination, departure_time);
CREATE INDEX idx_flights_departure ON flights(departure_time);

-- ============================================================================
-- SEATS TABLE
-- ============================================================================
CREATE TABLE seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id UUID NOT NULL,
  seat_number VARCHAR(10) NOT NULL,
  seat_class VARCHAR(20) NOT NULL,
  status VARCHAR(20) DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE,
  CONSTRAINT unique_seat_per_flight UNIQUE(flight_id, seat_number),
  CONSTRAINT valid_status CHECK (status IN ('available', 'locked', 'booked')),
  CONSTRAINT valid_class CHECK (seat_class IN ('economy', 'business', 'first'))
);

CREATE INDEX idx_seats_flight ON seats(flight_id);
CREATE INDEX idx_seats_status ON seats(flight_id, status);

-- ============================================================================
-- SEAT_LOCKS TABLE
-- ============================================================================
CREATE TABLE seat_locks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  seat_id UUID NOT NULL,
  flight_id UUID NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (seat_id) REFERENCES seats(id) ON DELETE CASCADE,
  FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE,
  CONSTRAINT unique_active_lock UNIQUE(seat_id)
);

CREATE INDEX idx_seat_locks_expiry ON seat_locks(expires_at);
CREATE INDEX idx_seat_locks_user ON seat_locks(user_id);

-- ============================================================================
-- PAYMENTS TABLE
-- ============================================================================
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  transaction_id VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  card_last_four VARCHAR(4),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT valid_amount CHECK (amount > 0),
  CONSTRAINT valid_payment_status CHECK (status IN ('pending', 'completed', 'failed', 'refunded'))
);

CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_payments_transaction ON payments(transaction_id);

-- ============================================================================
-- BOOKINGS TABLE
-- ============================================================================
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  flight_id UUID NOT NULL,
  seat_id UUID NOT NULL,
  payment_id UUID NOT NULL,
  ticket_id UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  passenger_name VARCHAR(255) NOT NULL,
  passenger_age INTEGER NOT NULL,
  passenger_gender VARCHAR(20) NOT NULL,
  passenger_passport VARCHAR(50) NOT NULL,
  passenger_email VARCHAR(255) NOT NULL,
  passenger_phone VARCHAR(20) NOT NULL,
  booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE CASCADE,
  FOREIGN KEY (seat_id) REFERENCES seats(id) ON DELETE CASCADE,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
  CONSTRAINT unique_seat_booking UNIQUE(flight_id, seat_id),
  CONSTRAINT valid_age CHECK (passenger_age >= 0 AND passenger_age <= 120)
);

CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_flight ON bookings(flight_id);
CREATE INDEX idx_bookings_ticket ON bookings(ticket_id);

-- ============================================================================
-- SESSIONS TABLE (for JWT invalidation)
-- ============================================================================
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expiry ON sessions(expires_at);

-- ============================================================================
-- VERIFICATION
-- ============================================================================
-- Display created tables
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- Display success message
SELECT 'Schema migration 001 completed successfully!' AS status;
