#!/bin/bash

# Database setup script for Airline Ticket Booking System
# This script creates the PostgreSQL database and initializes it

set -e

# Load environment variables from .env file if it exists
if [ -f ../.env ]; then
    export $(cat ../.env | grep -v '^#' | xargs)
fi

# Default values
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-airline_booking}
DB_USER=${DB_USER:-postgres}

echo "=========================================="
echo "Database Setup for Airline Booking System"
echo "=========================================="
echo ""
echo "Database: $DB_NAME"
echo "Host: $DB_HOST"
echo "Port: $DB_PORT"
echo "User: $DB_USER"
echo ""

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "Error: PostgreSQL client (psql) is not installed."
    echo "Please install PostgreSQL first."
    exit 1
fi

# Check if database exists
DB_EXISTS=$(psql -h $DB_HOST -p $DB_PORT -U $DB_USER -lqt | cut -d \| -f 1 | grep -w $DB_NAME | wc -l)

if [ $DB_EXISTS -eq 0 ]; then
    echo "Creating database '$DB_NAME'..."
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -c "CREATE DATABASE $DB_NAME;"
    echo "Database created successfully!"
else
    echo "Database '$DB_NAME' already exists."
fi

# Run initialization script
echo ""
echo "Initializing database extensions..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f init-db.sql

echo ""
echo "=========================================="
echo "Database setup completed successfully!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Update your .env file with database credentials"
echo "2. Run 'npm run dev' to start the backend server"
echo "3. The database schema will be created automatically on first run"
