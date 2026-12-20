@echo off
REM Migration runner script for PostgreSQL (Windows)
REM Usage: run-migration.bat <migration_file>
REM Example: run-migration.bat 001_create_schema.sql

REM Load environment variables from .env file if it exists
if exist ..\..\..env (
    for /f "tokens=*" %%a in ('type ..\..\..env ^| findstr /v "^#"') do set %%a
)

REM Default database connection parameters
if not defined DB_HOST set DB_HOST=localhost
if not defined DB_PORT set DB_PORT=5432
if not defined DB_NAME set DB_NAME=airline_booking
if not defined DB_USER set DB_USER=postgres

REM Check if migration file is provided
if "%~1"=="" (
    echo Error: Migration file not specified
    echo Usage: run-migration.bat ^<migration_file^>
    echo Example: run-migration.bat 001_create_schema.sql
    exit /b 1
)

set MIGRATION_FILE=%~1

REM Check if migration file exists
if not exist "%MIGRATION_FILE%" (
    echo Error: Migration file '%MIGRATION_FILE%' not found
    exit /b 1
)

echo ==========================================
echo Running Migration: %MIGRATION_FILE%
echo Database: %DB_NAME%
echo Host: %DB_HOST%:%DB_PORT%
echo ==========================================

REM Run the migration
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f %MIGRATION_FILE%

if %ERRORLEVEL% EQU 0 (
    echo ==========================================
    echo Migration completed successfully!
    echo ==========================================
) else (
    echo ==========================================
    echo Migration failed!
    echo ==========================================
    exit /b 1
)
