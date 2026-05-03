param(
  [Parameter(Mandatory = $true)]
  [string]$BaseDate,

  [string]$InputCsv = "channels.csv",
  [string]$OutputCsv = "youtube_results.csv",
  [int]$Days = 7,
  [string]$Timezone = "Asia/Tokyo"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $ProjectRoot

$PythonCommand = $null
if ($env:PYTHON -and (Test-Path $env:PYTHON)) {
  $PythonCommand = @($env:PYTHON)
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
  $PythonCommand = @("python")
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
  $PythonCommand = @("py", "-3")
} else {
  throw "Python was not found. Set PYTHON, install python.exe, or install the py launcher."
}

Write-Host "1/3 Collecting YouTube videos..."
$PythonArgs = @()
if ($PythonCommand.Length -gt 1) {
  $PythonArgs = $PythonCommand[1..($PythonCommand.Length - 1)]
}
& $PythonCommand[0] @PythonArgs src\analyzer\youtube_analyzer.py `
  --base-date $BaseDate `
  --days $Days `
  --timezone $Timezone `
  --input $InputCsv `
  --output $OutputCsv

Write-Host "2/3 Rendering MP4 and description text..."
npm.cmd run render

Write-Host "3/3 Rendering thumbnail PNG..."
npm.cmd run thumbnail

Write-Host "Done."
Write-Host "Video: out\sakamichi-youtube-digest.mp4"
Write-Host "Description: out\description.txt"
Write-Host "Thumbnail: out\thumbnail.png"
