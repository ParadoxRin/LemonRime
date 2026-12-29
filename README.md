# 🍋 LemonRime

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](./LICENSE)
[![GitHub Release](https://img.shields.io/github/v/release/ParadoxRin/LemonRime)](https://github.com/ParadoxRin/LemonRime/releases/latest)
[![Platform: Windows 10/11](https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D6.svg)](#一键安装)

为 **Windows 10/11 + 小狼毫（Weasel 0.18）+ 万象拼音（Wanxiang）** 打造的原生风格控制面板与一键安装引导。

**核心目标**：让英文的归英文，让中文的归中文。

**核心机制**：强制中文，纯事件驱动的同步回调 + 每次敲键前的同步兜底，0 常驻进程，无性能损耗和延迟<del>（除非遇到极端奇葩软件反复写入 ascii_mode = true）</del>；<del>CarbonSeek-v0.1-Flash 主动调优，拒绝 JEPA 时刻</del>。

> Windows 的 `OPENCLOSE` / `IME_CMODE_NATIVE` 状态位乱作一团，系统组件与各类应用（密码框、终端、游戏、Electron/UWP 窗口等）随时都可能通过外部 API、`InputScope` 或上下文重建篡改输入状态，CJK 输入法们苦不堪言。<del>没有 Windows 糟糕的输入法逻辑，本项目也就不会存在了啊，感叹</del>
>
> LemonRime 的思路是彻底放弃在单一中文输入法内部维护中英双态：英文交由系统原生 `ENG` 键盘负责，中文则通过 Rime 在引擎层实时拦截外部篡改、锁死纯中文模式，在 Windows 上还原类似 macOS 独立输入源的确定性体验。

---

## 📦 一键安装

前往 [GitHub Releases](https://github.com/ParadoxRin/LemonRime/releases/latest) 下载 `LemonRime-Win11-Setup.exe` 双击运行，即可全自动完成安装与部署。

> [!NOTE]
> **安全提示**：本项目为个人开源项目，未购买商业代码签名证书。若首次运行遇到 Windows SmartScreen 提示，点击 **「更多信息 → 仍要运行」** 即可。Release 页附有完整 **SHA-256 校验值**，本仓库**源码完全开源，支持自行审计与编译**。

| 内置组件 | 说明 |
| :--- | :--- |
| **小狼毫引擎 `Weasel 0.18.0`** | 静默安装并注册 Windows TSF 输入法，自动完成首次部署（默认升级保留个人配置；安装向导支持勾选 **「全新安装」** 重置为无感默认设置） |
| **万象拼音 + 全部 14 个官方词库** | 默认启用 7 个核心词库；另已预置**医学、化学、药品、物种、台风、方言、诗词** 7 个专业词库 |
| **Octagram 语法模型（按需下载）** | 已从安装包移出，如需长句整句预测，在控制台「词库与特性」选择直连或国内镜像源点击 **「下载并启用」** 即可一键下载并自动部署 |
| **Win11 微软拼音明/暗双皮肤** | 像素级对齐同心圆角、独立候选槽距、选中竖条 `❙`、彩色 Emoji 字体回退链与灰度抗锯齿（比 Rime 自带的好看） |
| **全新透明图标体系** | 应用、窗口、快捷方式与 Windows 任务栏输入法本体采用**透明 3D 柠檬 🍋**；任务栏中英状态采用与系统 `ENG` 一致的无底框纯文字 **`CN` / `EN`** |
| **完整卸载程序** | 在 Windows **设置 → 应用 → 已安装的应用** 搜索 **`LemonRime`** 即可卸载，一键停服、恢复 TSF 默认图标、静默卸载小狼毫并可选彻底清理 `%APPDATA%\Rime` |

### 使用方式
- 建议在 Windows **设置 → 时间和语言 → 语言和区域** 中保留/添加 **英语（美国）`ENG`** 键盘。
- 日常使用 `Win + Space`（或 `Alt + Shift`）在 **系统原生 `ENG` 键盘** 与 **纯中文小狼毫** 之间切换；临时输入带符号的英文片段（如 `my-app`、`user@`）可直接敲拼音加半角符号上屏，无需切输入法。

---

## ✨ 核心特性

### 1. 纯离线
- 除手动按需下载 Octagram 语言模型外，**无任何后台联网行为**，关闭控制台即退出。

### 2. 外观热生效 & 实时候选框模拟器
- 调整皮肤配色、字体、字号、圆角、边距、投影等外观参数时，直接热补丁 `build/weasel.yaml` 并轻量重载 `WeaselServer`，0.4 秒即时生效，无需等待全量词库编译。
- 完整覆盖小狼毫 0.18 `style` / `style/layout` 参数，按 `HorizontalLayout` 几何公式实时预览；自动枚举本机字体并将 `Segoe UI Emoji` 置于 `Segoe UI Symbol` 之前，确保彩色 Emoji 正常显示。
- 遵循 WinUI 3 / Fluent Design 风格，自动跟随 Windows 深/浅色模式；存在未部署修改时关闭窗口会触发变更提示，支持顶部栏一键重启 Rime 或恢复出厂默认。

### 3. 中文护栏 & 仿微软拼音半角符号保留英文
- **锁定纯中文模式（`force_chinese.lua`）**：引擎层实时拦截 Windows TSF / 密码框 / 任务栏误点导致的中英乱跳，开启前自动检测是否已安装系统 `ENG` 键盘防锁死。
- **半角符号保留英文（`ascii_symbol_keep.lua`）**：打完拼音直接按 `- / @ # % & * + = |` 等半角符号时，原样保留拼音作为英文上屏（如 `my-app`、`user@`）；中文全角标点（`，。！？；：“”（）` 等）照常上屏中文。

### 4. 洁净部署与词库管理
- **洁净部署**：每次部署自动停服、清理 `user.yaml` 残留开关记忆与 `build/*.yaml` 缓存，彻底避免反复开关配置失效粘滞。
- **词库管理**：14 个万象官方词库可视化启停；Emoji 候选自动顺延第 3 位并去重（`emoji_pos3.lua`）；内置 0 依赖外部词库导入器，支持直接导入搜狗 `.scel` / 百度 `.bdict` / Rime `.dict.yaml` / `.txt` 并自动补全万象带声调拼音。

### 5. 本地快照、Diff 审查与离线迁移
- 每次保存自动生成时间戳快照，支持逐行 Diff 比对、一键回滚、**单条删除 / 一键清空**，以及 `.zip` 离线配置迁移包一键导出与导入。

---

## 🛠️ 开发与构建指南

### 前置环境
- **Node.js** `v20+`
- **Rust Toolchain**（`rustup` / `cargo`）
- **Microsoft C++ Build Tools**（勾选「使用 C++ 的桌面开发」）
- **Inno Setup 6**（仅制作一键安装引导 `LemonRime-Win11-Setup.exe` 时需要）

### 本地开发与测试
```powershell
git clone https://github.com/ParadoxRin/LemonRime.git
cd LemonRime
npm install

# 前端类型检查
npx tsc --noEmit

# 启动开发环境（前端热更新 + Rust 后端）
npm run tauri dev

# 运行 Rust 后端单元测试（32 项）
cd src-tauri
cargo test --lib
```

### 编译单文件版与制作安装包
```powershell
# 生成单文件便携版：src-tauri/target/release/LemonRime.exe
npm run build:portable
```
一键安装包脚本位于 `extras/win11-wanxiang/Rime-Wanxiang-Win11.iss`（配套同目录下的 `deploy-weasel.ps1`、`uninstall-all.ps1`、皮肤补丁与图标，使用 Inno Setup 6 `ISCC.exe` 编译）。

---

## 📝 项目状态与后续计划

- **主版本**：趁着圣诞节假期冲刺了一会儿，原版本的 Bug 修得差不多了，路线基本锁定为当前状态。只要 Windows 的 TSF 相关机制没有大变动，这边就进入日常维护与小修小改阶段，遇到问题欢迎提 Issue。
- **Linux 计划**：计划把 Debian / Arch 版本的懒人包提上日程。
- **实验探索**：接下来想研究一下日文的 Mozc（直接接管 `ITfCompartmentEventSink` 会舒服不少）和 `libchewing`，也想试试用 `WH_KEYBOARD_LL` 加全局钩子；不过真正从底层接管 TSF 的工作量巨大，实验版恐怕永远都会是 Alpha 吧（笑）。

告一段落，随心取用吧 w —— 完结撒柠檬 🍋🍋🍋🍋

---

## 📄 开源许可与致谢

本项目基于 [harry10086/WeaselTune](https://github.com/harry10086/WeaselTune) 二次开发，采用 **GNU General Public License v3.0 (GPL-3.0)** 开源协议，详见根目录 [LICENSE](./LICENSE)。欢迎基于 GPL-3.0 协议自由使用、修改或向上游回传合并，禁止闭源商用，所有引用与二次分发请保留本仓库出处声明并继续以 GPL-3.0 开源。

- 非常感谢 [harry10086/WeaselTune](https://github.com/harry10086/WeaselTune) 的开源，久旱逢甘霖了，不用从头搭建基础架构，轻松很多。
- 感谢 [hchunhui/librime-lua](https://github.com/hchunhui/librime-lua) 与 [rime/weasel 社区](https://github.com/rime/weasel/issues) 分享的引擎层对抗 Windows TSF 自动切英文方案（`ascii_composer` 禁用内部切换键 + `lua_processor` 实时锁定 `ascii_mode`），让「锁定纯中文模式」得以 0 常驻进程直接治本。
- 感谢 [Rime / 小狼毫 (Weasel)](https://github.com/rime/weasel) 与 [万象拼音 (rime-wanxiang)](https://github.com/amzxyz/rime-wanxiang)。
- 感谢 [aoguai/rime_kaomoji_dict](https://github.com/aoguai/rime_kaomoji_dict)（MIT License）提供的高质量开源颜文字词库素材。
