; Inno Setup 6 Script - LemonRime (Rime Wanxiang Win11 Custom v1.4.1)
; 全部采用相对本脚本目录（SourcePath）的路径，clone 仓库后即可直接编译，无需硬编码个人目录
#define MyAppName "LemonRime"
#define MyAppShortName "LemonRime"
#define MyAppVersion "1.4.1"
#define MyAppPublisher "ParadoxRin"
#define MyAppExeName "LemonRime.exe"
#define RepoRoot SourcePath + "\..\.."
#define StagingDir SourcePath + "\..\..\..\Installer-Staging"
#define ReleaseOutDir SourcePath + "\..\..\.."

[Setup]
AppId={{8D6B4A2E-5F19-4C7A-9B3E-21A8F0D6C418}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\LemonRime
DefaultGroupName=LemonRime
DisableProgramGroupPage=yes
OutputDir={#ReleaseOutDir}
OutputBaseFilename=LemonRime-Win11-Setup
SetupIconFile={#SourcePath}\icons\rime-app.ico
UninstallDisplayIcon={app}\rime-app.ico
UninstallDisplayName=LemonRime
Compression=lzma2/fast
SolidCompression=no
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes
ChangesAssociations=yes

[Languages]
Name: "default"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "创建 LemonRime 配置中心桌面快捷方式"; GroupDescription: "附加任务:"
Name: "cleaninstall"; Description: "全新安装（覆盖现有个人配置并清理旧开关缓存，重置为 LemonRime 无感默认设置）"; GroupDescription: "安装模式:"; Flags: unchecked

[InstallDelete]
; 从旧版 WeaselTune 覆盖升级时自动清理旧可执行文件与旧快捷方式，避免新旧残留混装
Type: files; Name: "{app}\WeaselTune.exe"
Type: files; Name: "{autodesktop}\WeaselTune.lnk"
Type: filesandordirs; Name: "{commonprograms}\WeaselTune"
; 勾选「全新安装」时，彻底清理旧个人补丁、状态记忆、备份快照、自定义词库/Lua 与编译缓存（*.userdb 由 deploy-weasel.ps1 -CleanInstall 精确清理）
Type: files; Name: "{userappdata}\Rime\*.custom.yaml"; Tasks: cleaninstall
Type: files; Name: "{userappdata}\Rime\user.yaml"; Tasks: cleaninstall
Type: files; Name: "{userappdata}\Rime\weaseltune_custom_patches.json"; Tasks: cleaninstall
Type: filesandordirs; Name: "{userappdata}\Rime\weaseltune_backups"; Tasks: cleaninstall
Type: filesandordirs; Name: "{userappdata}\Rime\custom_dicts"; Tasks: cleaninstall
Type: filesandordirs; Name: "{userappdata}\Rime\lua\custom"; Tasks: cleaninstall
Type: filesandordirs; Name: "{userappdata}\Rime\build"; Tasks: cleaninstall

[Files]
; 1. 定制控制面板、图标与部署/卸载脚本
Source: "{#StagingDir}\LemonRime.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourcePath}\icons\rime-app.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourcePath}\deploy-weasel.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourcePath}\uninstall-all.ps1"; DestDir: "{app}"; Flags: ignoreversion

; 2. 小狼毫 0.18.0 安装程序（安装后自动删除临时文件）
Source: "{#StagingDir}\weasel-0.18.0.0-installer.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall nocompression

; 3. 万象拼音方案、最新词库、Lua 脚本、现代任务栏图标（覆盖更新）
; （Octagram 语法语言模型已改为在 LemonRime 中按需下载，不再打包进安装程序）
Source: "{#StagingDir}\rime-user\*"; DestDir: "{userappdata}\Rime"; Excludes: "*.custom.yaml,custom_phrase.dict.yaml"; Flags: ignoreversion recursesubdirs createallsubdirs
; 4. 用户自定义补丁与短语：默认升级保留个人设置；勾选「全新安装」时覆盖写入最新 LemonRime 无感默认配置
Source: "{#StagingDir}\rime-user\*.custom.yaml"; DestDir: "{userappdata}\Rime"; Flags: onlyifdoesntexist; Tasks: not cleaninstall
Source: "{#StagingDir}\rime-user\*.custom.yaml"; DestDir: "{userappdata}\Rime"; Flags: ignoreversion; Tasks: cleaninstall
Source: "{#StagingDir}\rime-user\custom_phrase.dict.yaml"; DestDir: "{userappdata}\Rime"; Flags: onlyifdoesntexist

[Icons]
Name: "{group}\{#MyAppShortName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\rime-app.ico"
Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"; IconFilename: "{app}\rime-app.ico"
Name: "{autodesktop}\{#MyAppShortName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\rime-app.ico"; Tasks: desktopicon

[Run]
; 1. 静默安装小狼毫 0.18.0
Filename: "{tmp}\weasel-0.18.0.0-installer.exe"; Parameters: "/S"; StatusMsg: "正在安装小狼毫输入法 0.18.0..."; Flags: waituntilterminated
; 2. 执行首次全量部署（仅部署并立即退出，绝不阻塞）
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""{app}\deploy-weasel.ps1"" -UserAppData ""{userappdata}"""; StatusMsg: "正在部署万象拼音词库、语言模型与 Win11 外观（约 10-20 秒）..."; Flags: runhidden waituntilterminated; Tasks: not cleaninstall
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""{app}\deploy-weasel.ps1"" -CleanInstall -UserAppData ""{userappdata}"""; StatusMsg: "正在执行全新清理并部署万象拼音与 Win11 外观（约 10-20 秒）..."; Flags: runhidden waituntilterminated; Tasks: cleaninstall
; 3. 在普通用户会话下非阻塞启动小狼毫算法服务
Filename: "{autopf}\Rime\weasel-0.18.0\WeaselServer.exe"; Flags: nowait runasoriginaluser skipifdoesntexist
; 4. 安装完成后可选启动控制面板
Filename: "{app}\{#MyAppExeName}"; Description: "立即打开 LemonRime 配置中心"; Flags: nowait postinstall skipifsilent runasoriginaluser

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
var
  ResultCode: Integer;
begin
  if CurStep = ssInstall then
  begin
    // 安装释放文件前先安全退出正在运行的小狼毫服务和配置中心（兼容旧名 WeaselTune），避免文件占用
    Exec('taskkill.exe', '/F /IM LemonRime.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Exec('taskkill.exe', '/F /IM WeaselTune.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Exec('taskkill.exe', '/F /IM WeaselServer.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Exec('taskkill.exe', '/F /IM WeaselDeployer.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  ResultCode: Integer;
  Args: String;
  RemoveUser: Boolean;
begin
  if CurUninstallStep = usUninstall then
  begin
    if UninstallSilent then
    begin
      RemoveUser := True;
    end
    else
    begin
      RemoveUser := (MsgBox(
        '是否同时彻底删除用户配置、万象词库与语言模型目录 (%APPDATA%\Rime)？' + #13#10 +
        '选「是」将完整清除所有安装内容；选「否」则保留你的个人词频与配置。',
        mbConfirmation, MB_YESNO) = IDYES);
    end;

    Args := '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + ExpandConstant('{app}\uninstall-all.ps1') + '" -UserAppData "' + ExpandConstant('{userappdata}') + '" -LocalAppData "' + ExpandConstant('{localappdata}') + '"';
    if RemoveUser then
      Args := Args + ' -RemoveUserData';

    Exec('powershell.exe', Args, '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  end;
end;
