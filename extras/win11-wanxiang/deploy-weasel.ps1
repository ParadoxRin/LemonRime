# Post-install deployment helper for Weasel 0.18 + Wanxiang Win11 Edition
# Note: Only performs deployment and exits immediately. WeaselServer.exe is launched
# separately by Inno Setup with `nowait runasoriginaluser` to avoid blocking Setup.
$ErrorActionPreference = 'SilentlyContinue'

$weaselDir = @(
  'C:\Program Files\Rime\weasel-0.18.0',
  'C:\Program Files (x86)\Rime\weasel-0.18.0'
) | Where-Object { Test-Path (Join-Path $_ 'WeaselDeployer.exe') } | Select-Object -First 1

if (-not $weaselDir) {
  $weaselDir = Get-ChildItem 'C:\Program Files\Rime' -Directory -Filter 'weasel-*' |
    Sort-Object Name -Descending |
    Select-Object -First 1 -ExpandProperty FullName
}

if (-not $weaselDir) { exit 0 }

$deployerExe = Join-Path $weaselDir 'WeaselDeployer.exe'

# Force-stop any running WeaselServer/WeaselDeployer without blocking
Get-Process WeaselServer, WeaselDeployer -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 300

# Remove legacy default schema build artifacts if present
$buildDir = Join-Path $env:APPDATA 'Rime\build'
if (Test-Path $buildDir) {
  Get-ChildItem $buildDir -File | Where-Object {
    $_.Name -match '^(luna_pinyin|terra_pinyin|stroke|bopomofo|cangjie5)'
  } | Remove-Item -Force
}

# Run full Rime deployment and wait for completion
if (Test-Path $deployerExe) {
  Start-Process -FilePath $deployerExe -ArgumentList '/deploy' -WindowStyle Hidden -Wait
}

exit 0
