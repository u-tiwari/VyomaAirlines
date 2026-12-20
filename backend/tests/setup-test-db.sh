#!/bin/bash

# Setup script for test database
# This script creates the test database and runs the schema migration

echo "Setting up test database for property-based tests..."

# Load environment variables
if [ -f .env.test ]; then
  export $(cat .env.test | grep -v '^#' | xargs)
fi

# Default values
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-airline_booking_test}
DB_USER=${DB_USER:-postgres}

echo "Database configuration:"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo ""

# Check if PostgreSQL is running
if ! pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER > /dev/null 2>&1; then
  echo "Error: PostgreSQL is not running or not accessible"
  echo "Please start PostgreSQL and try again"
  exit 1
fi

echo "PostgreSQL is running ✓"
echo ""

# Create test database
echo "Creating test database..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -c "CREATE DATABASE $DB_NAME"

if [ $? -eq 0 ]; then
  echo "Test database created or already exists ✓"
else
  echo "Error: Failed to create test database"
  exit 1
fi

echo ""

# Run schema migration
echo "Running schema migration..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f scripts/migrations/001_create_schema.sql

if [ $? -eq 0 ]; then
  echo "Schema migration completed ✓"
else
  echo "Error: Failed to run schema migration"
  exit 1
fi

echo ""
echo "Test database setup completed successfully!"
echo ""
echo "You can now run the property tests with:"
echo "  npm test -- tests/properties/"
