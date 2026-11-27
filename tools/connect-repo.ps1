<#
.SYNOPSIS
  Gives a repo the FTP secrets it needs to deploy into a folder of mtch.tech.

.DESCRIPTION
  GitHub has no account-wide secrets for Actions (organization secrets don't
  reach private repos on the free plan), so every repo that deploys needs its
  own copy. This keeps the one real copy in a file in your user profile and
  copies it onto a repo with one command.

  The file is $HOME\.mtch\ftp.env. The first run creates it with blank values
  for you to fill in; it never goes in a repo. Values are sent straight to
  GitHub with `gh secret set` and never printed.

  Which folder a repo deploys to is not a secret: it's written in that repo's
  workflow (server-dir: ${{ secrets.FTP_MTCH_DIR }}conduit/).

.EXAMPLE
  .\tools\connect-repo.ps1 MitchDizzle/Conduit
  .\tools\connect-repo.ps1 -All      # every hosted repo in src/_data/games.json (after a password change)
#>
param(
  [Parameter(Position = 0)][string[]]$Repo,
  [switch]$All,
  [string]$EnvFile = (Join-Path $HOME '.mtch\ftp.env')
)
$ErrorActionPreference = 'Stop'

if (-not (Test-Path $EnvFile)) {
  New-Item -ItemType Directory -Force (Split-Path $EnvFile) | Out-Null
  # No byte-order mark: gh reads the file as dotenv and would trip on one.
  [IO.File]::WriteAllText($EnvFile, @'
# The FTP login every repo uses to deploy into mtch.tech. Same values as the
# mtch.tech repo's own secrets (FTP_SERVER, FTP_USERNAME, FTP_PASSWORD).
# Keep this file out of every repo.
FTP_SERVER=
FTP_USERNAME=
FTP_PASSWORD=
# mtch.tech's folder on the FTP server, ending in /. The same value as the
# mtch.tech repo's FTP_SERVER_DIR secret.
FTP_MTCH_DIR=
'@)
  Write-Host "Made $EnvFile. Fill in the four values, then run this again."
  exit 1
}

# Check the file before sending it anywhere.
$values = @{}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*(.*?)\s*$') { $values[$Matches[1]] = $Matches[2].Trim('"') }
}
$missing = 'FTP_SERVER', 'FTP_USERNAME', 'FTP_PASSWORD', 'FTP_MTCH_DIR' | Where-Object { -not $values[$_] }
if ($missing) { throw "Fill in $($missing -join ', ') in $EnvFile" }
if (-not $values['FTP_MTCH_DIR'].EndsWith('/')) { throw "FTP_MTCH_DIR in $EnvFile must end with /" }

if ($All) {
  $games = (Get-Content (Join-Path $PSScriptRoot '..\src\_data\games.json') -Raw | ConvertFrom-Json).games
  $Repo = @($Repo) + @($games | Where-Object { $_.hosted } | ForEach-Object { $_.hosted }) | Where-Object { $_ } | Select-Object -Unique
}
if (-not $Repo) { throw 'Name a repo (owner/name), or use -All.' }

gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw 'Sign in to GitHub first: gh auth login' }

foreach ($r in $Repo) {
  gh secret set -f $EnvFile -R $r
  if ($LASTEXITCODE -ne 0) { throw "Couldn't set the secrets on $r" }
  Write-Host "$r has the mtch.tech FTP secrets."
}
