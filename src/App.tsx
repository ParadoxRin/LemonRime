import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import packageJson from '../package.json';
import {
  EnvironmentStatus,
  UnifiedFullConfig,
  ColorSchemeItem,
  CustomPhraseItem,
  BackupSnapshot,
  DeployResult,
  DiffItem,
} from './types';
import { DashboardView } from './components/DashboardView';
import { AppearanceView } from './components/AppearanceView';
import { WanxiangCoreView } from './components/WanxiangCoreView';
import { KeysView } from './components/KeysView';
import { PhrasesView } from './components/PhrasesView';
import { BackupDiffView } from './components/BackupDiffView';
import {
  LayoutDashboard,
  Palette,
  Sparkles,
  Download,
  Keyboard,
  BookA,
  Monitor,
  History,
  FolderOpen,
  RefreshCw,
  Save,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  ExternalLink,
} from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [env, setEnv] = useState<EnvironmentStatus | null>(null);
  const [config, setConfig] = useState<UnifiedFullConfig | null>(null);
  const [phrases, setPhrases] = useState<CustomPhraseItem[]>([]);
  const [activePhraseFile, setActivePhraseFile] = useState<string>('custom_phrase.txt');
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>([]);
  const [defaultSchemes, setDefaultSchemes] = useState<ColorSchemeItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [hasNonWeaselEdits, setHasNonWeaselEdits] = useState(false);
  const [phrasesDirty, setPhrasesDirty] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [lastDeployResult, setLastDeployResult] = useState<DeployResult | null>(null);

  // 主题模式管理 (auto: 自动跟随 Windows 系统 | light | dark)
  const [themeMode, setThemeMode] = useState<'auto' | 'light' | 'dark'>(() => {
    const saved = localStorage.getItem('weaseltune_theme_mode');
    if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
    return 'auto';
  });
  const [systemTheme, setSystemTheme] = useState<'dark' | 'light'>(() =>
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );
  const theme: 'dark' | 'light' = themeMode === 'auto' ? systemTheme : themeMode;

  useEffect(() => {
    // 1. 通过 Windows 注册表读取权威系统主题（避免 WebView2 初始值延迟）
    invoke<string>('get_system_theme')
      .then((sys) => {
        if (sys === 'dark' || sys === 'light') setSystemTheme(sys);
      })
      .catch(() => {});

    // 2. 监听 WebView2 prefers-color-scheme 变化
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMqChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq?.addEventListener('change', onMqChange);

    // 3. 监听 Tauri 原生窗口系统主题切换事件
    let unlistenWinTheme: (() => void) | null = null;
    getCurrentWindow()
      .onThemeChanged(({ payload }) => {
        if (payload === 'dark' || payload === 'light') {
          setSystemTheme(payload);
        }
      })
      .then((fn) => {
        unlistenWinTheme = fn;
      })
      .catch(() => {});

    return () => {
      mq?.removeEventListener('change', onMqChange);
      if (unlistenWinTheme) unlistenWinTheme();
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('weaseltune_theme_mode', themeMode);
    // 同步原生 Windows 11 窗口标题栏深/浅色（auto 时传 "auto" 让系统原生托管）
    invoke('set_window_theme', { mode: themeMode }).catch(() => {});
  }, [theme, themeMode]);

  const toggleTheme = () => {
    setThemeMode((prev) => (prev === 'auto' ? 'light' : prev === 'light' ? 'dark' : 'auto'));
  };

  const [updateInfo, setUpdateInfo] = useState<{
    status: 'idle' | 'checking' | 'latest' | 'available' | 'error';
    latestVersion?: string;
    releaseUrl?: string;
    errorMessage?: string;
  }>({ status: 'idle' });
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const [selfUpdating, setSelfUpdating] = useState(false);
  const [selfUpdateProgress, setSelfUpdateProgress] = useState<{
    phase: string;
    percent: number;
    message: string;
  } | null>(null);
  const [selfUpdateError, setSelfUpdateError] = useState<string | null>(null);

  useEffect(() => {
    let unlisten: (() => void) | null = null;
    listen<{ phase: string; percent: number; message: string }>('app-update-progress', (event) => {
      setSelfUpdateProgress({
        phase: event.payload.phase,
        percent: event.payload.percent,
        message: event.payload.message,
      });
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleSelfUpdate = async (mirrorPrefix?: string) => {
    if (selfUpdating || !updateInfo.latestVersion) return;
    setSelfUpdating(true);
    setSelfUpdateError(null);
    setSelfUpdateProgress({
      phase: 'downloading',
      percent: 0,
      message: `正在准备下载 ${updateInfo.latestVersion}...`,
    });
    try {
      await invoke('download_and_apply_app_update', {
        versionTag: updateInfo.latestVersion,
        mirrorPrefix: mirrorPrefix || null,
      });
    } catch (err: any) {
      setSelfUpdating(false);
      setSelfUpdateError(typeof err === 'string' ? err : err?.message || '自动更新失败');
    }
  };

  const openExternalUrl = async (url: string) => {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
    } catch {
      window.open(url, '_blank');
    }
  };

  const checkForUpdates = async (silent = false) => {
    if (!silent) {
      setUpdateInfo({ status: 'checking' });
      setUpdateBannerDismissed(false);
    }
    try {
      // 静默启动检查：30 分钟内已检查过且命中缓存则复用，避免频繁重启消耗 GitHub API 配额
      const CACHE_KEY = 'weaseltune_last_update_check';
      const CACHE_TTL_MS = 30 * 60 * 1000;
      let latestTag = '';
      let releaseUrl = 'https://github.com/harry10086/WeaselTune/releases';

      if (silent) {
        try {
          const cachedRaw = localStorage.getItem(CACHE_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (cached?.ts && Date.now() - cached.ts < CACHE_TTL_MS && cached.latestTag) {
              latestTag = cached.latestTag;
              releaseUrl = cached.releaseUrl || releaseUrl;
            }
          }
        } catch {
          // ignore cache parse errors
        }
      }

      if (!latestTag) {
        const data = await invoke<{ tag_name: string; html_url: string; source: string }>(
          'check_app_latest_release'
        );
        latestTag = (data.tag_name || '').trim();
        releaseUrl = data.html_url || releaseUrl;
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), latestTag, releaseUrl })
          );
        } catch {
          // ignore storage errors
        }
      }

      const cleanVer = (v: string) => v.replace(/^v/, '').trim();
      const cur = cleanVer(packageJson.version);
      const lat = cleanVer(latestTag);

      const p1 = lat.split('.').map((x: string) => parseInt(x) || 0);
      const p2 = cur.split('.').map((x: string) => parseInt(x) || 0);
      let isNewer = false;
      for (let i = 0; i < Math.max(p1.length, p2.length); i++) {
        const a = p1[i] || 0;
        const b = p2[i] || 0;
        if (a > b) {
          isNewer = true;
          break;
        }
        if (a < b) {
          break;
        }
      }

      const formattedLatest = latestTag.startsWith('v') ? latestTag : `v${latestTag}`;
      if (isNewer) {
        setUpdateInfo({
          status: 'available',
          latestVersion: formattedLatest,
          releaseUrl,
        });
        if (silent) {
          const ignored = localStorage.getItem('weaseltune_ignored_update_version');
          if (ignored === formattedLatest) {
            setUpdateBannerDismissed(true);
          } else {
            setUpdateBannerDismissed(false);
          }
        } else {
          localStorage.removeItem('weaseltune_ignored_update_version');
          setUpdateBannerDismissed(false);
        }
      } else if (!silent) {
        setUpdateInfo({
          status: 'latest',
          latestVersion: formattedLatest,
          releaseUrl,
        });
      }
    } catch (err: any) {
      if (!silent) {
        console.error('Check update failed:', err);
        const rawMsg = typeof err === 'string' ? err : err?.message || String(err || '');
        setUpdateInfo({
          status: 'error',
          releaseUrl: 'https://github.com/harry10086/WeaselTune/releases',
          errorMessage: rawMsg || '检查失败，请确认网络连接或系统代理设置',
        });
      }
    }
  };

  // 启动后延迟 1.5 秒静默自动检查是否有新版本（有新版本即提醒，无更新或离线不打扰）
  useEffect(() => {
    const timer = setTimeout(() => {
      checkForUpdates(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 加载环境与配置数据
  const loadInitialData = async () => {
    setLoading(true);
    try {
      // 1. 获取环境状态 (无需传测试路径)
      const envRes = await invoke<EnvironmentStatus>('get_environment_status');
      setEnv(envRes);

      // 2. 获取全量配置
      const cfgRes = await invoke<UnifiedFullConfig>('get_full_config', {
        userDir: envRes.rime_user_dir,
      });
      setConfig(cfgRes);

      // 2.5 获取出厂默认皮肤配置（用于外观重置）
      try {
        const defSchemes = await invoke<ColorSchemeItem[]>('get_default_preset_schemes', {
          userDir: envRes.rime_user_dir,
        });
        setDefaultSchemes(defSchemes);
      } catch (e) {
        console.warn('获取默认皮肤失败，使用当前皮肤列表替代', e);
        setDefaultSchemes(cfgRes.preset_schemes || []);
      }

      // 3. 获取自定义短语（智能识别双拼文件或全拼文件）
      const initialPhraseFile = envRes.recommended_phrase_file || (envRes.is_double_pinyin ? 'custom_phrase_double.txt' : 'custom_phrase.txt');
      setActivePhraseFile(initialPhraseFile);
      const [phraseItems, , activeFile] = await invoke<[CustomPhraseItem[], string[], string]>('get_custom_phrases', {
        userDir: envRes.rime_user_dir,
        fileName: initialPhraseFile,
        schemaId: envRes.active_schema_id,
      });
      setPhrases(phraseItems);
      if (activeFile) {
        setActivePhraseFile(activeFile);
      }

      // 4. 获取快照列表
      const snaps = await invoke<BackupSnapshot[]>('list_backup_snapshots', {
        userDir: envRes.rime_user_dir,
      });
      setSnapshots(snaps);
    } catch (err: any) {
      console.warn('Tauri IPC 加载回退', err);
      const mockEnv: EnvironmentStatus = {
        weasel_installed: true,
        weasel_version: '0.17.0',
        weasel_root: 'C:\\Program Files\\Rime\\weasel-0.17.0',
        deployer_path: 'C:\\Program Files\\Rime\\weasel-0.17.0\\WeaselDeployer.exe',
        rime_user_dir: 'C:\\Users\\Harry\\AppData\\Roaming\\Rime',
        is_rime_ice_detected: true,
        active_schema_id: 'rime_ice',
        active_schema_name: '雾凇拼音',
        patch_files_found: ['default.custom.yaml', 'rime_ice.custom.yaml', 'weasel.custom.yaml'],
        total_phrases_count: 157,
      };
      setEnv(mockEnv);

      setConfig({
        style: {
          horizontal: true,
          page_size: 5,
          color_scheme: 'nord',
          font_face: 'Microsoft YaHei UI',
          font_point: 14,
          corner_radius: 8,
          border_width: 1,
          inline_preedit: true,
          display_tray_icon: false,
          show_notifications: true,
          global_ascii: false,
          shadow_radius: 0,
        },
        preset_schemes: [
          {
            id: 'nord',
            name: '远山雪 · Nord (推荐)',
            author: 'Mirtle',
            back_color: '#ECEFF4',
            text_color: '#2E3440',
            label_color: '#4C566A',
            candidate_text_color: '#2E3440',
            hilited_text_color: '#ECEFF4',
            hilited_back_color: '#88C0D0',
            border_color: '#D8DEE9',
            comment_text_color: '#D08770',
          },
          {
            id: 'purity_of_form',
            name: '纯粹 · Purity 白',
            author: 'rime-ice',
            back_color: '#FFFFFF',
            text_color: '#2C3E50',
            label_color: '#7F8C8D',
            candidate_text_color: '#2C3E50',
            hilited_text_color: '#FFFFFF',
            hilited_back_color: '#3498DB',
            border_color: '#E2E8F0',
            comment_text_color: '#95A5A6',
          },
        ],
        app_options: [
          { app_name: 'cmd.exe', ascii_mode: true, inline_preedit: true },
          { app_name: 'powershell.exe', ascii_mode: true, inline_preedit: true },
          { app_name: 'windowsterminal.exe', ascii_mode: true, inline_preedit: true },
        ],
        key_bindings: {
          page_up_down_keys: ['comma_period', 'minus_equal'],
          caps_lock: 'clear',
          shift_l: 'inline_ascii',
          shift_r: 'commit_code',
          control_l: 'noop',
          control_r: 'noop',
          good_old_caps_lock: true,
        },
        fuzzy_pinyin: {
          z_zh: false,
          c_ch: false,
          s_sh: false,
          l_n: false,
          f_h: false,
          l_r: false,
          an_ang: false,
          en_eng: false,
          in_ing: false,
          ian_iang: false,
          uan_uang: false,
          common_typos: true,
        },
        rime_ice_toggles: {
          emoji: false,
          traditionalization: false,
          full_shape: false,
          ascii_punct: false,
          search_single_char: false,
          spelling_hints: false,
          dict_comment: true,
          dict_comment_chinese_to_english: true,
          dict_comment_english_to_chinese: true,
          dict_comment_max_defs: 2,
          dict_comment_max_length: 50,
          enable_radical_pinyin: true,
          enable_melt_eng: true,
          melt_eng_all_case: false,
          enable_markdown: true,
          dict_large_char: false,
          dict_base: true,
          dict_ext: true,
          dict_tencent: true,
          dict_others: true,
          enable_caps_word: true,
          enable_number_word: true,
          enable_v_symbol: true,
          enable_user_dict: true,
          enable_long_word_filter: true,
          reduce_english_mode: 'custom',
          pin_cand_rules: [
            { code: 'd', candidates: '的' },
            { code: 'm', candidates: '吗 嘛' },
            { code: 'hm', candidates: '后面' },
          ],
        },
        schemas: [
          {
            id: 'rime_ice',
            name: '雾凇拼音',
            enabled: true,
            description: '现代汉语拼音方案，内置精准词库',
            file_path: 'C:\\Users\\Harry\\AppData\\Roaming\\Rime\\rime_ice.schema.yaml',
          },
        ],
        dict_files: [
          {
            name: 'custom_phrase.txt',
            relative_path: 'custom_phrase.txt',
            full_path: 'C:\\Users\\Harry\\AppData\\Roaming\\Rime\\custom_phrase.txt',
            size_kb: 4.8,
            description: '用户自定义短语与快捷输入文本（单字、短语、特殊符号）',
            is_user_dict: true,
          },
          {
            name: '8105.dict.yaml',
            relative_path: 'cn_dicts/8105.dict.yaml',
            full_path: 'C:\\Users\\Harry\\AppData\\Roaming\\Rime\\cn_dicts\\8105.dict.yaml',
            size_kb: 120.5,
            description: '通用规范汉字表常用字 (8105 字)',
            is_user_dict: false,
          },
          {
            name: 'base.dict.yaml',
            relative_path: 'cn_dicts/base.dict.yaml',
            full_path: 'C:\\Users\\Harry\\AppData\\Roaming\\Rime\\cn_dicts\\base.dict.yaml',
            size_kb: 1850.2,
            description: '核心汉语基础词库（高频现代词）',
            is_user_dict: false,
          },
        ],
        custom_dicts: [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // 保存补丁并按需重新部署
  const handleSaveAndDeploy = async (autoDeploy: boolean) => {
    if (!config || !env || saving || deploying) return;
    if (autoDeploy) {
      setDeploying(true);
    } else {
      setSaving(true);
    }

    try {
      // 仅当停留在「外观与渲染」且未修改过其他页面（按键/词库/短语）时才只写 weasel.custom.yaml，
      // 避免跨页编辑后漏存其他页面的修改
      const onlyWeasel = (activeTab === 'appearance' || activeTab === 'app_rules') && !hasNonWeaselEdits;

      // 联动保存自定义短语：只要短语有改动（包括删除最后一条变为空数组），一同持久化
      if (!onlyWeasel && phrasesDirty) {
        try {
          const fileToSave = activePhraseFile || env.recommended_phrase_file || 'custom_phrase.txt';
          await invoke('save_phrases', {
            userDir: env.rime_user_dir,
            items: phrases,
            fileName: fileToSave,
            schemaId: env.active_schema_id,
          });
          setPhrasesDirty(false);
        } catch (phraseErr) {
          console.warn('Auto-saving phrases during deployment failed:', phraseErr);
        }
      }

      const res = await invoke<DeployResult>('save_config_and_deploy', {
        userDir: env.rime_user_dir,
        config,
        autoDeploy,
        onlyWeasel,
      });
      if (!onlyWeasel && res.success) {
        setHasNonWeaselEdits(false);
      }
      setLastDeployResult(res);
      showToast(res.message, res.success ? 'success' : 'error');

      // 刷新快照列表
      const snaps = await invoke<BackupSnapshot[]>('list_backup_snapshots', {
        userDir: env.rime_user_dir,
      });
      setSnapshots(snaps);
    } catch (err: any) {
      showToast(`保存失败: ${err}`, 'error');
    } finally {
      setSaving(false);
      setDeploying(false);
    }
  };

  // 单独触发静默部署
  const handleDeployOnly = async () => {
    if (!env || saving || deploying) return;
    setDeploying(true);
    try {
      const res = await invoke<DeployResult>('trigger_weasel_deploy', {
        deployerPath: env.deployer_path || null,
      });
      setLastDeployResult(res);
      showToast(res.message, res.success ? 'success' : 'error');
    } catch (err: any) {
      showToast(`部署异常: ${err}`, 'error');
    } finally {
      setDeploying(false);
    }
  };

  // 保存自定义短语（支持指定 custom_phrase_double.txt 或 custom_phrase.txt）
  const handleSavePhrases = async (items: CustomPhraseItem[], targetFileName?: string) => {
    if (!env || saving || deploying) return;
    const fileToSave = targetFileName || activePhraseFile || env.recommended_phrase_file || 'custom_phrase.txt';
    setSaving(true);
    try {
      await invoke('save_phrases', {
        userDir: env.rime_user_dir,
        items,
        fileName: fileToSave,
        schemaId: env.active_schema_id,
      });
      setPhrases(items);
      setActivePhraseFile(fileToSave);
      showToast(`自定义短语已成功安全写入 ${fileToSave}！`);
    } catch (err: any) {
      showToast(`保存短语失败: ${err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  // 快照回滚
  const handleRestoreSnapshot = async (id: string) => {
    if (!env) return;
    if (!confirm(`确定要将所有配置还原至备份快照 [${id}] 吗？\n\n• 还原前会自动创建一次紧急快照\n• 自动校验 YAML 并修复失效的方案列表\n• 还原完成后自动重新部署小狼毫`)) {
      return;
    }
    try {
      const msg = await invoke<string>('restore_backup_snapshot', {
        userDir: env.rime_user_dir,
        snapshotId: id,
        autoDeploy: true,
      });
      showToast(msg);
      await loadInitialData();
    } catch (err: any) {
      showToast(`还原失败: ${err}`, 'error');
    }
  };

  // 手动创建快照
  const handleCreateSnapshot = async (note: string) => {
    if (!env) return;
    try {
      const snapName = await invoke<string>('create_manual_backup', {
        userDir: env.rime_user_dir,
        note: note || null,
      });
      showToast(`已成功创建快照: ${snapName}`);
      const snaps = await invoke<BackupSnapshot[]>('list_backup_snapshots', {
        userDir: env.rime_user_dir,
      });
      setSnapshots(snaps);
    } catch (err: any) {
      showToast(`快照创建失败: ${err}`, 'error');
    }
  };

  // 获取快照 Diff
  const handleFetchDiff = async (id: string): Promise<DiffItem[]> => {
    if (!env) return [];
    try {
      return await invoke<DiffItem[]>('get_snapshot_diff', {
        userDir: env.rime_user_dir,
        snapshotId: id,
      });
    } catch {
      return [];
    }
  };

  // 用户自定义调色更新当前皮肤
  const handleSchemeChange = (updatedScheme: ColorSchemeItem) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const exists = prev.preset_schemes.some((s) => s.id === updatedScheme.id);
      const newSchemes = exists
        ? prev.preset_schemes.map((s) => (s.id === updatedScheme.id ? updatedScheme : s))
        : [updatedScheme, ...prev.preset_schemes];
      const followLight =
        !prev.style.color_scheme_dark ||
        prev.style.color_scheme_dark === prev.style.color_scheme;
      return {
        ...prev,
        preset_schemes: newSchemes,
        style: {
          ...prev.style,
          color_scheme: updatedScheme.id,
          ...(followLight ? { color_scheme_dark: updatedScheme.id } : {}),
        },
      };
    });
  };

  // 删除用户自定义安装的皮肤方案
  const handleDeleteScheme = (schemeId: string) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const target = prev.preset_schemes.find((s) => s.id === schemeId);
      const remaining = prev.preset_schemes.filter((s) => s.id !== schemeId);
      const nextColorScheme =
        prev.style.color_scheme === schemeId
          ? (remaining[0]?.id || 'aqua')
          : prev.style.color_scheme;
      if (target) {
        showToast(`已移除自定义皮肤「${target.name}」，点击右上角保存或部署即可写入配置`, 'success');
      }
      return {
        ...prev,
        preset_schemes: remaining,
        style: { ...prev.style, color_scheme: nextColorScheme },
      };
    });
  };

  const navGroups = [
    {
      title: '概览',
      items: [
        { id: 'dashboard', label: '仪表盘', icon: LayoutDashboard },
      ],
    },
    {
      title: '万象与按键',
      items: [
        { id: 'keys', label: '中英文与按键', icon: Keyboard },
        { id: 'wanxiang_core', label: '词库与特性', icon: Sparkles },
        { id: 'phrases', label: '自定义短语', icon: BookA },
      ],
    },
    {
      title: '外观与维护',
      items: [
        { id: 'appearance', label: '外观与渲染', icon: Palette },
        { id: 'backups', label: '本地备份与恢复', icon: History },
      ],
    },
  ];
  const navItems = navGroups.flatMap((g) => g.items);
  const currentGroup = navGroups.find((g) => g.items.some((i) => i.id === activeTab));
  const currentNavItem = navItems.find((n) => n.id === activeTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', backgroundColor: 'var(--bg-primary)' }}>
      {/* Windows 11 资源管理器顶部地址栏与命令栏 */}
      <header
        style={{
          height: '48px',
          borderBottom: '1px solid var(--border)',
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          gap: '12px',
          flexShrink: 0,
        }}
      >
        {/* 左侧：应用标识 + 资源管理器风格地址面包屑 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, paddingRight: '6px' }}>
            <img
              src="/lemon_logo.png"
              alt="WeaselTune Logo"
              style={{ width: '20px', height: '20px', objectFit: 'contain' }}
            />
            <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)' }}>
              WeaselTune
            </span>
          </div>

          {/* 仿 Windows 11 文件资源管理器地址栏 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              height: '30px',
              padding: '0 10px',
              borderRadius: '4px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border)',
              fontSize: '12.5px',
              color: 'var(--text-muted)',
              flex: '0 1 420px',
              minWidth: '180px',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: 'var(--text-dim)' }}>小狼毫配置</span>
            <span style={{ color: 'var(--text-dim)', opacity: 0.7 }}>›</span>
            <span style={{ color: 'var(--text-muted)' }}>{currentGroup?.title || '概览'}</span>
            <span style={{ color: 'var(--text-dim)', opacity: 0.7 }}>›</span>
            <span style={{ color: 'var(--text-main)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentNavItem?.label}
            </span>
          </div>

          {env?.rime_user_dir && (
            <button
              type="button"
              className="win11-btn"
              onClick={() => invoke('open_in_explorer', { path: env.rime_user_dir }).catch(() => {})}
              title={`在文件资源管理器中打开 ${env.rime_user_dir}`}
              style={{ flexShrink: 0 }}
            >
              <FolderOpen size={14} />
              <span>打开配置目录</span>
            </button>
          )}
        </div>

        {/* 右侧：Windows 11 命令栏操作 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            type="button"
            className="win11-btn"
            onClick={toggleTheme}
            title="点击循环切换主题模式：跟随 Windows 系统 → 浅色 → 深色"
          >
            {themeMode === 'auto' ? (
              <>
                <Monitor size={14} />
                <span>跟随系统</span>
              </>
            ) : themeMode === 'light' ? (
              <>
                <Sun size={14} />
                <span>浅色</span>
              </>
            ) : (
              <>
                <Moon size={14} />
                <span>深色</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="win11-btn"
            onClick={() => handleSaveAndDeploy(false)}
            disabled={saving || deploying || !config}
          >
            <Save size={14} />
            <span>仅保存补丁</span>
          </button>

          <button
            type="button"
            onClick={() => handleSaveAndDeploy(true)}
            disabled={saving || deploying || !config || !env?.weasel_installed}
            className="btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              height: '30px',
              padding: '0 14px',
              fontSize: '12.5px',
              cursor: (saving || deploying) ? 'not-allowed' : 'pointer',
              opacity: (saving || deploying) ? 0.65 : 1,
            }}
          >
            <RefreshCw size={14} className={(saving || deploying) ? 'spin' : ''} />
            <span>{(saving || deploying) ? '正在部署...' : '保存并重新部署'}</span>
          </button>
        </div>
      </header>

      {/* 中间主体：左侧资源管理器导航窗格 + 右侧内容画布 */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <aside
          style={{
            width: '232px',
            borderRight: '1px solid var(--border)',
            backgroundColor: 'var(--bg-secondary)',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            overflowY: 'auto',
            padding: '10px 8px',
            gap: '10px',
          }}
        >
          {navGroups.map((group, gIdx) => (
            <div
              key={group.title}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
                paddingTop: gIdx > 0 ? '8px' : 0,
                borderTop: gIdx > 0 ? '1px solid var(--border)' : 'none',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-dim)', padding: '2px 12px 4px', letterSpacing: '0.2px' }}>
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`win11-nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={15} style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)', flexShrink: 0 }} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* 右侧主工作区 */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', backgroundColor: 'var(--bg-primary)' }}>

        {/* 内容滚动画布 */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
          {/* 启动自动检查发现新版本时的顶部提醒横幅 */}
          {updateInfo.status === 'available' && !updateBannerDismissed && (
            <div
              style={{
                marginBottom: '18px',
                padding: '12px 16px',
                borderRadius: '12px',
                backgroundColor: 'var(--accent-glow)',
                border: '1px solid var(--border-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1, minWidth: '260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-main)', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    🎉 发现 WeaselTune 新版本 {updateInfo.latestVersion}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                    当前版本 v{packageJson.version}，支持软件内一键下载、SHA-256 校验并自动替换重启。
                  </span>
                </div>
                {selfUpdating && selfUpdateProgress && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 600 }}>
                      {selfUpdateProgress.message}
                    </div>
                    <div style={{ width: '100%', maxWidth: '420px', height: '6px', borderRadius: '999px', backgroundColor: 'rgba(148, 163, 184, 0.25)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.max(4, Math.min(100, selfUpdateProgress.percent))}%`,
                          height: '100%',
                          backgroundColor: 'var(--accent)',
                          transition: 'width 0.2s ease',
                        }}
                      />
                    </div>
                  </div>
                )}
                {selfUpdateError && (
                  <div style={{ fontSize: '12px', color: '#f87171' }}>
                    ⚠️ {selfUpdateError}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={selfUpdating}
                  onClick={() => handleSelfUpdate()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '7px',
                    fontSize: '12px',
                    cursor: selfUpdating ? 'not-allowed' : 'pointer',
                    opacity: selfUpdating ? 0.7 : 1,
                  }}
                >
                  <Download size={12} />
                  {selfUpdating ? '正在更新...' : '一键自动更新'}
                </button>
                {selfUpdateError && !selfUpdating && (
                  <button
                    type="button"
                    onClick={() => handleSelfUpdate('https://ghfast.top')}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '7px',
                      fontSize: '12px',
                      border: '1px solid var(--border-accent)',
                      backgroundColor: 'transparent',
                      color: 'var(--accent)',
                      cursor: 'pointer',
                    }}
                  >
                    国内镜像重试
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    openExternalUrl(
                      updateInfo.releaseUrl || 'https://github.com/harry10086/WeaselTune/releases'
                    )
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 10px',
                    borderRadius: '7px',
                    fontSize: '12px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  更新日志
                  <ExternalLink size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (updateInfo.latestVersion) {
                      localStorage.setItem('weaseltune_ignored_update_version', updateInfo.latestVersion);
                    }
                    setUpdateBannerDismissed(true);
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '7px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--text-muted)',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                  title="本次不再弹窗提醒该版本，新版本发布时会再次提醒"
                >
                  忽略此版本
                </button>
                <button
                  type="button"
                  onClick={() => setUpdateBannerDismissed(true)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '7px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--text-dim)',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                  title="暂时关闭提示"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '15px' }}>
              正在加载 Rime 配置...
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  env={env}
                  loading={loading}
                  onRefreshEnv={loadInitialData}
                  onDeploy={handleDeployOnly}
                  deploying={deploying}
                  lastDeployResult={lastDeployResult}
                  onNavigate={setActiveTab}
                  enableGrammar={Boolean(config?.rime_ice_toggles?.enable_grammar)}
                  activeGrammarModel={config?.rime_ice_toggles?.grammar_model || ''}
                />
              )}

              {activeTab === 'appearance' && config && (
                <AppearanceView
                  styleConfig={config.style}
                  presetSchemes={config.preset_schemes}
                  defaultSchemes={defaultSchemes}
                  toggles={config.rime_ice_toggles}
                  activeSchemaId={env?.active_schema_id}
                  onChange={(newStyle) => setConfig((prev) => prev ? { ...prev, style: newStyle } : prev)}
                  onSchemeChange={handleSchemeChange}
                  onSchemeDelete={handleDeleteScheme}
                />
              )}

              {activeTab === 'wanxiang_core' && config && (
                <WanxiangCoreView
                  fuzzy={config.fuzzy_pinyin}
                  toggles={config.rime_ice_toggles}
                  wanxiangAdvanced={config.wanxiang_advanced}
                  userDir={env?.rime_user_dir}
                  availableGrammarModels={env?.available_grammar_models}
                  onFuzzyChange={(newFuzzy) => { setHasNonWeaselEdits(true); setConfig({ ...config, fuzzy_pinyin: newFuzzy }); }}
                  onTogglesChange={(newToggles) => { setHasNonWeaselEdits(true); setConfig({ ...config, rime_ice_toggles: newToggles }); }}
                  onWanxiangAdvancedChange={(newWxAdv) => { setHasNonWeaselEdits(true); setConfig({ ...config, wanxiang_advanced: newWxAdv }); }}
                  onGrammarDownloadedAndEnable={async (nextToggles) => {
                    if (!env || !config) return;
                    const updatedConfig = { ...config, rime_ice_toggles: nextToggles };
                    setConfig(updatedConfig);
                    setDeploying(true);
                    try {
                      const res = await invoke<DeployResult>('save_config_and_deploy', {
                        userDir: env.rime_user_dir,
                        config: updatedConfig,
                        autoDeploy: true,
                        onlyWeasel: false,
                      });
                      setLastDeployResult(res);
                      setHasNonWeaselEdits(false);
                      showToast(res.success ? '语言模型已下载并部署生效！' : res.message, res.success ? 'success' : 'error');
                      await loadInitialData();
                    } catch (err: any) {
                      showToast(`语言模型部署失败: ${err}`, 'error');
                    } finally {
                      setDeploying(false);
                    }
                  }}
                />
              )}

              {activeTab === 'keys' && config && (
                <KeysView
                  keyBindings={config.key_bindings}
                  schemas={config.schemas}
                  customPunctRules={config.custom_punct_rules || []}
                  onKeyBindingsChange={(newKb) => { setHasNonWeaselEdits(true); setConfig({ ...config, key_bindings: newKb }); }}
                  onSchemasChange={(newSchemas) => { setHasNonWeaselEdits(true); setConfig({ ...config, schemas: newSchemas }); }}
                  onCustomPunctRulesChange={(newRules) => { setHasNonWeaselEdits(true); setConfig({ ...config, custom_punct_rules: newRules }); }}
                />
              )}

              {activeTab === 'phrases' && (
                <PhrasesView
                  phrases={phrases}
                  currentFileName={activePhraseFile}
                  onPhrasesChange={(newPhrases) => { setHasNonWeaselEdits(true); setPhrasesDirty(true); setPhrases(newPhrases); }}
                  onSavePhrases={handleSavePhrases}
                  onSaveAndDeploy={() => handleSaveAndDeploy(true)}
                  saving={saving}
                  deploying={deploying}
                  userDir={env?.rime_user_dir}
                  activeSchemaId={env?.active_schema_id}
                  activeSchemaName={env?.active_schema_name}
                  recommendedFile={env?.recommended_phrase_file}
                  isDoublePinyin={env?.is_double_pinyin}
                />
              )}

              {activeTab === 'backups' && (
                <BackupDiffView
                  snapshots={snapshots}
                  onRestore={handleRestoreSnapshot}
                  onCreateBackup={handleCreateSnapshot}
                  onFetchDiff={handleFetchDiff}
                  onBundleImported={async () => {
                    await loadInitialData();
                    showToast('配置迁移包已导入并刷新，请点击「保存并重新部署」使其生效！', 'success');
                  }}
                  restoring={saving}
                  userDir={env?.rime_user_dir}
                />
              )}
            </>
          )}
        </div>
        </main>
      </div>

      {/* Windows 11 文件资源管理器风格底部状态栏 */}
      <footer
        style={{
          height: '26px',
          borderTop: '1px solid var(--border)',
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          fontSize: '11.5px',
          color: 'var(--text-muted)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: env?.weasel_installed ? 'var(--accent-green)' : 'var(--accent-rose)' }} />
            <strong style={{ fontWeight: 600, color: 'var(--text-main)' }}>Weasel {env?.weasel_version || '未就绪'}</strong>
          </span>
          <span style={{ opacity: 0.35 }}>|</span>
          <span>主方案: {env?.active_schema_name || '万象拼音'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {env?.rime_user_dir && (
            <button
              type="button"
              onClick={() => invoke('open_in_explorer', { path: env.rime_user_dir }).catch(() => {})}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '11.5px',
                cursor: 'pointer',
                padding: 0,
              }}
              className="mono"
              title="点击在文件资源管理器中打开"
            >
              {env.rime_user_dir}
            </button>
          )}
          <span style={{ opacity: 0.35 }}>|</span>
          <span>离线模式 · v{packageJson.version}</span>
        </div>
      </footer>

      {/* 全局重新部署模态防重入遮罩 */}
      {deploying && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9998,
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            className="glass-panel"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-accent)',
              borderRadius: '20px',
              padding: '36px 44px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '16px',
              boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
              maxWidth: '440px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent-glow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid var(--border-accent)',
              }}
            >
              <RefreshCw size={28} color="var(--accent)" className="spin" />
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.3px' }}>
              小狼毫正在重新部署中
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
              正在后台调用小狼毫编译输入方案、词典索引与拼音映射。<br />
              通常需要 <strong style={{ color: 'var(--text-main)' }}>3 ~ 10 秒</strong>，请耐心等待完成。<br />
              <span style={{ color: '#fbbf24', fontSize: '12px', fontWeight: 600, display: 'inline-block', marginTop: '6px' }}>
                ⚡ 部署过程中窗口已安全保护，无需重复点击
              </span>
            </p>
          </div>
        </div>
      )}

      {/* 全局 Toast 通知 */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '28px',
            right: '28px',
            padding: '14px 22px',
            borderRadius: '10px',
            backgroundColor: toastMessage.type === 'success' ? '#047857' : '#be123c',
            color: '#ffffff',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            fontWeight: 600,
            zIndex: 9999,
          }}
        >
          {toastMessage.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}
    </div>
  );
}

export default App;
