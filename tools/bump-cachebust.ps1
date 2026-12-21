<#
.SYNOPSIS
Bumps the ?v=N cache-bust query on every app import and entry reference at once.

.DESCRIPTION
Reads the current version from the styles.css reference in printpricer\index.html, checks that every
?v=N in printpricer\js\*.js and index.html carries that same number (a mix loads modules twice), then
rewrites them all to the new number. Also rewrites ?v=N mentions in CLAUDE.md and docs\DOC-MAP.md. Line endings are kept;
files are written as UTF-8 without a BOM. Exits 1 on mixed versions or when nothing is found.

.PARAMETER Root
Repository root holding the printpricer folder. Defaults to the parent of this script's folder.

.PARAMETER To
The new version number. Defaults to the current version plus one.

.EXAMPLE
powershell -File .\tools\bump-cachebust.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [string]$Root = '',
  [int]$To = 0
)

$ErrorActionPreference = 'Stop'
if (-not $Root) { $Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path) }
$app = Join-Path $Root 'printpricer'
$index = Join-Path $app 'index.html'
if (-not (Test-Path $index)) { Write-Error "No printpricer\index.html under $Root"; exit 1 }

$enc = New-Object System.Text.UTF8Encoding($false)
$files = @(Get-ChildItem -Path (Join-Path $app 'js') -Filter '*.js' | ForEach-Object { $_.FullName }) + $index

$m = [regex]::Match([System.IO.File]::ReadAllText($index, $enc), 'styles\.css\?v=(\d+)')
if (-not $m.Success) { Write-Error 'No styles.css?v=N reference in index.html'; exit 1 }
$from = [int]$m.Groups[1].Value
if ($To -le 0) { $To = $from + 1 }
if ($To -eq $from) { Write-Error "Already at ?v=$from"; exit 1 }

$found = @{}
foreach ($f in $files) {
  foreach ($x in [regex]::Matches([System.IO.File]::ReadAllText($f, $enc), '\?v=(\d+)')) {
    $found[$x.Groups[1].Value] = $true
  }
}
if ($found.Count -ne 1) {
  Write-Error ("Mixed cache-bust versions: " + (($found.Keys | Sort-Object) -join ', ') + '. Fix by hand first.')
  exit 1
}

$claude = Join-Path $Root 'CLAUDE.md'
if (Test-Path $claude) { $files += $claude }
$docMap = Join-Path $Root 'docs\DOC-MAP.md'
if (Test-Path $docMap) { $files += $docMap }

$total = 0
foreach ($f in $files) {
  $text = [System.IO.File]::ReadAllText($f, $enc)
  $n = ([regex]::Matches($text, "\?v=$from(?!\d)")).Count
  if ($n -eq 0) { continue }
  $total += $n
  if ($PSCmdlet.ShouldProcess($f, "?v=$from -> ?v=$To ($n)")) {
    [System.IO.File]::WriteAllText($f, ($text -replace "\?v=$from(?!\d)", "?v=$To"), $enc)
  }
}
Write-Output "?v=$from -> ?v=$To : $total references"
exit 0
