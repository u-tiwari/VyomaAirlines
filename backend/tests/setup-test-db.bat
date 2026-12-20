@echo off
REM Setup script for test database (Windows)
REM This script creates the test database and runs the schema migration

echo Setting up test database for property-based tests...
echo.

REM Load environment variables from .env.test
if exist .env.test (
  for /f "tokens=*" %%a in (.env.test) do (
    set "%%a"
  )
)

REM Default values
if not defined DB_HOST set DB_HOST=localhost
if not defined DB_PORT set DB_PORT=5432
if not defined DB_NAME set DB_NAME=airline_booking_test
if not defined DB_USER set DB_USER=postgres

echo Database configuration:
echo   Host: %DB_HOST%
echo   Port: %DB_PORT%
echo   Database: %DB_NAME%
echo   User: %DB_USER%
echo.

REM Check if PostgreSQL is accessible
pg_isready -h %DB_HOST% -p %DB_PORT% -U %DB_USER% >nul 2>&1
if errorlevel 1 (
  echo Error: PostgreSQL is not running or not accessible
  echo Please start PostgreSQL and try again
  exit /b 1
)

echo PostgreSQL is running [OK]
echo.

REM Create test database
echo Creating test database...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -tc "SELECT 1 FROM pg_database WHERE datname = '%DB_NAME%'" | findstr /C:"1" >nul
if errorlevel 1 (
  psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -c "CREATE DATABASE %DB_NAME%"
)

if errorlevel 1 (
  echo Error: Failed to create test database
  exit /b 1
)

echo Test database created or already exists [OK]
echo.

REM Run schema migration
echo Running schema migration...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f scripts\migrations\001_create_schema.sql

if errorlevel 1 (
  echo Error: Failed to run schema migration
  exit /b 1
)

echo Schema migration completed [OK]
echo.
echo Test database setup completed successfully!
echo.
echo You can now run the property tests with:
echo   npm test -- tests/properties/
