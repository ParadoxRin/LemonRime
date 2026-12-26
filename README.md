## 📄 开源许可与致谢

- 非常感谢harry10086的开源，久旱逢甘霖了，况且一时半会儿没那么多钱用付费模型，一半ai一半手搓吧
- 暂时没有制作Debian/Arch版本的想法，不过核心是rust移植起来应该比较方便
- 本项目基于 [harry10086/WeaselTune](https://github.com/harry10086/WeaselTune) 二次开发，沿用原仓库开源协议（详见 `LICENSE`）。
- 感谢 [Rime / 小狼毫 (Weasel)](https://github.com/rime/weasel) 与 [万象拼音 (rime-wanxiang)](https://github.com/amzxyz/rime-wanxiang)。

# WeaselTune (Win11 万象拼音定制版)

基于 [harry10086/WeaselTune](https://github.com/harry10086/WeaselTune) 二次定制，专为 **Windows 11 + 小狼毫（Weasel 0.18+）+ 万象拼音（Wanxiang）** 打造的纯离线原生风格控制面板与一键安装方案。

核心目标是提供一套开箱即用、体验接近 **macOS 风格（系统级 Rime / ENG 切换、彻底杜绝分程序自动跳中英文）** 外观完全照抄 **Windows 11 原生微软拼音** 的中文输入替代方案。

其实这才是目的，微软输入法的中英文自动切换太折磨人了，临时输入英文的话直接在候选框里面显示或者直接回车就好了，何必再出一个英文输入，真要长时间英文输入何不使用ENG输入法，每次在ENG和微软拼音的zh/en中间来回切换，比那USB接头还难搞！！！！！！！

p.s.这个软件还是选择了更改Rime的.yaml文件的方案，不过是定制和特化的版本，所以不用担心折腾会出现问题，因为就没有多少折腾的余地，不过是改改设置和自定义一些东西而已，我还挺满意自己设置的仿Windows风格的候选框，比Rime自带的好

---

## 📦 一键安装（推荐）
p.s.安装包比较大，（主要是做预测的Octagram语法语言模型，精简掉的话大约是40mib，不想提供联网功能，嫌占用多在设置里面关掉就可以），因此Windows Defender 实时扫描 + SmartScreen 校验会占用比较久的时间，9700x的话在5秒内是可以打开的，如果我要做那种快速打开的的话就应该是引导程序以及外挂.bin数据包，但是那样子比较麻烦就没做

前往 [Releases](https://github.com/ParadoxRin/WeaselTune/releases/tag/v1.0.0-win11) 下载 `Rime-Wanxiang-Win11-Setup.exe` 双击运行，即可自动完成全套部署：

- **小狼毫输入法 `Weasel 0.18.0`**：静默安装并注册 Windows TSF 输入法。
- **万象拼音 `Base v18.4.2` + 全量词库 + 语法模型**：内置 18 个官方词库表与 `wanxiang-lts-zh-hans.gram` Octagram 上下文语言模型。
- **离线控制面板 `WeaselTune`**：装完即可在开始菜单打开，关闭窗口即彻底退出，无后台常驻进程。
- **完整卸载程序**：在 Windows **设置 → 应用 → 已安装的应用** 中搜索 **`WeaselTune`** 即可卸载，一键停止服务、静默卸载小狼毫、清除快捷方式，并可选彻底删除 `%APPDATA%\Rime`。

---

## ✨ 核心特性

1. **Windows 11 文件资源管理器风格原生 UI**：
   - 主要是避免界面混乱和杂乱，删除了不少不必要的注释，同一种意思的标题和注释放在一起容易让人找不到关键点，保留功能性描述就好
   - 采用 WinUI 3 / Fluent Design 视觉规范（面包屑地址栏、三组六页侧边导航、可点击底部状态栏、原生字体与开关控件）（并且调整了一些开关的逻辑，更加符合直觉）
   - 自动跟随 Windows 深色 / 浅色模式并同步原生窗口标题栏配色，无在线字体加载，无后台常驻。（这里就是WeaselTune原本的功能）

2. **纯离线、专注万象拼音与手动中英切换**：
   - 移除在线方案商店、联网词典同步、打字统计与分程序自动切英文规则（彻底禁用 `app_options` 默认注入，默认开启 `global_ascii: true`）。
   - 适配「系统保留 Rime + ENG 两个输入法」的 macOS 风格习惯，Rime 内部不再因切换终端、IDE 等窗口而意外跳转英文。

3. **全量小狼毫 0.18 与万象模块可视化配置**：
   - 完整覆盖小狼毫 43 项 `style` / `style/layout` 参数与万象拼音 34 个功能模块。
   - **词库与特性**：可视化管理 Octagram 语法模型、`user_predict` 预测模式、常用开关、官方 14 个主词典子表勾选挂载、折叠式模糊音与快捷指令开关。
   - **中英文与按键**：精细配置 `Shift_L` / `Shift_R` / `Caps_Lock` 行为、翻页键（完整覆写 `key_binder/bindings` 杜绝残留）、选词键与 `switcher/hotkeys`。
   - **自定义短语**：兼容读取与编辑万象原生 `custom_phrase.dict.yaml`。

---

## 🛠️ 开发与构建指南 （应该比较完善了，有需要的留个star就好了）

### 1. 前置环境
- **Node.js** `v20+`
- **Rust Toolchain**（`rustup` / `cargo`）
- **Microsoft C++ Build Tools**（勾选「使用 C++ 的桌面开发」）
- **Inno Setup 6**（仅在制作一键安装包 `Rime-Wanxiang-Win11-Setup.exe` 时需要）

### 2. 安装依赖与运行
```powershell
git clone https://github.com/ParadoxRin/WeaselTune.git
cd WeaselTune
npm install

# 本地开发（前端热更新 + Rust 后端）
npm run tauri dev

# 运行 Rust 后端单元测试（27 项）
cd src-tauri
cargo test --lib
```

### 3. 编译单文件版与制作一键安装包
```powershell
# 生成单文件便携版：src-tauri/target/release/WeaselTune.exe
npm run build:portable
```
如需打包完整 Windows 安装引导程序，可参考 `extras/win11-wanxiang/Rime-Wanxiang-Win11.iss`（搭配同目录下的 `deploy-weasel.ps1`、`uninstall-all.ps1`、皮肤补丁与图标，使用 Inno Setup 6 `ISCC.exe` 编译）。

---

## 📂 项目结构

```text
WeaselTune/
├── src-tauri/                          # Rust 后端（Tauri 2）
│   └── src/
│       ├── patcher.rs                  # Rime *.custom.yaml 无损补丁引擎与 ABGR 解析
│       ├── detector.rs                 # 小狼毫环境、方案与词库探测
│       ├── deployer.rs                 # WeaselDeployer 静默部署调用
│       ├── phrases.rs                  # custom_phrase.dict.yaml / .txt 读写
│       ├── backup.rs                   # 本地时间戳备份与 Diff 回滚
│       └── lib.rs                      # Tauri IPC、系统主题同步与 27 项单元测试
├── src/                                # React + TypeScript 前端（Win11 Fluent UI）
│   ├── App.tsx                         # 资源管理器风格壳层与深浅色同步
│   ├── index.css                       # WinUI 3 Fluent 样式变量与控件
│   └── components/
│       ├── DashboardView.tsx           # 仪表盘与快捷入口
│       ├── KeysView.tsx                # 中英文切换与按键绑定
│       ├── WanxiangCoreView.tsx        # 万象语言模型、开关、官方词库与模糊音
│       ├── WanxiangQuickCmdsCard.tsx   # 万象快捷指令开关与触发键
│       ├── WanxiangAdvancedCard.tsx    # 万象高级模块覆写
│       ├── PhrasesView.tsx             # 自定义短语管理
│       ├── AppearanceView.tsx          # 外观皮肤、字体与布局参数
│       ├── CandidatePreview.tsx        # 实时候选框模拟器与真机测试框
│       └── BackupDiffView.tsx          # 本地快照 Diff 审查与回滚
└── extras/win11-wanxiang/              # Win11 定制版配套资产
    ├── win11-ms-pinyin.weasel.custom.yaml  # Win11 微软拼音明/暗双皮肤补丁
    ├── default.custom.yaml             # 全局输入与按键默认补丁
    ├── wanxiang.custom.yaml            # 万象拼音调优补丁
    ├── icons/                          # 多分辨率图标 （有需要的自己画个图标改一下）
    ├── deploy-weasel.ps1               # 安装后自动部署脚本
    ├── uninstall-all.ps1               # 一键完整卸载脚本
    └── Rime-Wanxiang-Win11.iss         # Inno Setup 6 安装包脚本
```


