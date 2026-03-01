# Script de demarrage - Systeme de Gestion Universite
# PowerShell

Write-Host "========================================"
Write-Host "Systeme de Gestion Universitaire"
Write-Host "Burkina Faso"
Write-Host "========================================"
Write-Host ""

# Verification Docker
Write-Host "Verification de Docker..." -ForegroundColor Yellow
$dockerRunning = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERREUR: Docker n'est pas demarre." -ForegroundColor Red
    Write-Host "Veuillez demarrer Docker Desktop et reessayer."
    exit 1
}
Write-Host "Docker est operationnel." -ForegroundColor Green
Write-Host ""

# Demarrage des conteneurs
Write-Host "Demarrage des services..." -ForegroundColor Yellow
docker-compose up -d --build

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================"
    Write-Host "Services demarres avec succes!" -ForegroundColor Green
    Write-Host "========================================"
    Write-Host ""
    Write-Host "Acces aux services:"
    Write-Host "- Application:  http://localhost"
    Write-Host "- API:          http://localhost/api"
    Write-Host "- PHPMyAdmin:   http://localhost:8081"
    Write-Host ""
    Write-Host "Identifiants par defaut:"
    Write-Host "- Admin:       admin@universite.bf / Admin123"
    Write-Host "- Enseignant:  prof@universite.bf / Prof123"
    Write-Host "- Etudiant:    etudiant@universite.bf / Etud123"
    Write-Host ""
    Write-Host "Pour arreter: .\stop.ps1"
} else {
    Write-Host "Erreur lors du demarrage des services." -ForegroundColor Red
}
