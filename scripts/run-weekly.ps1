param(
  [Parameter(Mandatory = $true)]
  [string]$BaseDate,

  [string]$Profile = "sakamichi",
  [int]$Days = 7,
  [string]$Timezone = "Asia/Tokyo",
  [switch]$Upload,
  [string]$YouTubeConfig = "config/youtube.local.json",
  [switch]$UploadDryRun
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $ProjectRoot

function Assert-NativeCommandSucceeded {
  param([string]$Step)

  if ($LASTEXITCODE -ne 0) {
    throw "$Step failed with exit code $LASTEXITCODE"
  }
}

# Load profile to resolve channels CSV path
$ProfilePath = Join-Path $ProjectRoot "profiles\$Profile.json"
if (-not (Test-Path $ProfilePath)) {
  throw "Profile not found: $ProfilePath"
}
$ProfileData = Get-Content $ProfilePath -Raw -Encoding UTF8 | ConvertFrom-Json
$ChannelsCsv = $ProfileData.channelsCsv
if (-not $ChannelsCsv) {
  $ChannelsCsv = "profiles/$Profile/channels.csv"
}
$OutputCsv = "youtube_results.csv"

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

Write-Host "Profile: $Profile"
Write-Host ""

Write-Host "1/3 Collecting YouTube videos..."
$PythonArgs = @()
if ($PythonCommand.Length -gt 1) {
  $PythonArgs = $PythonCommand[1..($PythonCommand.Length - 1)]
}
& $PythonCommand[0] @PythonArgs src\analyzer\youtube_analyzer.py `
  --base-date $BaseDate `
  --days $Days `
  --timezone $Timezone `
  --input $ChannelsCsv `
  --output $OutputCsv
Assert-NativeCommandSucceeded "Collecting YouTube videos"

Write-Host "2/3 Rendering MP4 and description text..."
node scripts/render.mjs --profile $Profile
Assert-NativeCommandSucceeded "Rendering MP4 and description text"

Write-Host "3/3 Rendering thumbnail PNG..."
node scripts/render-thumbnail.mjs --profile $Profile
Assert-NativeCommandSucceeded "Rendering thumbnail PNG"

# Read the resolved output dir from generated data
$GeneratedData = Get-Content "src\data\videos.generated.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$ResolvedOutputDir = $GeneratedData.resolvedOutputDir
Write-Host "Video: $ResolvedOutputDir\$Profile-youtube-digest.mp4"
Write-Host "Description: $ResolvedOutputDir\description.txt"
Write-Host "Title: $ResolvedOutputDir\title.txt"
Write-Host "Thumbnail: $ResolvedOutputDir\thumbnail.png"

if ($Upload -or $UploadDryRun) {
  Write-Host ""
  Write-Host "Uploading to YouTube..."
  $UploadArgs = @("scripts/upload-youtube.mjs", "--profile", $Profile, "--config", $YouTubeConfig)
  if ($UploadDryRun) {
    $UploadArgs += "--dry-run"
  }
  node @UploadArgs
  Assert-NativeCommandSucceeded "Uploading to YouTube"
}

Write-Host ""
Write-Host "Done."
Write-Host "Output: $ResolvedOutputDir"
