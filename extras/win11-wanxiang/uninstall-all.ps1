# Complete uninstaller for LemonRime (Weasel 0.18 + Wanxiang Win11 Edition)
param(
  [switch]$RemoveUserData,
  [string]$UserAppData = $env:APPDATA,
  [string]$LocalAppData = $env:LOCALAPPDATA
)

$ErrorActionPreference = 'SilentlyContinue'

# 1. Gracefully quit WeaselServer first (with 3s timeout), then stop remaining processes
$weaselDirs = @(
  'C:\Program Files\Rime\weasel-0.18.0',
  'C:\Program Files (x86)\Rime\weasel-0.18.0'
)
foreach ($wd in $weaselDirs) {
  $srv = Join-Path $wd 'WeaselServer.exe'
  if (Test-Path $srv) {
    $qProc = Start-Process -FilePath $srv -ArgumentList '/q' -WorkingDirectory $wd -WindowStyle Hidden -PassThru
    if ($qProc) {
      if (-not $qProc.WaitForExit(3000)) {
        try { $qProc.Kill() } catch {}
      }
    }
  }
}
Get-Process LemonRime, WeaselTune, WeaselServer, WeaselDeployer -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 350

# 2. Restore Windows TSF IME profile icon to weasel.dll before uninstalling
$tipRoot = 'HKLM:\SOFTWARE\Microsoft\CTF\TIP\{A3F4CDED-B1E9-41EE-9CA6-7B4D0DE6CB0A}\LanguageProfile'
if (Test-Path $tipRoot) {
  Get-ChildItem $tipRoot -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
    $props = Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue
    if ($props.IconFile -and ($props.IconFile -like '*rime-app.ico' -or $props.IconFile -like '*LemonRime*' -or $props.IconFile -like '*WeaselTune*')) {
      Set-ItemProperty -Path $_.PSPath -Name 'IconFile' -Value 'C:\WINDOWS\system32\weasel.dll' -ErrorAction SilentlyContinue
      Set-ItemProperty -Path $_.PSPath -Name 'IconIndex' -Value 0 -ErrorAction SilentlyContinue
    }
  }
}

# 3. Run Weasel official silent uninstaller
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

# 4. Clean up LemonRime / WeaselTune / Weasel registry leftovers
$regKeysToRemove = @(
  'HKCU:\Software\LemonRime',
  'HKCU:\Software\WeaselTune',
  'HKCU:\Software\com.lemonrime.desktop',
  'HKCU:\Software\com.weaseltune.desktop',
  'HKLM:\SOFTWARE\LemonRime',
  'HKLM:\SOFTWARE\WeaselTune'
)
if ($RemoveUserData) {
  $regKeysToRemove += 'HKCU:\Software\Rime'
}
foreach ($rk in $regKeysToRemove) {
  if (Test-Path $rk) {
    Remove-Item -Path $rk -Recurse -Force -ErrorAction SilentlyContinue
  }
}

# 5. Clean up Tauri WebView2 cache directories (always safe to remove on uninstall)
$localCacheDirs = @(
  (Join-Path $LocalAppData 'com.lemonrime.desktop'),
  (Join-Path $LocalAppData 'com.weaseltune.desktop')
)
foreach ($cd in $localCacheDirs) {
  if (Test-Path $cd) {
    cmd /c "rmdir /s /q `"$cd`""
  }
}

# 6. Optionally remove %APPDATA%\Rime (dictionaries, language model, skins, icons, configs, backups)
if ($RemoveUserData) {
  $rimeUserDir = Join-Path $UserAppData 'Rime'
  if (Test-Path $rimeUserDir) {
    cmd /c "rmdir /s /q `"$rimeUserDir`""
  }
}

exit 0
