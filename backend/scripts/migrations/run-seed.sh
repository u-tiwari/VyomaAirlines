#!/bin/bash
# Run seed data migration (002_seed_data.sql)
# This script populates the database with sample flights and seats

echo "=========================================="
echo "Running Seed Data Migration"
echo "=========================================="
echo ""

# Change to backend directory
cd "$(dirname "$0")/../.."

# Run migration
npx ts-node scripts/migrations/run-migration.ts 002_seed_data.sql

echo ""
echo "=========================================="
echo "Seed data migration complete!"
echo "=========================================="
