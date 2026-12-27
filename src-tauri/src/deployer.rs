use serde::{Deserialize, Serialize};
use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use crate::detector::detect_weasel_paths;

static FAST_RELOAD_LOCK: Mutex<()> = Mutex::new(());

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DeployResult {
    pub success: bool,
    pub message: String,
    pub deployer_used: String,
}

// 全局互斥状态，防止并发多次调用 WeaselDeployer 导致死锁或文件争抢
static IS_DEPLOYING: AtomicBool = AtomicBool::new(false);

struct DeployGuard;
impl Drop for DeployGuard {
    fn drop(&mut self) {
        IS_DEPLOYING.store(false, Ordering::SeqCst);
    }
}

/// 执行 WeaselDeployer 命令（支持 /deploy 和 /sync 等参数），带互斥锁与超时保护
pub fn run_weasel_command(
    arg: &str,
    custom_deployer: Option<String>,
    success_msg: &str,
) -> DeployResult {
    // 1. 尝试获取互斥锁。如果已有部署任务正在进行，直接返回提示，避免重复执行争抢锁
    if IS_DEPLOYING
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return DeployResult {
            success: false,
            message: "小狼毫部署程序正在后台执行中，请耐心等待完成，请勿频繁重复点击！".to_string(),
            deployer_used: String::new(),
        };
    }

    let _guard = DeployGuard;

    let deployer_path = if let Some(p) = custom_deployer {
        if !p.trim().is_empty() && std::path::Path::new(&p).exists() {
            p
        } else {
            let (_, _, detected) = detect_weasel_paths();
            detected.unwrap_or_default()
        }
    } else {
        let (_, _, detected) = detect_weasel_paths();
        detected.unwrap_or_default()
    };

    if deployer_path.is_empty() || !std::path::Path::new(&deployer_path).exists() {
        return DeployResult {
            success: false,
            message: "未找到 WeaselDeployer.exe 部署程序，请检查小狼毫安装路径".to_string(),
            deployer_used: String::new(),
        };
    }

    // 2. 构造并启动子进程，设置 Windows CREATE_NO_WINDOW 标志避免控制台弹窗与标准流挂起
    let mut cmd = Command::new(&deployer_path);
    if let Some(parent) = std::path::Path::new(&deployer_path).parent() {
        cmd.current_dir(parent);
    }
    cmd.arg(arg);

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
    }

    let mut child = match cmd.spawn() {
        Ok(c) => c,
        Err(e) => {
            return DeployResult {
                success: false,
                message: format!("无法启动部署程序进程: {}", e),
                deployer_used: deployer_path,
            };
        }
    };

    // 3. 超时循环等待（小狼毫部署可能需重新编译词库，设置 45 秒超时上限），绝不永久阻塞主线程
    let start = Instant::now();
    let timeout = Duration::from_secs(45);
    let exit_status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) => {
                if start.elapsed() >= timeout {
                    let _ = child.kill();
                    return DeployResult {
                        success: false,
                        message: "小狼毫部署超时（已等待超过 45 秒）。可能因输入法文件被某些程序独占占用，已自动停止等待。".to_string(),
                        deployer_used: deployer_path,
                    };
                }
                std::thread::sleep(Duration::from_millis(150));
            }
            Err(e) => {
                return DeployResult {
                    success: false,
                    message: format!("等待部署进程退出时出错: {}", e),
                    deployer_used: deployer_path,
                };
            }
        }
    };

    if exit_status.success() {
        DeployResult {
            success: true,
            message: success_msg.to_string(),
            deployer_used: deployer_path,
        }
    } else {
        DeployResult {
            success: false,
            message: format!("部署程序返回非零退出代码: {}", exit_status),
            deployer_used: deployer_path,
        }
    }
}

pub fn trigger_deploy(custom_deployer: Option<String>) -> DeployResult {
    run_weasel_command(
        "/deploy",
        custom_deployer,
        "重新部署指令已成功发送给小狼毫，配置与词库已刷新！",
    )
}

fn find_weasel_server_exe() -> Option<std::path::PathBuf> {
    let (_, _, detected) = detect_weasel_paths();
    let deployer_path = detected?;
    let parent = std::path::Path::new(&deployer_path).parent()?;
    let server_exe = parent.join("WeaselServer.exe");
    if server_exe.exists() {
        Some(server_exe)
    } else {
        None
    }
}

/// 带超时保护的 `WeaselServer.exe /q` 优雅退出，避免跨权限或 IPC 卡死时永久阻塞线程
fn run_weasel_quit_with_timeout(server_exe: &std::path::Path, timeout_ms: u64) {
    let mut quit_cmd = Command::new(server_exe);
    if let Some(parent) = server_exe.parent() {
        quit_cmd.current_dir(parent);
    }
    quit_cmd.arg("/q");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        quit_cmd.creation_flags(0x08000000);
    }
    if let Ok(mut child) = quit_cmd.spawn() {
        let start = Instant::now();
        let timeout = Duration::from_millis(timeout_ms);
        loop {
            match child.try_wait() {
                Ok(Some(_)) => break,
                Ok(None) => {
                    if start.elapsed() >= timeout {
                        let _ = child.kill();
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(30));
                }
                Err(_) => break,
            }
        }
    }
}

/// 静默停止 WeaselServer.exe，释放 lunar.db / *.gram 等内存映射文件句柄（避免 Windows os error 1224）
pub fn stop_weasel_server() -> bool {
    let Some(server_exe) = find_weasel_server_exe() else {
        return false;
    };
    run_weasel_quit_with_timeout(&server_exe, 2000);
    std::thread::sleep(Duration::from_millis(300));
    true
}

/// 强制停止并重新启动 WeaselServer.exe（按当前磁盘配置彻底重启小狼毫服务）
pub fn force_restart_weasel_server() -> DeployResult {
    if IS_DEPLOYING
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return DeployResult {
            success: false,
            message: "小狼毫部署或重启任务正在进行中，请稍候".to_string(),
            deployer_used: String::new(),
        };
    }
    let _guard = DeployGuard;
    let Some(server_exe) = find_weasel_server_exe() else {
        return DeployResult {
            success: false,
            message: "未找到 WeaselServer.exe，请检查小狼毫是否已安装".to_string(),
            deployer_used: String::new(),
        };
    };

    // 1. 先发送官方 /q 优雅退出（带 2 秒超时兜底）
    run_weasel_quit_with_timeout(&server_exe, 2000);
    std::thread::sleep(Duration::from_millis(200));

    // 2. 兜底强杀可能卡住的 WeaselServer.exe 进程
    let mut kill_cmd = Command::new("taskkill");
    kill_cmd.args(["/F", "/IM", "WeaselServer.exe"]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        kill_cmd.creation_flags(0x08000000);
    }
    let _ = kill_cmd.status();
    std::thread::sleep(Duration::from_millis(160));

    // 3. 重新拉起 WeaselServer.exe
    start_weasel_server();

    DeployResult {
        success: true,
        message: "已按当前配置强制重启小狼毫服务！".to_string(),
        deployer_used: server_exe.to_string_lossy().to_string(),
    }
}

/// 极速热刷新 WeaselServer.exe（用于外观直接写入 build/weasel.yaml 后立即生效，~0.25s）
/// 使用互斥锁串行排队，确保连续快速修改外观时最后一次改动绝不被跳过
pub fn fast_reload_weasel_server() -> bool {
    let _serial = FAST_RELOAD_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    let wait_start = Instant::now();
    while IS_DEPLOYING
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        if wait_start.elapsed() >= Duration::from_secs(3) {
            return false;
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    let _guard = DeployGuard;
    let Some(server_exe) = find_weasel_server_exe() else {
        return false;
    };
    run_weasel_quit_with_timeout(&server_exe, 2000);
    std::thread::sleep(Duration::from_millis(160));
    start_weasel_server();
    true
}

/// 静默独立拉起 WeaselServer.exe 服务
pub fn start_weasel_server() {
    let Some(server_exe) = find_weasel_server_exe() else {
        return;
    };
    let mut start_cmd = Command::new(&server_exe);
    if let Some(parent) = server_exe.parent() {
        start_cmd.current_dir(parent);
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // DETACHED_PROCESS | CREATE_NO_WINDOW
        start_cmd.creation_flags(0x08000008);
    }
    let _ = start_cmd.spawn();
}

/// RAII 守卫：确保即使解压/写入中途提前返回 Err，WeaselServer.exe 也会被自动拉起
pub struct WeaselServerResumeGuard {
    active: bool,
}

impl WeaselServerResumeGuard {
    pub fn new(paused: bool) -> Self {
        Self { active: paused }
    }

    pub fn disarm(&mut self) {
        self.active = false;
    }
}

impl Drop for WeaselServerResumeGuard {
    fn drop(&mut self) {
        if self.active {
            start_weasel_server();
        }
    }
}
