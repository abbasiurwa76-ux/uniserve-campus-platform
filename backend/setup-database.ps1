# UniServe Database Setup Script
# This script creates the database, runs migrations, and seeds initial data

$PSQL_PATH = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
$DB_NAME = "uniserve_db"
$DB_USER = "postgres"

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "UniServe Database Setup" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Set password environment variable
$env:PGPASSWORD = "2010"

# Check if database exists
Write-Host "Checking if database exists..." -ForegroundColor Yellow
$dbList = & $PSQL_PATH -U $DB_USER -lqt 2>&1

if ($dbList -match $DB_NAME) {
    Write-Host "Database '$DB_NAME' already exists." -ForegroundColor Green
    Write-Host "Do you want to drop and recreate it? (Type 'yes' to confirm, anything else to skip)" -ForegroundColor Yellow
    $response = Read-Host "Your choice"
    
    if ($response -eq "yes") {
        Write-Host "Dropping existing database..." -ForegroundColor Yellow
        & $PSQL_PATH -U $DB_USER -c "DROP DATABASE IF EXISTS $DB_NAME;" 2>&1 | Out-Null
        
        Write-Host "Creating database..." -ForegroundColor Yellow
        & $PSQL_PATH -U $DB_USER -c "CREATE DATABASE $DB_NAME;" 2>&1 | Out-Null
        Write-Host "Database created successfully!" -ForegroundColor Green
    } else {
        Write-Host "Skipping database recreation." -ForegroundColor Yellow
    }
} else {
    Write-Host "Creating database '$DB_NAME'..." -ForegroundColor Yellow
    $createResult = & $PSQL_PATH -U $DB_USER -c "CREATE DATABASE $DB_NAME;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Database created successfully!" -ForegroundColor Green
    } else {
        Write-Host "Failed to create database:" -ForegroundColor Red
        Write-Host $createResult -ForegroundColor Red
        Write-Host ""
        Write-Host "Please ensure:" -ForegroundColor Yellow
        Write-Host "  1. PostgreSQL is running" -ForegroundColor White
        Write-Host "  2. The password '2010' is correct for user 'postgres'" -ForegroundColor White
        Write-Host "  3. You have permission to create databases" -ForegroundColor White
        Remove-Item Env:\PGPASSWORD
        exit 1
    }
}

Write-Host ""
Write-Host "Running migrations..." -ForegroundColor Yellow
$migrationOutput = npm run migration:run 2>&1
Write-Host $migrationOutput

if ($LASTEXITCODE -eq 0) {
    Write-Host "Migrations completed successfully!" -ForegroundColor Green
} else {
    Write-Host "Migration failed. Please check the error above." -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

Write-Host ""
Write-Host "Seeding database with initial data..." -ForegroundColor Yellow
$seedOutput = npm run seed 2>&1
Write-Host $seedOutput

if ($LASTEXITCODE -eq 0) {
    Write-Host "Database seeded successfully!" -ForegroundColor Green
} else {
    Write-Host "Seeding failed. Please check the error above." -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

# Clear password from environment
Remove-Item Env:\PGPASSWORD

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Database setup complete!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Demo credentials:" -ForegroundColor Cyan
Write-Host "  Admin:    admin@uniserve.edu / password123" -ForegroundColor White
Write-Host "  Officer:  ali.khan@uniserve.edu / password123" -ForegroundColor White
Write-Host "  Student:  muhammad.farooq@uniserve.edu / password123" -ForegroundColor White
Write-Host ""
Write-Host "Backend should now start successfully!" -ForegroundColor Green
Write-Host "Check the backend terminal for startup logs." -ForegroundColor Yellow
Write-Host ""
