# Post-install deployment helper for Weasel 0.18 + Wanxiang Win11 Edition
# Note: Only performs deployment and exits immediately. WeaselServer.exe is launched
# separately by Inno Setup with `nowait runasoriginaluser` to avoid blocking Setup.
param(
  [switch]$CleanInstall,
  [string]$UserAppData = $env:APPDATA
)

$ErrorActionPreference = 'SilentlyContinue'
$rimeUserDir = Join-Path $UserAppData 'Rime'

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
$serverExe = Join-Path $weaselDir 'WeaselServer.exe'

# 1. Gracefully quit WeaselServer using official /q switch with 3s timeout (avoids hanging during elevated Setup)
if (Test-Path $serverExe) {
  $qProc = Start-Process -FilePath $serverExe -ArgumentList '/q' -WorkingDirectory $weaselDir -WindowStyle Hidden -PassThru
  if ($qProc) {
    if (-not $qProc.WaitForExit(3000)) {
      try { $qProc.Kill() } catch {}
    }
  }
  Start-Sleep -Milliseconds 250
}

# 1.5. Clean install mode: remove all *.userdb directories (Inno Setup filesandordirs does not support wildcard dir names)
if ($CleanInstall -and (Test-Path $rimeUserDir)) {
  Get-ChildItem -Path $rimeUserDir -Directory -Filter '*.userdb' -ErrorAction SilentlyContinue | ForEach-Object {
    Remove-Item -Path $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
  }
}

# 2. Override Windows TSF IME profile icon using actual install dir ($PSScriptRoot)
$lemonIco = Join-Path $PSScriptRoot 'rime-app.ico'
if (Test-Path $lemonIco) {
  $tipRoot = 'HKLM:\SOFTWARE\Microsoft\CTF\TIP\{A3F4CDED-B1E9-41EE-9CA6-7B4D0DE6CB0A}\LanguageProfile'
  if (Test-Path $tipRoot) {
    Get-ChildItem $tipRoot -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
      $props = Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue
      if ($props.IconFile) {
        Set-ItemProperty -Path $_.PSPath -Name 'IconFile' -Value $lemonIco -ErrorAction SilentlyContinue
        Set-ItemProperty -Path $_.PSPath -Name 'IconIndex' -Value 0 -ErrorAction SilentlyContinue
      }
    }
  }
}

# 3. Fresh-install safety check: if Windows has NO English (ENG / en-*) keyboard installed,
#    do NOT trap the user in Force Chinese Mode — switch default Shift/Caps back to normal toggling.
$hasEng = $false
try {
  $langs = Get-WinUserLanguageList
  foreach ($l in $langs) {
    if ($l.LanguageTag -match '^en(-|$)') { $hasEng = $true; break }
    foreach ($tip in $l.InputMethodTips) {
      if ($tip -match '^0409:|^0809:|^0C09:|^1009:') { $hasEng = $true; break }
    }
  }
} catch {}

if (-not $hasEng) {
  $defCustom = Join-Path $rimeUserDir 'default.custom.yaml'
  if (Test-Path $defCustom) {
    $rawDef = [System.IO.File]::ReadAllText($defCustom, [System.Text.Encoding]::UTF8)
    if ($rawDef -match '彻底禁用 Rime 内部中英切换') {
      $rawDef = $rawDef -replace 'Caps_Lock:\s*noop', 'Caps_Lock: clear'
      $rawDef = $rawDef -replace 'Shift_L:\s*noop', 'Shift_L: inline_ascii'
      $rawDef = $rawDef -replace 'Shift_R:\s*noop', 'Shift_R: commit_code'
      $rawDef = $rawDef -replace '彻底禁用 Rime 内部中英切换，统一由系统 Rime/ENG 切换', '未检测到系统 ENG 键盘，已自动启用 Shift 切换英文'
      [System.IO.File]::WriteAllText($defCustom, $rawDef, (New-Object System.Text.UTF8Encoding($false)))
    }
  }
  $wxCustom = Join-Path $rimeUserDir 'wanxiang.custom.yaml'
  if (Test-Path $wxCustom) {
    $rawWx = [System.IO.File]::ReadAllText($wxCustom, [System.Text.Encoding]::UTF8)
    $updatedWx = $rawWx
    if ($updatedWx -match '"switches/@0/reset":\s*0') {
      $updatedWx = $updatedWx -replace '(?m)^\s*"switches/@0/reset":\s*0\r?\n', ''
    }
    if ($updatedWx -match 'lua_processor@\*wanxiang\.force_chinese') {
      $updatedWx = $updatedWx -replace '(?m)^\s*"engine/processors/@before 1":\s*"lua_processor@\*wanxiang\.force_chinese"\r?\n?', ''
    }
    if ($updatedWx -ne $rawWx) {
      [System.IO.File]::WriteAllText($wxCustom, $updatedWx, (New-Object System.Text.UTF8Encoding($false)))
    }
  }
}

# 3.5. Upgrade self-heal: fix legacy weasel.custom.yaml font fallback where Segoe UI Symbol
#      preceded Segoe UI Emoji (which caused monochrome outline emojis in the candidate bar)
$weaselCustom = Join-Path $rimeUserDir 'weasel.custom.yaml'
if (Test-Path $weaselCustom) {
  $rawWeasel = [System.IO.File]::ReadAllText($weaselCustom, [System.Text.Encoding]::UTF8)
  $updatedWeasel = $rawWeasel
  $updatedWeasel = $updatedWeasel.Replace(
    'Segoe UI Variable Text, Segoe UI Symbol, HarmonyOS Sans SC, Segoe UI Emoji',
    'Segoe UI Emoji, Segoe UI Variable Text, HarmonyOS Sans SC, Segoe UI Symbol'
  )
  $updatedWeasel = $updatedWeasel.Replace(
    '"style/comment_font_face": "Microsoft YaHei UI, Segoe UI Variable Text"',
    '"style/comment_font_face": "Microsoft YaHei UI, Segoe UI Emoji, Segoe UI Variable Text, Segoe UI Symbol"'
  )
  if ($updatedWeasel -ne $rawWeasel) {
    [System.IO.File]::WriteAllText($weaselCustom, $updatedWeasel, (New-Object System.Text.UTF8Encoding($false)))
  }
}

# 4. Remove legacy default schema build artifacts if present
$buildDir = Join-Path $rimeUserDir 'build'
if (Test-Path $buildDir) {
  Get-ChildItem $buildDir -File | Where-Object {
    $_.Name -match '^(luna_pinyin|terra_pinyin|stroke|bopomofo|cangjie5)'
  } | Remove-Item -Force
}

# 5. Run full Rime deployment and wait for completion
if (Test-Path $deployerExe) {
  Start-Process -FilePath $deployerExe -ArgumentList '/deploy' -WindowStyle Hidden -Wait
}

exit 0
