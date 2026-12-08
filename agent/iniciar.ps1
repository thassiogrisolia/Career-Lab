param([Parameter(Mandatory=$true)][string]$Pasta,[switch]$Monitorar)
$ErrorActionPreference='Stop'
$script=Join-Path $PSScriptRoot 'sync.py'
if ($Monitorar) { py $script --root $Pasta --watch } else { py $script --root $Pasta }
