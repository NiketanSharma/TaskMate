# Run TaskMate
Write-Host "Starting TaskMate..." -ForegroundColor Cyan

# Start Backend
Write-Host "Starting Backend on port 5000..." -ForegroundColor Yellow
Start-Process -NoNewWindow -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "$PSScriptRoot\backend"

# Start Frontend
Write-Host "Starting Frontend on port 3000..." -ForegroundColor Green
Set-Location "$PSScriptRoot\frontend"
npm start
