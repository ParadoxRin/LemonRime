; Inno Setup 6 Script - 小狼毫万象拼音 Win11 定制版
#define MyAppName "小狼毫万象拼音 (Win11 定制版)"
#define MyAppShortName "WeaselTune 配置中心"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Rime Wanxiang Win11 Custom"
#define MyAppExeName "WeaselTune.exe"

[Setup]
AppId={{8D6B4A2E-5F19-4C7A-9B3E-21A8F0D6C418}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\WeaselTune
DefaultGroupName=小狼毫万象拼音
DisableProgramGroupPage=yes
OutputDir=c:\Users\Rin\Documents\Rime-Download
OutputBaseFilename=Rime-Wanxiang-Win11-Setup
SetupIconFile=c:\Users\Rin\Documents\Rime-Download\icons\rime-app.ico
UninstallDisplayIcon={app}\rime-app.ico
UninstallDisplayName={#MyAppName}
Compression=lzma2/fast
SolidCompression=no
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes

[Languages]
Name: "default"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "创建 WeaselTune 配置中心桌面快捷方式"; GroupDescription: "附加任务:"

[Files]
; 1. 定制控制面板与图标
Source: "c:\Users\Rin\Documents\Rime-Download\WeaselTune\WeaselTune.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "c:\Users\Rin\Documents\Rime-Download\icons\rime-app.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "c:\Users\Rin\Documents\Rime-Download\Installer-Staging\deploy-weasel.ps1"; DestDir: "{app}"; Flags: ignoreversion

; 2. 小狼毫 0.18.0 安装程序（安装后自动删除临时文件）
Source: "c:\Users\Rin\Documents\Rime-Download\weasel-0.18.0.0-installer.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall nocompression

; 3. 万象拼音方案、最新词库、Lua 脚本、Win11 浅/深皮肤、现代任务栏图标
Source: "c:\Users\Rin\Documents\Rime-Download\Installer-Staging\rime-user\*"; DestDir: "{userappdata}\Rime"; Flags: ignoreversion recursesubdirs createallsubdirs

; 4. Octagram 语法语言模型（已是高度压缩的二进制文件，跳过二次压缩以大幅提升打包和安装速度）
Source: "c:\Users\Rin\Documents\Rime-Download\wanxiang-lts-zh-hans.gram"; DestDir: "{userappdata}\Rime"; Flags: ignoreversion nocompression

[Icons]
Name: "{group}\{#MyAppShortName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\rime-app.ico"
Name: "{group}\卸载 {#MyAppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppShortName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\rime-app.ico"; Tasks: desktopicon

[Run]
; 静默安装小狼毫 0.18.0
Filename: "{tmp}\weasel-0.18.0.0-installer.exe"; Parameters: "/S"; StatusMsg: "正在安装小狼毫输入法 0.18.0..."; Flags: waituntilterminated
; 执行首次全量部署并启动输入法服务
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""{app}\deploy-weasel.ps1"""; StatusMsg: "正在部署万象拼音词库、语言模型与 Win11 外观（约 10-20 秒）..."; Flags: runhidden waituntilterminated
; 安装完成后可选启动控制面板
Filename: "{app}\{#MyAppExeName}"; Description: "立即打开 WeaselTune 配置中心"; Flags: nowait postinstall skipifsilent runasoriginaluser

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
begin
  if CurStep = ssInstall then
  begin
    // 安装释放文件前先安全退出正在运行的小狼毫服务和配置中心，避免文件占用
    Exec('taskkill.exe', '/F /IM WeaselTune.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Exec('taskkill.exe', '/F /IM WeaselServer.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  end;
end;
