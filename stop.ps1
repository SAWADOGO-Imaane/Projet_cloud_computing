# Script d'arret - Systeme de Gestion Universite
# PowerShell

Write-Host "========================================"
Write-Host "Arret du Systeme de Gestion"
Write-Host "========================================"
Write-Host ""

Write-Host "Arret des conteneurs..." -ForegroundColor Yellow
docker-compose down

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "Services arretes avec succes." -ForegroundColor Green
    Write-Host "Les donnees sont conservees dans les volumes Docker."
    Write-Host ""
    Write-Host "Pour redemarrer: .\deploy.ps1"
} else {
    Write-Host "Erreur lors de l'arret des services." -ForegroundColor Red
}
