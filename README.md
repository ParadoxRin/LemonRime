## 📄 开源许可与致谢

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](./LICENSE)

- 非常感谢harry10086的开源，久旱逢甘霖了，况且一时半会儿没那么多钱用付费模型，一半ai一半手搓吧
- 暂时没有制作Debian/Arch版本的想法，不过核心是rust移植起来应该比较方便
- 本项目基于 [harry10086/WeaselTune](https://github.com/harry10086/WeaselTune) 二次开发，采用 **GNU General Public License v3.0 (GPL-3.0)** 开源协议，详见根目录 [LICENSE](./LICENSE)。欢迎基于 GPL-3.0 协议自由使用、修改或向上游回传合并，禁止闭源商用，所有引用与二次分发请保留本仓库出处声明并继续以 GPL-3.0 开源。
- 感谢 [Rime / 小狼毫 (Weasel)](https://github.com/rime/weasel) 与 [万象拼音 (rime-wanxiang)](https://github.com/amzxyz/rime-wanxiang)。

---

# 🍋 WeaselTune（Win11 万象拼音定制版）

基于 [harry10086/WeaselTune](https://github.com/harry10086/WeaselTune) 深度定制，专为 **Windows 11 + 小狼毫（Weasel 0.18）+ 万象拼音（Wanxiang）** 打造的纯离线原生风格控制面板与一键安装引导。

核心目标：用一套**开箱即用、零折腾、外观 1:1 复刻 Windows 11 微软拼音**的本地 Rime 输入法，替代微软拼音令人抓狂的中英文自动乱跳——配合系统保留 `Rime` + `ENG` 两个输入法，实现接近 **macOS** 的干净中英切换体验。

> 其实这才是目的，微软输入法的中英文自动切换太折磨人了，临时输入英文的话直接在候选框里面显示或者直接回车就好了，何必再出一个英文输入，真要长时间英文输入何不使用 ENG 输入法，每次在 ENG 和微软拼音的 zh/en 中间来回切换，比那 USB 接头还难搞！

---

## 🖼️ 界面预览

### 外观与渲染（1:1 实时候选框模拟器 + Win11 微软拼音双皮肤）
![外观与渲染](./docs/screenshots/appearance.png)

### 仪表盘（运行环境与一键部署）
![仪表盘](./docs/screenshots/dashboard.png)

### 中英文与按键（精细中英切换键与万象组合快捷键）
![中英文与按键](./docs/screenshots/keys.png)

### 词库与特性（语言模型按需下载、常用开关与词库挂载）
![词库与特性](./docs/screenshots/wanxiang.png)

---

## 📦 一键安装（约 47 MB · 开箱即用）

前往 [GitHub Releases](https://github.com/ParadoxRin/WeaselTune/releases/latest) 下载 `Rime-Wanxiang-Win11-Setup.exe` 双击运行，即可全自动完成安装与部署：

> **安全提示**：本项目为个人开源项目，未购买商业代码签名证书。若首次运行遇到 Windows SmartScreen 提示，点击 **「更多信息 → 仍要运行」** 即可。Release 页附有完整 **SHA-256 校验值**，本仓库**源码完全开源，支持自行审计与编译**。

| 内置组件 | 说明 |
| :--- | :--- |
| **小狼毫引擎 `Weasel 0.18.0`** | 静默安装并注册 Windows TSF 输入法，自动完成首次全量部署（未检测到系统 `ENG` 键盘时自动放开 Shift 切换防变砖） |
| **万象拼音 + 全部 14 个官方词库** | 默认启用 7 个核心词库；另已预置**医学、化学、药品、物种、台风、方言、诗词** 7 个专业词库（默认不勾选以保持轻快，需要时随时打勾即用） |
| **Octagram 语法模型（按需下载）** | 已从安装包移出（节省 ~366 MB），如需长句整句预测，在控制台「词库与特性」选择直连或国内镜像源点击 **「下载并启用」** 即可一键下载并自动部署 |
| **Win11 微软拼音明/暗双皮肤** | 像素级对齐同心圆角、独立候选槽距、选中竖条 `❙`、彩色 Emoji 字体回退链与灰度抗锯齿 |
| **全新透明图标体系** | 应用、窗口、快捷方式与 Windows 任务栏输入法本体采用**透明 3D 柠檬 🍋**；任务栏中英状态采用与系统 `ENG` 一致的无底框纯文字 **`CN` / `EN`** |
| **完整卸载程序** | 在 Windows **设置 → 应用 → 已安装的应用** 搜索 **`WeaselTune`** 即可卸载，一键停服、恢复 TSF 默认图标、静默卸载小狼毫并可选彻底清理 `%APPDATA%\Rime` |

---

## ✨ 核心特性

### 1. 纯离线无后台常驻
- 彻底移除在线方案商店、联网词典同步、打字统计、上游自动更新检查与分程序自动切英文规则（默认 `app_options: {}`、`global_ascii: false`）（不然上游一更新这个软件就被覆盖）
- 除手动点击「下载并启用」Octagram 语言模型外，**无任何后台联网行为**；关闭控制台窗口即彻底退出，无后台常驻进程

### 2. 极速外观热生效 + BIOS 式防误关守卫
- **外观 0.4 秒即时生效**：调整皮肤配色、字体、字号、圆角、边距、投影等外观参数时，直接热补丁 `build/weasel.yaml` 并轻量重载 `WeaselServer`，无需等待十几秒的全量词库编译，右下角轻提示「修改成功」
- **BIOS 级防误关弹窗**：修改了词库、按键、快捷指令等需要完整部署的设置后，未部署直接关闭窗口时将弹出修改清单，提供「继续编辑 / 放弃修改 / 保存并重新部署」三选一
- **顶部快捷维护按钮**：提供「按当前配置重启 Rime」与下拉「恢复默认配置（Win11 标准版）」，一键自救

### 3. Windows 11 资源管理器风格原生控制台
- 遵循 WinUI 3 / Fluent Design 视觉规范（顶部面包屑地址栏、三组六页左侧导航、可点击底部状态栏）（工具嘛，就该有工具的样子）
- 自动跟随 Windows 系统浅色 / 深色模式并同步原生窗口标题栏配色

### 4. 1:1 高精度实时候选框模拟器 & 外观调优
- 完整覆盖小狼毫 0.18 `style` / `style/layout` 参数（`mark_text`、`hilite_padding_x/y`、8 位含透明度 `shadow_color`、`hilited_label_color`、`page_size` 等）
- 模拟器按小狼毫 `HorizontalLayout` 几何公式与高 DPI 像素对齐实时渲染（这里已经尽力了，实时渲染不难，难的是对照小狼毫的样子用CSS渲染出来，Direct2D调用好麻烦）
- 字体库仅枚举本机真实已安装字体（`HKLM` + `HKCU`），自动清理字重后缀并将 `Segoe UI Emoji` 置于 `Segoe UI Symbol` 之前，确保彩色 Emoji 正常显示

### 5. 词库挂载、Emoji 顺位优化与外部词库导入（支持搜狗 `.scel` / 百度 `.bdict`）
- **14 个万象官方词库**可视化勾选启停，即时写入 `wanxiang.dict.yaml`
- **Emoji 智能排第 3 位 + 自动去重**：开启 Emoji 候选时自动注入 `emoji_pos3.lua`，将主 Emoji 顺延至第 3 位（前两位留给正文词）、过滤相近重复表情，同时保持 `/ebq` 专用表情模式原样透传
- **内置外部词库导入器（0 外部依赖）**：直接导入 **搜狗细胞词库（`.scel`）**、**百度分类词库（`.bdict`）**、**Rime 词库（`.dict.yaml`）** 与 **纯文本（`.txt`）**；部署时自动根据万象单字表补全带声调拼音（界面清晰标注「非官方」与多音字提示）并挂载生效，支持随时勾选启停或删除

### 6. 精细按键控制、强制中文护栏与本地快照
- **中英文与按键**：提供「强制锁定纯中文模式」独立开关（开启前自动检测 Windows 是否已安装 `ENG` 英文键盘，防止无英文输入法时被锁死），并支持自定义 `Shift_L` / `Shift_R` / `Caps_Lock` / `Ctrl` 与万象组合快捷键
- **自定义短语**：聚焦万象 `custom_phrase.dict.yaml` 增删改查与一键同步部署
- **本地备份与恢复**：每次保存自动生成时间戳快照，支持逐行 Diff 审查、一键回滚与离线 `.zip` 配置迁移包导入导出

---

## 🛠️ 开发与构建指南

### 前置环境
- **Node.js** `v20+`
- **Rust Toolchain**（`rustup` / `cargo`）
- **Microsoft C++ Build Tools**（勾选「使用 C++ 的桌面开发」）
- **Inno Setup 6**（仅制作一键安装引导 `Rime-Wanxiang-Win11-Setup.exe` 时需要）

### 本地开发与测试
```powershell
git clone https://github.com/ParadoxRin/WeaselTune.git
cd WeaselTune
npm install

# 前端类型检查
npx tsc --noEmit

# 启动开发环境（前端热更新 + Rust 后端）
npm run tauri dev

# 运行 Rust 后端单元测试（31 项）
cd src-tauri
cargo test --lib
```

### 编译单文件版与制作安装包
```powershell
# 生成单文件便携版：src-tauri/target/release/WeaselTune.exe
npm run build:portable
```
一键安装包脚本位于 `extras/win11-wanxiang/Rime-Wanxiang-Win11.iss`（配套同目录下的 `deploy-weasel.ps1`、`uninstall-all.ps1`、皮肤补丁与图标，使用 Inno Setup 6 `ISCC.exe` 编译）。

---

## 📂 项目结构

```text
WeaselTune/
├── src-tauri/                          # Rust 后端（Tauri 2）
│   └── src/
│       ├── patcher.rs                  # Rime *.custom.yaml 无损补丁、万象声调补全与 .scel/.bdict 解析
│       ├── detector.rs                 # 小狼毫环境、方案与词库探测
│       ├── deployer.rs                 # WeaselDeployer 静默部署调用
│       ├── phrases.rs                  # custom_phrase.dict.yaml / .txt 读写
│       ├── backup.rs                   # 本地时间戳备份、Diff 对比与迁移包
│       ├── schema_store.rs             # Octagram 语言模型按需流式下载
│       └── lib.rs                      # Tauri IPC、系统主题/ENG 探测与 31 项单元测试
├── src/                                # React + TypeScript 前端（Win11 Fluent UI）
│   ├── App.tsx                         # 资源管理器风格壳层与深浅色同步
│   ├── index.css                       # WinUI 3 Fluent 样式变量与控件
│   └── components/
│       ├── DashboardView.tsx           # 仪表盘与快捷入口
│       ├── KeysView.tsx                # 中英文切换、万象组合快捷键与标点映射
│       ├── WanxiangCoreView.tsx        # 语言模型、常用开关、14 官方词库与外部词库导入
│       ├── WanxiangQuickCmdsCard.tsx   # 万象快捷指令开关与触发键
│       ├── WanxiangAdvancedCard.tsx    # 万象 12 个扩展高级模块覆写
│       ├── PhrasesView.tsx             # 自定义短语管理
│       ├── AppearanceView.tsx          # 外观皮肤、本机字体与布局参数
│       ├── CandidatePreview.tsx        # 1:1 实时候选框模拟器与真机对照框
│       └── BackupDiffView.tsx          # 本地快照 Diff 审查、回滚与迁移包
└── extras/win11-wanxiang/              # Win11 定制版安装引导配套资产
    ├── win11-ms-pinyin.weasel.custom.yaml  # Win11 微软拼音明/暗双皮肤补丁
    ├── default.custom.yaml             # 全局输入与按键默认补丁
    ├── wanxiang.custom.yaml            # 万象拼音默认调优补丁
    ├── icons/                          # 3D 柠檬应用图标与纯文字 CN / EN 状态图标
    ├── lua/wanxiang/emoji_pos3.lua     # Emoji 候选顺延第 3 位与去重 Lua 过滤器
    ├── deploy-weasel.ps1               # 安装后自动部署、字体自愈、ENG 安全检查与 TSF 图标注册脚本
    ├── uninstall-all.ps1               # 一键完整卸载脚本
    └── Rime-Wanxiang-Win11.iss         # Inno Setup 6 安装包脚本
```
