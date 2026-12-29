import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import {
  FuzzyPinyinConfig,
  RimeIceToggles,
  WanxiangAdvancedConfig,
  SchemaDictMountsInfo,
  GrammarModelItem,
  CustomDictItem,
} from '../types';
import { WanxiangQuickCmdsCard } from './WanxiangQuickCmdsCard';
import { WanxiangAdvancedCard } from './WanxiangAdvancedCard';
import { fluentConfirm } from './FluentDialogHost';
import {
  Cpu,
  SlidersHorizontal,
  Database,
  Sparkles,
  FolderOpen,
  Download,
  Upload,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Terminal,
  ShieldCheck,
  Info,
} from 'lucide-react';

interface WanxiangCoreViewProps {
  fuzzy: FuzzyPinyinConfig;
  toggles: RimeIceToggles;
  wanxiangAdvanced?: WanxiangAdvancedConfig;
  customDicts?: CustomDictItem[];
  userDir?: string;
  availableGrammarModels?: GrammarModelItem[];
  onFuzzyChange: (fuzzy: FuzzyPinyinConfig) => void;
  onTogglesChange: (toggles: RimeIceToggles) => void;
  onWanxiangAdvancedChange: (next: WanxiangAdvancedConfig) => void;
  onCustomDictsChange?: (next: CustomDictItem[]) => void;
  pendingDictMounts?: Record<string, boolean>;
  dictMountsVersion?: number;
  onToggleDictMount?: (tableName: string, nextEnabled: boolean, originalEnabled: boolean) => void;
  onGrammarDownloadedAndEnable?: (nextToggles: RimeIceToggles) => Promise<void> | void;
}

export const WanxiangCoreView: React.FC<WanxiangCoreViewProps> = ({
  fuzzy,
  toggles,
  wanxiangAdvanced = {},
  customDicts = [],
  userDir,
  availableGrammarModels = [],
  onFuzzyChange,
  onTogglesChange,
  onWanxiangAdvancedChange,
  onCustomDictsChange,
  pendingDictMounts = {},
  dictMountsVersion = 0,
  onToggleDictMount,
  onGrammarDownloadedAndEnable,
}) => {
  const [mountsInfo, setMountsInfo] = useState<SchemaDictMountsInfo | null>(null);
  const [mountError, setMountError] = useState<string | null>(null);
  const [importingDict, setImportingDict] = useState(false);
  const [importNotice, setImportNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [downloadingGrammar, setDownloadingGrammar] = useState(false);
  const [grammarProgress, setGrammarProgress] = useState<{ percent: number; message: string } | null>(null);
  const [grammarError, setGrammarError] = useState<string | null>(null);
  const [mirrorMode, setMirrorMode] = useState<string>('direct');
  const [customMirror, setCustomMirror] = useState<string>('');

  const loadMounts = async () => {
    if (!userDir) return;
    try {
      const info = await invoke<SchemaDictMountsInfo>('get_schema_dict_mounts', {
        userDir,
        schemaId: 'wanxiang',
      });
      setMountsInfo(info);
    } catch (e) {
      console.warn('加载万象词库挂载清单失败:', e);
    }
  };

  useEffect(() => {
    loadMounts();
  }, [userDir, dictMountsVersion]);

  const handleToggleTable = (tableName: string, nextEnabled: boolean, originalEnabled: boolean) => {
    setMountError(null);
    onToggleDictMount?.(tableName, nextEnabled, originalEnabled);
  };

  const handleImportExternalDict = async () => {
    if (!userDir || importingDict || !onCustomDictsChange) return;
    setImportingDict(true);
    setImportNotice(null);
    try {
      const added = await invoke<CustomDictItem | null>('import_custom_dict', { userDir });
      if (added) {
        const existsIdx = customDicts.findIndex((d) => d.file_name === added.file_name);
        const next =
          existsIdx >= 0
            ? customDicts.map((d, i) => (i === existsIdx ? added : d))
            : [added, ...customDicts];
        onCustomDictsChange(next);
        setImportNotice({
          type: 'success',
          text: `已导入「${added.description || added.file_name}」，点击右上角「保存并重新部署」会自动补全万象带声调拼音并生效。`,
        });
      }
    } catch (e: any) {
      setImportNotice({
        type: 'error',
        text: typeof e === 'string' ? e : e?.message || '导入词典失败',
      });
    } finally {
      setImportingDict(false);
    }
  };

  const handleToggleCustomDict = (fileName: string, enabled: boolean) => {
    if (!onCustomDictsChange) return;
    onCustomDictsChange(customDicts.map((d) => (d.file_name === fileName ? { ...d, enabled } : d)));
  };

  const handleDeleteCustomDict = async (fileName: string) => {
    if (!userDir || !onCustomDictsChange) return;
    const confirmed = await fluentConfirm({
      title: '删除外部词库',
      message: `确定删除已导入的外部词库「${fileName}」吗？\n\n删除后需点击右上角「保存并重新部署」使其从输入法中移除。`,
      confirmText: '确认删除',
      cancelText: '取消',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await invoke('delete_custom_dict', { userDir, fileName });
      onCustomDictsChange(customDicts.filter((d) => d.file_name !== fileName));
      setImportNotice({ type: 'success', text: `已移除外部词库「${fileName}」，点击右上角保存并重新部署生效。` });
    } catch (e: any) {
      setImportNotice({ type: 'error', text: `删除失败：${typeof e === 'string' ? e : e?.message || ''}` });
    }
  };

  const updateToggles = (patch: Partial<RimeIceToggles>) => onTogglesChange({ ...toggles, ...patch });
  const updateFuzzy = (patch: Partial<FuzzyPinyinConfig>) => onFuzzyChange({ ...fuzzy, ...patch });
  const updateAdv = (patch: Partial<WanxiangAdvancedConfig>) =>
    onWanxiangAdvancedChange({ ...wanxiangAdvanced, ...patch });

  useEffect(() => {
    let unlisten: (() => void) | null = null;
    listen<{ item_id?: string; percent?: number; message?: string }>('schema-install-progress', (event) => {
      const p = event.payload;
      if (p && p.item_id === 'wanxiang_grammar') {
        setGrammarProgress({
          percent: Math.max(0, Math.min(100, Math.round(p.percent ?? 0))),
          message: p.message || '正在下载语言模型...',
        });
      }
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleToggleGrammar = async (nextEnabled: boolean) => {
    if (downloadingGrammar) return;
    setGrammarError(null);
    if (!nextEnabled) {
      updateToggles({ enable_grammar: false });
      return;
    }
    if (availableGrammarModels.length > 0) {
      updateToggles({
        enable_grammar: true,
        grammar_model: toggles.grammar_model || availableGrammarModels[0].name,
      });
      return;
    }
    const resolvedMirror =
      mirrorMode === 'direct'
        ? null
        : mirrorMode === 'custom'
          ? customMirror.trim() || null
          : mirrorMode;
    setDownloadingGrammar(true);
    setGrammarProgress({
      percent: 0,
      message: resolvedMirror
        ? `正在通过镜像 (${resolvedMirror}) 下载 wanxiang-lts-zh-hans.gram...`
        : '正在连接 GitHub 下载 wanxiang-lts-zh-hans.gram...',
    });
    try {
      await invoke('install_or_update_schema', {
        userDir: userDir || '',
        itemId: 'wanxiang_grammar',
        variantId: null,
        mirrorPrefix: resolvedMirror,
        autoDeploy: false,
        cleanOthers: false,
      });
      const nextToggles: RimeIceToggles = {
        ...toggles,
        enable_grammar: true,
        grammar_model: 'wanxiang-lts-zh-hans',
      };
      onTogglesChange(nextToggles);
      setGrammarProgress({ percent: 100, message: '下载完成，正在写入配置并重新部署...' });
      if (onGrammarDownloadedAndEnable) {
        await onGrammarDownloadedAndEnable(nextToggles);
      }
      setGrammarProgress(null);
    } catch (err: any) {
      setGrammarError(`下载失败：${typeof err === 'string' ? err : err?.message || '请检查网络连接'}`);
      setGrammarProgress(null);
    } finally {
      setDownloadingGrammar(false);
    }
  };

  // 块 1：选词排序与自学习
  const rankingSwitches: Array<{
    id: string;
    title: string;
    desc: string;
    checked: boolean;
    onChange: (v: boolean) => void;
  }> = [
    {
      id: 'enable_user_dict',
      title: '常用词自动往前排（动态调频）',
      desc: '开启后，你选过的词会自动提升顺位，越用越顺手（推荐开启）',
      checked: Boolean(toggles.enable_user_dict),
      onChange: (v) => updateToggles({ enable_user_dict: v }),
    },
    {
      id: 'auto_phrase_enabled',
      title: '自动记住新词组（无感造词）',
      desc: '开启后，连续打出的自定义词组会自动记入个人词库，下次整词直出（推荐开启）',
      checked: wanxiangAdvanced.auto_phrase_enabled ?? true,
      onChange: (v) => updateAdv({ auto_phrase_enabled: v }),
    },
    {
      id: 'abbrev',
      title: '常用词首字母简码',
      desc: '开启后，高频词与短语支持只打首字母快速上屏（如打 jg 出常用词）',
      checked: Boolean(toggles.abbrev),
      onChange: (v) => updateToggles({ abbrev: v }),
    },
    {
      id: 'search_single_char',
      title: '单字优先排列',
      desc: '关闭为词组优先（推荐）；开启后候选栏会优先把单个汉字排在最前面',
      checked: Boolean(toggles.search_single_char),
      onChange: (v) => updateToggles({ search_single_char: v }),
    },
  ];

  // 块 2：输入联想与防干扰
  const distractionToggles: Array<{
    key: keyof WanxiangAdvancedConfig;
    title: string;
    desc: string;
    checked: boolean;
    preferOn?: boolean;
  }> = [
    {
      key: 'ascii_symbol_keep_english',
      title: '按半角符号时保留拼音为英文（仿微软拼音）',
      desc: '开启后，打完拼音直接按 - / @ # % & * + = | 时原样上屏英文（如 my-app、user@）；中文全角标点（，。！？等）仍照常上屏中文（推荐开启）',
      checked: Boolean(wanxiangAdvanced.ascii_symbol_keep_english),
      preferOn: true,
    },
    {
      key: 'enable_completion',
      title: '拼音未打完时自动猜词',
      desc: '关闭后不再根据半截拼音猜测后续字词，候选框更稳定不跳动（无感推荐关闭）',
      checked: wanxiangAdvanced.enable_completion ?? true,
    },
    {
      key: 'english_completion',
      title: '英文单词前缀自动补全',
      desc: '关闭后打 em 等字母不再弹出一长串 emoji / emotion 英文候选（无感推荐关闭）',
      checked: wanxiangAdvanced.english_completion ?? true,
    },
    {
      key: 'slash_symbols_enabled',
      title: '斜杠 / 符号表与命令菜单',
      desc: '关闭后按 / 直接打出斜杠，不再触发 /ebq、/sym、/zrm 等特殊菜单（无感推荐关闭）',
      checked: wanxiangAdvanced.slash_symbols_enabled ?? true,
    },
    {
      key: 'partial_commit_enabled',
      title: 'Ctrl + 1~0 截取前几字上屏',
      desc: '关闭后不再拦截 Ctrl+数字键，避免与浏览器 / 编辑器切标签页冲突（推荐关闭）',
      checked: wanxiangAdvanced.partial_commit_enabled ?? true,
    },
    {
      key: 'url_email_recognizer_enabled',
      title: '网址 / 邮箱直通识别',
      desc: '关闭后输入 www.、https: 或 @ 时不再切入特殊直通编码状态（无感推荐关闭）',
      checked: wanxiangAdvanced.url_email_recognizer_enabled ?? true,
    },
  ];

  // 块 3：候选显示与输出格式
  const displaySwitches: Array<{ key: keyof RimeIceToggles; title: string; desc: string }> = [
    {
      key: 'charset_filter',
      title: '过滤生僻字（仅显示常用字）',
      desc: '开启后仅保留 8105 个通用规范字，避免候选中冒出生僻异体字（推荐开启）；关闭则检索全字集',
    },
    {
      key: 'emoji',
      title: 'Emoji 表情候选',
      desc: '开启后打中文词时在候选第 3 位附带对应 Emoji；关闭则保持纯文字候选',
    },
    {
      key: 'chinese_english',
      title: '英文候选显示中文释义',
      desc: '打英文单词时在候选旁附带中文翻译',
    },
    {
      key: 'spelling_hints',
      title: '汉字候选旁显示拼音声调',
      desc: '在汉字候选词右侧标注带声调的拼音',
    },
    {
      key: 'tone_display',
      title: '输入编码区显示声调',
      desc: '打字时在上方拼音编码上实时标注声调符号（关闭则显示普通全拼）',
    },
    {
      key: 'super_tips',
      title: '候选旁显示辅助提示',
      desc: '在候选旁展示错音纠正、符号说明等辅助提示',
    },
    {
      key: 'traditionalization',
      title: '默认输出繁体中文',
      desc: '关闭输出简体中文（默认）；开启后默认输出繁体中文',
    },
    {
      key: 'full_shape',
      title: '默认全角字符',
      desc: '关闭为正常半角数字与字母（推荐）；开启为宽体全角字符',
    },
    {
      key: 'ascii_punct',
      title: '默认英文标点',
      desc: '关闭输出中文标点（，。！？）；开启后直接输出英文标点（,.!?）',
    },
  ];

  const fuzzyItems: Array<{ key: keyof FuzzyPinyinConfig; label: string }> = [
    { key: 'z_zh', label: 'z ↔ zh' },
    { key: 'c_ch', label: 'c ↔ ch' },
    { key: 's_sh', label: 's ↔ sh' },
    { key: 'l_n', label: 'l ↔ n' },
    { key: 'f_h', label: 'f ↔ h' },
    { key: 'l_r', label: 'l ↔ r' },
    { key: 'an_ang', label: 'an ↔ ang' },
    { key: 'en_eng', label: 'en ↔ eng' },
    { key: 'in_ing', label: 'in ↔ ing' },
    { key: 'ian_iang', label: 'ian ↔ iang' },
    { key: 'uan_uang', label: 'uan ↔ uang' },
    { key: 'common_typos', label: '常见拼写容错' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '28px' }}>
      {/* 1. 选词排序与自学习 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Cpu size={17} color="var(--accent)" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            1. 选词排序与自学习
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Octagram 模型 */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-tertiary)',
              border: toggles.enable_grammar ? '1px solid var(--accent)' : '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)' }}>
                  离线整句语言模型（Octagram）
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                  {downloadingGrammar
                    ? grammarProgress?.message || '正在下载语言模型...'
                    : availableGrammarModels.length > 0
                      ? `已就绪，大幅提升长句组词与同音词准确度（${availableGrammarModels.map((m) => `${m.filename} · ${m.size_formatted}`).join(' / ')}）`
                      : '未下载（开启后将按需下载约 366 MB 本地模型，显著提升整句打字准确度）'}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                {availableGrammarModels.length === 0 && !downloadingGrammar && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleToggleGrammar(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      height: '28px',
                      padding: '0 12px',
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <Download size={13} />
                    <span>下载并启用</span>
                  </button>
                )}
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    disabled={downloadingGrammar}
                    checked={Boolean(toggles.enable_grammar) || downloadingGrammar}
                    onChange={(e) => handleToggleGrammar(e.target.checked)}
                  />
                  <span className="slider" />
                </label>
              </div>
            </div>

            {availableGrammarModels.length === 0 && !downloadingGrammar && (
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>下载线路（国内无法直连 GitHub 时可切换公共镜像）：</span>
                <select
                  value={mirrorMode}
                  onChange={(e) => setMirrorMode(e.target.value)}
                  style={{ padding: '4px 8px', fontSize: '11.5px', borderRadius: '4px' }}
                >
                  <option value="direct">直连 GitHub（默认）</option>
                  <option value="https://ghfast.top">ghfast.top 公共加速</option>
                  <option value="https://gh-proxy.com">gh-proxy.com 公共加速</option>
                  <option value="custom">自定义镜像前缀...</option>
                </select>
                {mirrorMode === 'custom' && (
                  <input
                    type="text"
                    value={customMirror}
                    onChange={(e) => setCustomMirror(e.target.value)}
                    placeholder="如 https://ghfast.top"
                    style={{ width: '190px', padding: '4px 8px', fontSize: '11.5px' }}
                  />
                )}
              </div>
            )}

            {downloadingGrammar && grammarProgress && (
              <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--accent)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Download size={13} /> {grammarProgress.message}
                  </span>
                  <span className="mono">{grammarProgress.percent}%</span>
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--bg-elevated)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${grammarProgress.percent}%`,
                      height: '100%',
                      backgroundColor: 'var(--accent)',
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>
              </div>
            )}

            {grammarError && (
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--accent-rose)' }}>
                <AlertCircle size={13} /> {grammarError}
              </div>
            )}

            {toggles.enable_grammar && (
              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>已启用模型文件</div>
                  <select
                    value={toggles.grammar_model || availableGrammarModels[0]?.name || 'wanxiang-lts-zh-hans'}
                    onChange={(e) => updateToggles({ grammar_model: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', fontSize: '12px' }}
                  >
                    {availableGrammarModels.map((m) => (
                      <option key={m.name} value={m.name}>{m.filename}</option>
                    ))}
                    {availableGrammarModels.length === 0 && (
                      <option value="wanxiang-lts-zh-hans">wanxiang-lts-zh-hans.gram</option>
                    )}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>长句搭配最大字数（推荐 6）</div>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={toggles.grammar_collocation_max_length ?? 6}
                    onChange={(e) => updateToggles({ grammar_collocation_max_length: parseInt(e.target.value, 10) || 6 })}
                    style={{ width: '100%', padding: '6px 8px', fontSize: '12px' }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>长句搭配最小字数（推荐 2）</div>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={toggles.grammar_collocation_min_length ?? 2}
                    onChange={(e) => updateToggles({ grammar_collocation_min_length: parseInt(e.target.value, 10) || 2 })}
                    style={{ width: '100%', padding: '6px 8px', fontSize: '12px' }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 上下文自动调频与联想 */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 14px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)' }}>上下文自动调频与联想</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
                选「静默上下文调频」会根据前一个词自动调整下一个词的顺位，且不弹出多余联想框（推荐）
              </div>
            </div>
            <select
              value={toggles.user_predict_mode ?? 1}
              onChange={(e) => updateToggles({ user_predict_mode: parseInt(e.target.value, 10) || 0 })}
              style={{ padding: '6px 10px', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}
            >
              <option value={0}>关闭</option>
              <option value={1}>静默上下文调频（推荐）</option>
              <option value={2}>弹出下一词联想</option>
            </select>
          </div>

          {/* 4 项核心调序与自学习开关 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
            {rankingSwitches.map((sw) => (
              <div
                key={sw.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: sw.checked ? '1px solid var(--border-accent)' : '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{sw.title}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px', lineHeight: 1.45 }}>{sw.desc}</div>
                </div>
                <label className="toggle-switch" style={{ flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={sw.checked}
                    onChange={(e) => sw.onChange(e.target.checked)}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            ))}
          </div>

          {/* 简码前置候选位（仅在开启「常用词首字母简码」时显示） */}
          {toggles.abbrev && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '9px 12px',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                简码前置候选位（首字母简码优先插入到第几位，默认第 6 位）
              </div>
              <input
                type="number"
                min={1}
                max={9}
                value={wanxiangAdvanced.abbrev_insert_position ?? 6}
                onChange={(e) =>
                  updateAdv({
                    abbrev_insert_position: Math.max(1, Math.min(9, parseInt(e.target.value, 10) || 6)),
                  })
                }
                style={{ width: '76px', padding: '5px 8px', fontSize: '12px', textAlign: 'center' }}
              />
            </div>
          )}

          {/* 手动调序快捷键指引 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 12px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
              fontSize: '11.5px',
              color: 'var(--text-muted)',
            }}
          >
            <Info size={14} color="var(--accent)" style={{ flexShrink: 0 }} />
            <span>
              想立刻把某个词固定到第一位？打字出现候选框时，直接按 <strong className="mono">Ctrl+P</strong> 置顶（<strong className="mono">Ctrl+J / K</strong> 前后移动，<strong className="mono">Ctrl+L</strong> 还原）；可在「中英文与按键」中启停这组快捷键。
            </span>
          </div>
        </div>
      </div>

      {/* 2. 输入联想与防干扰 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <ShieldCheck size={17} color="var(--accent)" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            2. 输入联想与防干扰
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '10px', marginBottom: '10px' }}>
          {distractionToggles.map((item) => (
            <div
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '10px 12px',
                borderRadius: '6px',
                backgroundColor: (item.preferOn ? item.checked : !item.checked) ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                border: (item.preferOn ? item.checked : !item.checked) ? '1px solid var(--border-accent)' : '1px solid var(--border)',
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{item.title}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px', lineHeight: 1.45 }}>{item.desc}</div>
              </div>
              <label className="toggle-switch" style={{ flexShrink: 0 }}>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => updateAdv({ [item.key]: e.target.checked } as Partial<WanxiangAdvancedConfig>)}
                />
                <span className="slider"></span>
              </label>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '10px 12px',
            borderRadius: '6px',
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
              中英混输自动加空格
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
              控制打英文单词时是否自动插入空格；选「关闭」可避免多余空格（无感推荐关闭）
            </div>
          </div>
          <select
            value={wanxiangAdvanced.english_spacing ?? 'smart'}
            onChange={(e) => updateAdv({ english_spacing: e.target.value })}
            style={{
              padding: '6px 10px',
              borderRadius: '5px',
              fontSize: '12.5px',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-main)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <option value="off">关闭（不自动加空格 · 推荐）</option>
            <option value="smart">智能模式（万象原默认）</option>
            <option value="before">总是在前加空格</option>
            <option value="after">总是在后加空格</option>
          </select>
        </div>
      </div>

      {/* 3. 候选显示与输出格式 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <SlidersHorizontal size={17} color="var(--accent)" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            3. 候选显示与输出格式
          </span>
        </div>

        {/* 颜文字预测独立开关 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '10px 12px',
            marginBottom: '10px',
            borderRadius: '6px',
            backgroundColor: 'var(--bg-tertiary)',
            border: wanxiangAdvanced.kaomoji_enabled ? '1px solid var(--border-accent)' : '1px solid var(--border)',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
              颜文字预测候选（内置 550+ 条精选词库）
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
              打「好耶 / 不屑 / 擦眼泪 / 抱抱」等中文词自动附带颜文字，全拼/双拼通用（默认关闭）
            </div>
          </div>
          <label className="toggle-switch" style={{ flexShrink: 0 }}>
            <input
              type="checkbox"
              checked={Boolean(wanxiangAdvanced.kaomoji_enabled)}
              onChange={(e) => updateAdv({ kaomoji_enabled: e.target.checked })}
            />
            <span className="slider"></span>
          </label>
        </div>

        {/* 候选顺位与数量控制（仅在开启 Emoji 或颜文字时按需展开） */}
        {(toggles.emoji || wanxiangAdvanced.kaomoji_enabled) && (
          <div
            style={{
              padding: '10px 12px',
              marginBottom: '12px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '8px' }}>
              表情与颜文字候选顺位（整页配额控制，防止多表情刷屏）
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
              {toggles.emoji && (
                <>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>Emoji 起始候选位（默认 3）</div>
                    <input
                      type="number"
                      min={2}
                      max={9}
                      value={wanxiangAdvanced.emoji_pos ?? 3}
                      onChange={(e) => updateAdv({ emoji_pos: Math.max(2, Math.min(9, parseInt(e.target.value, 10) || 3)) })}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>Emoji 整页上限（默认 1）</div>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={wanxiangAdvanced.emoji_max_count ?? 1}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        updateAdv({ emoji_max_count: Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(5, parsed)) });
                      }}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '12px' }}
                    />
                  </div>
                </>
              )}
              {wanxiangAdvanced.kaomoji_enabled && (
                <>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>颜文字起始候选位（默认 4）</div>
                    <input
                      type="number"
                      min={2}
                      max={9}
                      value={wanxiangAdvanced.kaomoji_pos ?? 4}
                      onChange={(e) => updateAdv({ kaomoji_pos: Math.max(2, Math.min(9, parseInt(e.target.value, 10) || 4)) })}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>颜文字整页上限（默认 1）</div>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={wanxiangAdvanced.kaomoji_max_count ?? 1}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        updateAdv({ kaomoji_max_count: Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(5, parsed)) });
                      }}
                      style={{ width: '100%', padding: '5px 8px', fontSize: '12px' }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
          {displaySwitches.map((sw) => {
            const checked = Boolean(toggles[sw.key]);
            return (
              <div
                key={sw.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: checked ? '1px solid var(--border-accent)' : '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{sw.title}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px', lineHeight: 1.45 }}>{sw.desc}</div>
                </div>
                <label className="toggle-switch" style={{ flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updateToggles({ [sw.key]: e.target.checked } as Partial<RimeIceToggles>)}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. 词库管理 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={17} color="var(--accent)" />
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              4. 词库管理（官方子词库与外部导入）
            </span>
          </div>
          {userDir && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {onCustomDictsChange && (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={importingDict}
                  onClick={handleImportExternalDict}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '28px', padding: '0 12px', fontSize: '12px', cursor: importingDict ? 'wait' : 'pointer' }}
                >
                  <Upload size={13} />
                  <span>{importingDict ? '正在解析导入...' : '导入词典 (.scel / .bdict / .dict.yaml / .txt)'}</span>
                </button>
              )}
              <button
                type="button"
                className="win11-btn"
                onClick={() => invoke('open_in_explorer', { path: `${userDir}\\dicts` }).catch(() => {})}
              >
                <FolderOpen size={13} /> 打开词库文件夹
              </button>
            </div>
          )}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          勾选需要启用的万象子词库，或导入搜狗 `.scel` / 百度 `.bdict` / Rime 词典（会自动补全带声调拼音），点击右上角「保存并重新部署」后生效。
        </div>

        {importNotice && (
          <div
            style={{
              marginBottom: '10px',
              padding: '8px 12px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              backgroundColor: importNotice.type === 'success' ? 'var(--diff-add-bg)' : 'var(--diff-rem-bg)',
              color: importNotice.type === 'success' ? 'var(--diff-add-text)' : 'var(--diff-rem-text)',
            }}
          >
            {importNotice.type === 'success' ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
            <span>{importNotice.text}</span>
          </div>
        )}

        {mountError && (
          <div style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--accent-rose)' }}>
            <AlertCircle size={13} /> {mountError}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '8px' }}>
          {(mountsInfo?.mounted_tables || []).map((t) => {
            const effectiveEnabled = pendingDictMounts[t.name] ?? t.enabled;
            const missingFile = !t.exists && !effectiveEnabled;
            const isDisabled = missingFile;
            return (
              <label
                key={t.name}
                title={missingFile ? `未在 dicts 目录下检测到 ${t.relative_path}，放入后即可勾选` : t.description || t.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  backgroundColor: effectiveEnabled ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  border: effectiveEnabled ? '1px solid var(--border-accent)' : '1px solid var(--border)',
                  opacity: missingFile ? 0.52 : effectiveEnabled ? 1 : 0.78,
                  cursor: missingFile ? 'not-allowed' : 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  disabled={isDisabled}
                  checked={effectiveEnabled}
                  onChange={(e) => handleToggleTable(t.name, e.target.checked, t.enabled)}
                  style={{ width: '15px', height: '15px', flexShrink: 0, cursor: isDisabled ? 'not-allowed' : 'pointer' }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.description || t.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                    <span className="mono" style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{t.name}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                      · {!t.exists ? '未下载（需放入 dicts/）' : t.size_kb >= 1024 ? `${(t.size_kb / 1024).toFixed(1)} MB` : `${Math.round(t.size_kb)} KB`}
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {/* 已导入的外部/搜狗词库列表 */}
        {customDicts.length > 0 && (
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-main)' }}>
                已导入的外部词库（{customDicts.filter((d) => d.enabled).length} / {customDicts.length} 已启用）
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                非官方词库部署时按单字表自动补全万象声调，极少数多音字可能存在声调偏差
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '8px' }}>
              {customDicts.map((cd) => (
                <div
                  key={cd.file_name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '6px',
                    backgroundColor: cd.enabled ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                    border: cd.enabled ? '1px solid var(--border-accent)' : '1px solid var(--border)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={cd.enabled}
                    onChange={(e) => handleToggleCustomDict(cd.file_name, e.target.checked)}
                    style={{ width: '15px', height: '15px', flexShrink: 0, cursor: 'pointer' }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          backgroundColor: 'rgba(245, 158, 11, 0.16)',
                          color: '#f59e0b',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                          flexShrink: 0,
                        }}
                      >
                        非官方
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cd.description || cd.file_name}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                      <span className="mono" style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{cd.name}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
                        · {cd.size_kb >= 1024 ? `${(cd.size_kb / 1024).toFixed(1)} MB` : `${Math.round(cd.size_kb)} KB`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomDict(cd.file_name)}
                    title={`删除 ${cd.file_name}`}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', padding: '4px', flexShrink: 0 }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5. 拼音模糊音 */}
      <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', verticalAlign: 'middle' }}>
            <Sparkles size={15} color="var(--accent)" />
            <span>5. 拼音模糊音设置（前后鼻音 / 平翘舌容错）</span>
          </span>
        </summary>
        <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
          {fuzzyItems.map((fi) => (
            <label
              key={fi.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                fontSize: '12.5px',
                color: 'var(--text-main)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(fuzzy[fi.key])}
                onChange={(e) => updateFuzzy({ [fi.key]: e.target.checked } as Partial<FuzzyPinyinConfig>)}
              />
              <span>{fi.label}</span>
            </label>
          ))}
        </div>
      </details>

      {/* 6. 低频：快捷指令与极客 YAML 覆写（默认收起） */}
      <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', verticalAlign: 'middle' }}>
            <Terminal size={15} color="var(--accent)" />
            <span>6. 快捷指令（日期 / 计算器 / 拆字）与极客高级模块</span>
          </span>
        </summary>
        <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <WanxiangQuickCmdsCard value={wanxiangAdvanced} onChange={onWanxiangAdvancedChange} />
          <WanxiangAdvancedCard value={wanxiangAdvanced} onChange={onWanxiangAdvancedChange} />
        </div>
      </details>
    </div>
  );
};
