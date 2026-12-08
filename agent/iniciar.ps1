param([Parameter(Mandatory=$true)][string]$Pasta,[switch]$Monitorar,[switch]$Receber,[switch]$Organizar,[switch]$Aplicar)
$ErrorActionPreference='Stop'
$cmdArgs=@((Join-Path $PSScriptRoot 'sync.py'),'--root',$Pasta)
if ($Monitorar) {$cmdArgs+='--watch'}
if ($Receber) {$cmdArgs+='--download'}
if ($Organizar) {$cmdArgs+='--organize'}
if ($Aplicar) {$cmdArgs+='--apply'}
py @cmdArgs
