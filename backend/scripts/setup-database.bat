@echo off
REM Database setup script for Airline Ticket Booking System (Windows)
REM This script creates the PostgreSQL database and initializes it

setlocal enabledelayedexpansion

REM Load environment variables from .env file if it exists
if exist ..\.env (
    for /f "usebackq tokens=1,* delims==" %%a in ("..\.env") do (
        if not "%%a"=="" if not "%%a:~0,1%"=="#" set %%a=%%b
    )
)

REM Default values
if not defined DB_HOST set DB_HOST=localhost
if not defined DB_PORT set DB_PORT=5432
if not defined DB_NAME set DB_NAME=airline_booking
if not defined DB_USER set DB_USER=postgres

echo ==========================================
echo Database Setup for Airline Booking System
echo ==========================================
echo.
echo Database: %DB_NAME%
echo Host: %DB_HOST%
echo Port: %DB_PORT%
echo User: %DB_USER%
echo.

REM Check if PostgreSQL is installed
where psql >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: PostgreSQL client (psql) is not installed.
    echo Please install PostgreSQL first.
    exit /b 1
)

REM Check if database exists
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -lqt | findstr /C:"%DB_NAME%" >nul
if %errorlevel% neq 0 (
    echo Creating database '%DB_NAME%'...
    psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -c "CREATE DATABASE %DB_NAME%;"
    echo Database created successfully!
) else (
    echo Database '%DB_NAME%' already exists.
)

REM Run initialization script
echo.
echo Initializing database extensions...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f init-db.sql

echo.
echo ==========================================
echo Database setup completed successfully!
echo ==========================================
echo.
echo Next steps:
echo 1. Update your .env file with database credentials
echo 2. Run 'npm run dev' to start the backend server
echo 3. The database schema will be created automatically on first run

endlocal
