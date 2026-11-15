param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^release-[A-Za-z0-9][A-Za-z0-9.-]*$')]
  [string]$ReleaseName,
  [switch]$Plan,
  [switch]$Resume
)

$ErrorActionPreference = 'Stop'
$desktopRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$repoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\..')).Path
$target = Join-Path $desktopRoot $ReleaseName
$archivedTarget = Join-Path (Join-Path $desktopRoot 'archived-development-packages') $ReleaseName
if ($Plan -and $Resume) {
  throw 'Choose either -Plan or -Resume, not both.'
}

if ($Plan) {
  if ((Test-Path -LiteralPath $target) -or (Test-Path -LiteralPath $archivedTarget)) {
    throw "Private package name already exists: $ReleaseName"
  }
  Write-Output "Plan: archive only unselected, non-running old packages; build client and private desktop $ReleaseName; verify its runtime tree; stage it for a safe restart when a profile is selected. Keep the running EXE and one rollback."
  exit 0
}

if ($Resume) {
  if (!(Test-Path -LiteralPath $target -PathType Container) -or
      (Test-Path -LiteralPath $archivedTarget)) {
    throw "A non-archived private package is required to resume: $ReleaseName"
  }
  $packageItem = Get-Item -LiteralPath $target
  if ($packageItem.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw "Private package is a reparse point: $ReleaseName"
  }
  Push-Location $repoRoot
  try {
    & node 'apps/desktop/scripts/verify-runtime-tree.mjs' --package-dir "$ReleaseName/win-unpacked" --expect-private-developer-access
    if ($LASTEXITCODE -ne 0) { throw 'Runtime verification failed; channel selection was not changed.' }
    $channelAction = if (Test-Path -LiteralPath (Join-Path $desktopRoot '.private-dev-channel.json')) { 'stage' } else { 'select' }
    & node 'apps/desktop/scripts/private-dev-channel.mjs' $channelAction $ReleaseName
    if ($LASTEXITCODE -ne 0) { throw 'Private channel preparation failed; previous selection remains available.' }
    Write-Output "Verified existing private package $ReleaseName. Action: $channelAction. The running EXE was not restarted."
  } finally {
    Pop-Location
  }
  exit 0
}

if ((Test-Path -LiteralPath $target) -or (Test-Path -LiteralPath $archivedTarget)) {
  throw "Private package name already exists: $ReleaseName; use -Resume only for an existing unpacked package."
}

$env:CASIMIR_PRIVATE_LOCAL_MVP_BUILD = '1'
$env:CASIMIR_LOCAL_DEVELOPER_ACCESS_BUILD = '1'

Push-Location $repoRoot
try {
  & node 'apps/desktop/scripts/private-dev-channel.mjs' archive-superseded
  if ($LASTEXITCODE -ne 0) { throw 'Private package retention preparation failed.' }
  # Vite's runner loads the in-workspace config without esbuild walking above
  # this deeply nested Desktop checkout during private package builds.
  # Both private and signed renderers now need the measured 3072 MB heap
  # during chunk rendering.
  & npm.cmd run build:client:private -- --configLoader runner
  if ($LASTEXITCODE -ne 0) { throw 'Client build failed; channel selection was not changed.' }
  & npm.cmd --prefix apps/desktop run pack:dir -- "--config.directories.output=$ReleaseName"
  if ($LASTEXITCODE -ne 0) { throw 'Desktop packaging failed; channel selection was not changed.' }
  & node 'apps/desktop/scripts/verify-runtime-tree.mjs' --package-dir "$ReleaseName/win-unpacked" --expect-private-developer-access
  if ($LASTEXITCODE -ne 0) { throw 'Runtime verification failed; channel selection was not changed.' }
  $channelAction = if (Test-Path -LiteralPath (Join-Path $desktopRoot '.private-dev-channel.json')) { 'stage' } else { 'select' }
  & node 'apps/desktop/scripts/private-dev-channel.mjs' $channelAction $ReleaseName
  if ($LASTEXITCODE -ne 0) { throw 'Private channel preparation failed; previous selection remains available.' }
  Write-Output "Private package $ReleaseName is verified. Action: $channelAction. A staged package waits for an explicit safe restart; this is not a signed public update."
} finally {
  Pop-Location
}
