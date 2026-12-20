@echo off
REM Run seed data migration (002_seed_data.sql)
REM This script populates the database with sample flights and seats

echo ==========================================
echo Running Seed Data Migration
echo ==========================================
echo.

cd /d "%~dp0..\.."
call npx ts-node scripts/migrations/run-migration.ts 002_seed_data.sql

echo.
echo ==========================================
echo Seed data migration complete!
echo ==========================================
pause
