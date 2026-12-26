# Complete uninstaller for Weasel 0.18 + Wanxiang Win11 Edition
param(
  [switch]$RemoveUserData
)

$ErrorActionPreference = 'SilentlyContinue'

# 1. Stop all running Weasel & WeaselTune processes
Get-Process WeaselTune, WeaselServer, WeaselDeployer -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 400

# 2. Run Weasel official silent uninstaller
$uninstCandidates = @(
  'C:\Program Files\Rime\weasel-0.18.0\uninstall.exe',
  'C:\Program Files (x86)\Rime\weasel-0.18.0\uninstall.exe'
)
$weaselUninst = $uninstCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $weaselUninst) {
  $weaselUninst = Get-ChildItem 'C:\Program Files\Rime' -Directory -Filter 'weasel-*' |
    ForEach-Object { Join-Path $_.FullName 'uninstall.exe' } |
    Where-Object { Test-Path $_ } |
    Select-Object -First 1
}

if ($weaselUninst) {
  Start-Process -FilePath $weaselUninst -ArgumentList '/S' -WindowStyle Hidden -Wait
  Start-Sleep -Seconds 2
}

# Remove empty C:\Program Files\Rime directory if nothing remains
$pfRime = 'C:\Program Files\Rime'
if ((Test-Path $pfRime) -and ((Get-ChildItem $pfRime -Force | Measure-Object).Count -eq 0)) {
  Remove-Item $pfRime -Force
}

# 3. Optionally remove %APPDATA%\Rime (dictionaries, language model, skins, icons, configs)
if ($RemoveUserData) {
  $rimeUserDir = Join-Path $env:APPDATA 'Rime'
  if (Test-Path $rimeUserDir) {
    cmd /c "rmdir /s /q `"$rimeUserDir`""
  }
}

exit 0
