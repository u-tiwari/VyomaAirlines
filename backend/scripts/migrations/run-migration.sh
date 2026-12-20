#!/bin/bash

# Migration runner script for PostgreSQL
# Usage: ./run-migration.sh <migration_file>
# Example: ./run-migration.sh 001_create_schema.sql

# Load environment variables
if [ -f ../../.env ]; then
    export $(cat ../../.env | grep -v '^#' | xargs)
fi

# Default database connection parameters
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-airline_booking}
DB_USER=${DB_USER:-postgres}

# Check if migration file is provided
if [ -z "$1" ]; then
    echo "Error: Migration file not specified"
    echo "Usage: ./run-migration.sh <migration_file>"
    echo "Example: ./run-migration.sh 001_create_schema.sql"
    exit 1
fi

MIGRATION_FILE=$1

# Check if migration file exists
if [ ! -f "$MIGRATION_FILE" ]; then
    echo "Error: Migration file '$MIGRATION_FILE' not found"
    exit 1
fi

echo "=========================================="
echo "Running Migration: $MIGRATION_FILE"
echo "Database: $DB_NAME"
echo "Host: $DB_HOST:$DB_PORT"
echo "=========================================="

# Run the migration
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $MIGRATION_FILE

if [ $? -eq 0 ]; then
    echo "=========================================="
    echo "Migration completed successfully!"
    echo "=========================================="
else
    echo "=========================================="
    echo "Migration failed!"
    echo "=========================================="
    exit 1
fi
