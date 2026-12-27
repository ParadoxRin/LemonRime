import React, { useState, useEffect, useMemo } from 'react';
import { ColorSchemeItem, WeaselStyleConfig, RimeIceToggles } from '../types';
import { CandidatePreview } from './CandidatePreview';
import { fluentAlert } from './FluentDialogHost';
import {
  Palette,
  Layout,
  Type,
  Sliders,
  Monitor,
  Check,
  Search,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Plus,
  X,
  FileCode,
  CheckCircle2,
  AlertCircle,
  Download,
  Copy,
  Trash2,
  Square,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';

interface AppearanceViewProps {
  styleConfig: WeaselStyleConfig;
  presetSchemes: ColorSchemeItem[];
  defaultSchemes?: ColorSchemeItem[];
  toggles?: RimeIceToggles;
  activeSchemaId?: string;
  onChange: (newStyle: WeaselStyleConfig) => void;
  onSchemeChange: (updatedScheme: ColorSchemeItem) => void;
  onSchemeDelete?: (schemeId: string) => void;
}

const fieldLabelStyle: React.CSSProperties = {
  fontSize: '12px',
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: '6px',
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  height: '32px',
  padding: '0 28px 0 10px',
  borderRadius: '6px',
  border: '1px solid var(--border)',
  backgroundColor: 'var(--bg-elevated)',
  color: 'var(--text-main)',
  fontSize: '12.5px',
  fontWeight: 500,
  outline: 'none',
};

const numInputStyle: React.CSSProperties = {
  width: '100%',
  height: '32px',
  padding: '0 10px',
  borderRadius: '6px',
  border: '1px solid var(--border)',
  backgroundColor: 'var(--bg-elevated)',
  color: 'var(--text-main)',
  fontSize: '12.5px',
  outline: 'none',
  boxSizing: 'border-box',
};

const settingRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '14px',
  padding: '10px 12px',
  borderRadius: '6px',
  backgroundColor: 'var(--bg-tertiary)',
  border: '1px solid var(--border)',
};

export const AppearanceView: React.FC<AppearanceViewProps> = ({
  styleConfig,
  presetSchemes,
  defaultSchemes = [],
  toggles,
  activeSchemaId,
  onChange,
  onSchemeChange,
  onSchemeDelete,
}) => {
  const [systemFonts, setSystemFonts] = useState<string[]>([]);
  const [fontSearch, setFontSearch] = useState('');
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportedYaml, setExportedYaml] = useState('');
  const [copiedToast, setCopiedToast] = useState(false);
  const [confirmDeleteSchemeId, setConfirmDeleteSchemeId] = useState<string | null>(null);
  const [isPreviewPinned, setIsPreviewPinned] = useState(true);
  const [previewEnv, setPreviewEnv] = useState<'light' | 'dark'>('light');

  const [showNewModal, setShowNewModal] = useState(false);
  const [modalMode, setModalMode] = useState<'yaml' | 'manual'>('yaml');
  const [yamlText, setYamlText] = useState('');
  const [yamlError, setYamlError] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<ColorSchemeItem | null>(null);

  const [manualName, setManualName] = useState('');
  const [manualId, setManualId] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [manualFormat, setManualFormat] = useState<'argb' | 'rgba' | 'abgr'>('abgr');
  const [manualColors, setManualColors] = useState({
    back_color: '#F9F9F9',
    text_color: '#1B1B1B',
    candidate_text_color: '#1B1B1B',
    hilited_back_color: '#EAEAEA',
    hilited_text_color: '#1B1B1B',
    border_color: '#DCDCDC',
    label_color: '#333333',
    comment_text_color: '#737373',
  });

  useEffect(() => {
    invoke<string[]>('get_system_fonts')
      .then((fonts) => setSystemFonts(fonts))
      .catch((err) => console.error('Failed to load system fonts:', err));
  }, []);

  const filteredFonts = useMemo(() => {
    if (!fontSearch.trim()) return systemFonts.slice(0, 80);
    const q = fontSearch.toLowerCase();
    return systemFonts.filter((f) => f.toLowerCase().includes(q));
  }, [systemFonts, fontSearch]);

  const currentScheme = presetSchemes.find((s) => s.id === styleConfig.color_scheme) ||
    presetSchemes[0] || {
      id: 'default',
      name: '默认皮肤',
      author: 'Rime',
      back_color: '#F9F9F9',
      text_color: '#1B1B1B',
      label_color: '#333333',
      candidate_text_color: '#1B1B1B',
      hilited_text_color: '#1B1B1B',
      hilited_back_color: '#EAEAEA',
      border_color: '#DCDCDC',
      comment_text_color: '#737373',
    };

  const darkSchemeObj =
    presetSchemes.find((s) => s.id === styleConfig.color_scheme_dark) || currentScheme;

  const editingScheme =
    previewEnv === 'dark' && styleConfig.color_scheme_dark ? darkSchemeObj : currentScheme;

  const customSchemes = useMemo(() => {
    const defaultIds = new Set(defaultSchemes.map((d) => d.id));
    return presetSchemes.filter((s) => !defaultIds.has(s.id));
  }, [presetSchemes, defaultSchemes]);

  const isCurrentCustom = useMemo(
    () => customSchemes.some((s) => s.id === currentScheme.id),
    [customSchemes, currentScheme.id]
  );

  const updateStyle = (partial: Partial<WeaselStyleConfig>) => {
    onChange({ ...styleConfig, ...partial });
  };

  const handleConfirmDeleteScheme = (schemeId: string) => {
    if (!onSchemeDelete) return;
    onSchemeDelete(schemeId);
    setConfirmDeleteSchemeId(null);
  };

  const toValidHex = (val: string) => {
    if (!val) return '#333333';
    let clean = val.replace(/[^0-9a-fA-F]/g, '');
    if (clean.length === 3) {
      clean = clean
        .split('')
        .map((c) => c + c)
        .join('');
    }
    while (clean.length < 6) clean += '0';
    return '#' + clean.slice(0, 6).toLowerCase();
  };

  const getEffectiveColor = (key: keyof ColorSchemeItem): string => {
    if (key === 'hilited_candidate_back_color') {
      return editingScheme.hilited_candidate_back_color || editingScheme.hilited_back_color || '#eaeaea';
    }
    if (key === 'hilited_candidate_text_color') {
      return editingScheme.hilited_candidate_text_color || editingScheme.hilited_text_color || '#1b1b1b';
    }
    if (key === 'hilited_label_color') {
      return (
        editingScheme.hilited_label_color ||
        editingScheme.hilited_candidate_text_color ||
        editingScheme.label_color ||
        '#1b1b1b'
      );
    }
    if (key === 'hilited_comment_text_color') {
      return editingScheme.hilited_comment_text_color || editingScheme.candidate_text_color || '#5c5c5c';
    }
    if (key === 'hilited_mark_color') {
      return editingScheme.hilited_mark_color || '#0067c0';
    }
    if (key === 'shadow_color') {
      return editingScheme.shadow_color || '#00000022';
    }
    return (editingScheme[key] as string) || '#000000';
  };

  const updateColor = (field: keyof ColorSchemeItem, val: string) => {
    let normalized = val.trim();
    if (!normalized.startsWith('#') && !normalized.startsWith('0x') && !normalized.startsWith('0X')) {
      normalized = `#${normalized}`;
    }
    onSchemeChange({ ...editingScheme, [field]: normalized });
  };

  const isColorModified = useMemo(() => {
    const def = defaultSchemes.find((s) => s.id === editingScheme.id);
    if (!def) return false;
    const eq = (a?: string, b?: string) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
    return !(
      eq(editingScheme.back_color, def.back_color) &&
      eq(editingScheme.text_color, def.text_color) &&
      eq(editingScheme.label_color, def.label_color) &&
      eq(editingScheme.candidate_text_color, def.candidate_text_color) &&
      eq(editingScheme.hilited_text_color, def.hilited_text_color) &&
      eq(editingScheme.hilited_back_color, def.hilited_back_color) &&
      eq(editingScheme.hilited_candidate_back_color, def.hilited_candidate_back_color) &&
      eq(editingScheme.hilited_candidate_text_color, def.hilited_candidate_text_color) &&
      eq(editingScheme.hilited_label_color, def.hilited_label_color) &&
      eq(editingScheme.hilited_comment_text_color, def.hilited_comment_text_color) &&
      eq(editingScheme.hilited_mark_color, def.hilited_mark_color) &&
      eq(editingScheme.shadow_color, def.shadow_color) &&
      eq(editingScheme.border_color, def.border_color) &&
      eq(editingScheme.comment_text_color, def.comment_text_color)
    );
  }, [editingScheme, defaultSchemes]);

  const handleResetColors = () => {
    const def = defaultSchemes.find((s) => s.id === editingScheme.id);
    if (def) {
      onSchemeChange({ ...def });
      setResetToast(true);
      setTimeout(() => setResetToast(false), 2500);
    }
  };

  const applyPrimaryFont = (fontName: string) => {
    const parts = (styleConfig.font_face || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const rawFallbacks =
      parts.length > 1
        ? parts.slice(1).filter((f) => f.toLowerCase() !== fontName.toLowerCase())
        : ['Segoe UI Emoji', 'Segoe UI Variable Text', 'Segoe UI Symbol'].filter(
            (f) => f.toLowerCase() !== fontName.toLowerCase()
          );
    // 确保 Segoe UI Emoji 始终位于 Segoe UI Variable Text / Segoe UI Symbol 之前，防止 DirectWrite 渲染成黑白线框 Emoji
    const withoutEmoji = rawFallbacks.filter((f) => f.toLowerCase() !== 'segoe ui emoji');
    const fallbacks =
      fontName.toLowerCase() === 'segoe ui emoji'
        ? withoutEmoji
        : ['Segoe UI Emoji', ...withoutEmoji];
    updateStyle({ font_face: [fontName, ...fallbacks].join(', ') });
  };

  const colorItems: { key: keyof ColorSchemeItem; label: string; desc: string }[] = [
    { key: 'back_color', label: '候选框背景色', desc: '候选窗口整体底色' },
    { key: 'border_color', label: '边框颜色', desc: '外框线颜色（边框宽度 > 0 生效）' },
    { key: 'shadow_color', label: '投影阴影颜色', desc: '支持 8 位含透明度（如 #00000022）' },
    { key: 'hilited_candidate_back_color', label: '高亮候选背景', desc: '首选词底色' },
    { key: 'hilited_candidate_text_color', label: '高亮候选文字', desc: '首选词文字色' },
    { key: 'hilited_label_color', label: '高亮序号标签', desc: '首选词序号颜色' },
    { key: 'hilited_mark_color', label: '首选项指示条色', desc: '左侧竖条 / 色标颜色' },
    { key: 'candidate_text_color', label: '普通候选文字', desc: '其余候选项文字色' },
    { key: 'label_color', label: '普通序号标签', desc: '非高亮项 1 2 3 序号色' },
    { key: 'comment_text_color', label: '普通拼音/释义', desc: '普通候选注释色' },
    { key: 'hilited_comment_text_color', label: '高亮拼音/释义', desc: '高亮候选注释色' },
  ];

  const handleValidateYaml = async (text: string) => {
    setYamlText(text);
    if (!text.trim()) {
      setYamlError(null);
      setParsedPreview(null);
      return;
    }
    try {
      const parsed = await invoke<ColorSchemeItem>('parse_color_scheme_yaml', { yamlStr: text });
      setParsedPreview(parsed);
      setYamlError(null);
    } catch (err: any) {
      setYamlError(typeof err === 'string' ? err : 'YAML 解析失败，请检查格式');
      setParsedPreview(null);
    }
  };

  const handleFillSample = () => {
    const sample = `name: "抹茶/matcha"
author: "AIME"
color_format: argb
back_color: 0xF5F4F9F1
border_color: 0x1F4D7C0F
text_color: 0xFF4D7C0F
hilited_text_color: 0xFF365314
hilited_back_color: 0x1F65A30D
candidate_text_color: 0xFF1A2E05
comment_text_color: 0xFF84A36B
label_color: 0xFF9CB88A
hilited_candidate_back_color: 0xFF4D7C0F
hilited_candidate_text_color: 0xFFF7FEE7
hilited_comment_text_color: 0xFFD9F99D`;
    handleValidateYaml(sample);
  };

  const handleApplyYaml = async () => {
    if (!yamlText.trim()) {
      setYamlError('请先输入或粘贴 YAML 代码');
      return;
    }
    try {
      const scheme = await invoke<ColorSchemeItem>('parse_color_scheme_yaml', { yamlStr: yamlText });
      onSchemeChange(scheme);
      setPreviewEnv('light');
      setShowNewModal(false);
      setSuccessToast(`已创建并应用皮肤「${scheme.name}」`);
      setTimeout(() => setSuccessToast(null), 3000);
    } catch (err: any) {
      setYamlError(typeof err === 'string' ? err : 'YAML 格式校验失败，请检查');
    }
  };

  const handleApplyManual = () => {
    const trimmedName = manualName.trim();
    if (!trimmedName) {
      void fluentAlert({
        title: '缺少皮肤名称',
        message: '请输入皮肤方案名称后再保存。',
        tone: 'warning',
      });
      return;
    }
    let sid = manualId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!sid) {
      const candidate = trimmedName.includes('/') ? trimmedName.split('/')[1] : trimmedName;
      sid = candidate.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '');
      if (!sid) sid = `custom_${Date.now()}`;
    }
    const newScheme: ColorSchemeItem = {
      id: sid,
      name: trimmedName,
      author: manualAuthor.trim() || 'User',
      color_format: manualFormat,
      back_color: manualColors.back_color,
      text_color: manualColors.text_color,
      label_color: manualColors.label_color,
      candidate_text_color: manualColors.candidate_text_color,
      hilited_text_color: manualColors.hilited_text_color,
      hilited_back_color: manualColors.hilited_back_color,
      hilited_candidate_back_color: manualColors.hilited_back_color,
      hilited_candidate_text_color: manualColors.hilited_text_color,
      border_color: manualColors.border_color,
      comment_text_color: manualColors.comment_text_color,
    };
    onSchemeChange(newScheme);
    setPreviewEnv('light');
    setShowNewModal(false);
    setSuccessToast(`已创建并应用皮肤「${newScheme.name}」`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const generateSchemeYaml = (scheme: ColorSchemeItem) => {
    const sid = scheme.id || 'custom_scheme';
    const fmt = scheme.color_format || 'abgr';

    const toRimeHex = (hex: string, format: string) => {
      const clean = hex.replace('#', '').replace(/^0x/i, '');
      if (format === 'argb') {
        if (clean.length === 8) return `0x${clean.slice(6, 8)}${clean.slice(0, 6)}`.toLowerCase();
        return `0xff${clean.padStart(6, '0')}`.toLowerCase();
      }
      if (format === 'rgba') {
        return `0x${clean.toLowerCase()}`;
      }
      if (clean.length === 8) {
        return `0x${clean.slice(6, 8)}${clean.slice(4, 6)}${clean.slice(2, 4)}${clean.slice(0, 2)}`.toLowerCase();
      }
      if (clean.length >= 6) {
        return `0x${clean.slice(4, 6)}${clean.slice(2, 4)}${clean.slice(0, 2)}`.toLowerCase();
      }
      return `0x${clean.toLowerCase()}`;
    };

    let yaml = `# Rime Weasel 皮肤配色方案: ${scheme.name}\npreset_color_schemes:\n  ${sid}:\n`;
    yaml += `    name: "${scheme.name}"\n`;
    yaml += `    author: "${scheme.author || 'User'}"\n`;
    if (fmt !== 'abgr') yaml += `    color_format: ${fmt}\n`;
    yaml += `    back_color: ${toRimeHex(scheme.back_color, fmt)}\n`;
    yaml += `    text_color: ${toRimeHex(scheme.text_color, fmt)}\n`;
    yaml += `    label_color: ${toRimeHex(scheme.label_color, fmt)}\n`;
    yaml += `    candidate_text_color: ${toRimeHex(scheme.candidate_text_color, fmt)}\n`;
    yaml += `    comment_text_color: ${toRimeHex(scheme.comment_text_color, fmt)}\n`;
    yaml += `    hilited_text_color: ${toRimeHex(scheme.hilited_text_color, fmt)}\n`;
    yaml += `    hilited_back_color: ${toRimeHex(scheme.hilited_back_color, fmt)}\n`;
    if (scheme.hilited_candidate_text_color) {
      yaml += `    hilited_candidate_text_color: ${toRimeHex(scheme.hilited_candidate_text_color, fmt)}\n`;
    }
    if (scheme.hilited_candidate_back_color) {
      yaml += `    hilited_candidate_back_color: ${toRimeHex(scheme.hilited_candidate_back_color, fmt)}\n`;
    }
    if (scheme.hilited_label_color) {
      yaml += `    hilited_label_color: ${toRimeHex(scheme.hilited_label_color, fmt)}\n`;
    }
    if (scheme.hilited_comment_text_color) {
      yaml += `    hilited_comment_text_color: ${toRimeHex(scheme.hilited_comment_text_color, fmt)}\n`;
    }
    if (scheme.hilited_mark_color) {
      yaml += `    hilited_mark_color: ${toRimeHex(scheme.hilited_mark_color, fmt)}\n`;
    }
    if (scheme.shadow_color) {
      yaml += `    shadow_color: ${toRimeHex(scheme.shadow_color, fmt)}\n`;
    }
    yaml += `    border_color: ${toRimeHex(scheme.border_color, fmt)}\n`;
    return yaml;
  };

  const handleOpenExportModal = () => {
    setExportedYaml(generateSchemeYaml(editingScheme));
    setShowExportModal(true);
    setCopiedToast(false);
  };

  const handleCopyExported = async () => {
    try {
      await navigator.clipboard.writeText(exportedYaml);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    } catch {
      // ignore
    }
  };

  const primaryFontLower = (styleConfig.font_face || '').split(',')[0].trim().toLowerCase();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '28px' }}>
      {/* 顶部实时预览区（内含真小狼毫对照测试框） */}
      <div
        className="glass-panel"
        style={{
          padding: '16px 20px',
          borderRadius: '8px',
          position: isPreviewPinned ? 'sticky' : 'static',
          top: 0,
          zIndex: 30,
          boxShadow: isPreviewPinned ? '0 6px 18px rgba(0, 0, 0, 0.22)' : undefined,
        }}
      >
        <CandidatePreview
          styleConfig={styleConfig}
          activeScheme={currentScheme}
          darkScheme={darkSchemeObj}
          toggles={toggles}
          activeSchemaId={activeSchemaId}
          isPinned={isPreviewPinned}
          onTogglePin={() => setIsPreviewPinned((p) => !p)}
          previewEnv={previewEnv}
          onPreviewEnvChange={setPreviewEnv}
        />
      </div>

      {/* 1. 皮肤与配色 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            <Palette size={17} color="var(--accent)" />
            <span>1. 皮肤与配色</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {successToast && (
              <span style={{ fontSize: '12px', color: 'var(--accent-green)', fontWeight: 600 }}>
                {successToast}
              </span>
            )}
            {resetToast && (
              <span style={{ fontSize: '12px', color: 'var(--accent-green)', fontWeight: 600 }}>
                已恢复默认颜色
              </span>
            )}
            <button
              type="button"
              className="win11-btn"
              onClick={() => {
                setShowNewModal(true);
                setYamlError(null);
              }}
            >
              <Plus size={13} /> 新建 / 导入
            </button>
            <button type="button" className="win11-btn" onClick={handleOpenExportModal}>
              <Download size={13} /> 导出 YAML
            </button>
            {isColorModified && (
              <button type="button" className="win11-btn" onClick={handleResetColors}>
                <RotateCcw size={13} /> 恢复默认色
              </button>
            )}
            {isCurrentCustom && onSchemeDelete && (
              confirmDeleteSchemeId === currentScheme.id ? (
                <div style={{ display: 'inline-flex', gap: '4px' }}>
                  <button
                    type="button"
                    className="win11-btn"
                    style={{ color: 'var(--accent-rose)', borderColor: 'var(--accent-rose)' }}
                    onClick={() => handleConfirmDeleteScheme(currentScheme.id)}
                  >
                    确认删除
                  </button>
                  <button type="button" className="win11-btn" onClick={() => setConfirmDeleteSchemeId(null)}>
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="win11-btn"
                  style={{ color: 'var(--accent-rose)' }}
                  onClick={() => setConfirmDeleteSchemeId(currentScheme.id)}
                >
                  <Trash2 size={13} /> 删除
                </button>
              )
            )}
          </div>
        </div>

        {/* 浅色 / 深色双皮肤选择器 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
          <div>
            <div style={fieldLabelStyle}>浅色 / 默认皮肤 (color_scheme)</div>
            <select
              value={styleConfig.color_scheme}
              onChange={(e) => {
                setConfirmDeleteSchemeId(null);
                setPreviewEnv('light');
                updateStyle({ color_scheme: e.target.value });
              }}
              style={selectStyle}
            >
              {presetSchemes.map((s) => {
                const isCustom = !defaultSchemes.some((d) => d.id === s.id);
                return (
                  <option key={s.id} value={s.id}>
                    {isCustom ? '[自定义] ' : ''}
                    {s.name} ({s.author})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <div style={fieldLabelStyle}>深色模式皮肤 (color_scheme_dark)</div>
            <select
              value={!styleConfig.color_scheme_dark ? '__follow__' : styleConfig.color_scheme_dark}
              onChange={(e) => {
                const val = e.target.value;
                setPreviewEnv('dark');
                updateStyle({ color_scheme_dark: val === '__follow__' ? '' : val });
              }}
              style={selectStyle}
            >
              <option value="__follow__">跟随默认皮肤</option>
              {presetSchemes.map((s) => {
                const isCustom = !defaultSchemes.some((d) => d.id === s.id);
                return (
                  <option key={s.id} value={s.id}>
                    {isCustom ? '[自定义] ' : ''}
                    {s.name} ({s.author})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* 已安装的自定义皮肤快捷芯片 */}
        {customSchemes.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)', fontWeight: 600 }}>自定义皮肤：</span>
            {customSchemes.map((cs) => {
              const isSelected = cs.id === styleConfig.color_scheme;
              const isConfirming = confirmDeleteSchemeId === cs.id;
              return (
                <div
                  key={cs.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '6px',
                    backgroundColor: isSelected ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                    border: isSelected ? '1px solid var(--accent)' : '1px solid var(--border)',
                    fontSize: '12px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteSchemeId(null);
                      setPreviewEnv('light');
                      updateStyle({ color_scheme: cs.id });
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      color: isSelected ? 'var(--accent)' : 'var(--text-main)',
                      fontWeight: isSelected ? 700 : 500,
                    }}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: toValidHex(cs.back_color),
                        border: `1.5px solid ${toValidHex(cs.hilited_mark_color || cs.border_color)}`,
                      }}
                    />
                    <span>{cs.name}</span>
                  </button>
                  {onSchemeDelete &&
                    (isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleConfirmDeleteScheme(cs.id)}
                          style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', fontSize: '11px', fontWeight: 700, cursor: 'pointer', padding: '0 2px' }}
                        >
                          删
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSchemeId(null)}
                          style={{ background: 'none', border: 'none', color: 'var(--text-dim)', fontSize: '11px', cursor: 'pointer', padding: '0 2px' }}
                        >
                          取消
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSchemeId(cs.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '0 2px', display: 'inline-flex' }}
                        title={`删除「${cs.name}」`}
                      >
                        <Trash2 size={12} />
                      </button>
                    ))}
                </div>
              );
            })}
          </div>
        )}

        {/* 实时调色盘（可折叠） */}
        <details style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', userSelect: 'none' }}>
            实时调色盘微调（{colorItems.length} 项 · 当前：{editingScheme.name}）
          </summary>
          <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '8px' }}>
            {colorItems.map((item) => {
              const hexVal = getEffectiveColor(item.key);
              return (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main)' }}>{item.label}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{item.desc}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <input
                      type="color"
                      value={toValidHex(hexVal)}
                      onChange={(e) => {
                        let nextVal = e.target.value;
                        if (item.key === 'shadow_color') {
                          const existingClean = hexVal.replace(/[^0-9a-fA-F]/g, '');
                          const alphaHex = existingClean.length === 8 ? existingClean.slice(6, 8) : '22';
                          nextVal = `${nextVal}${alphaHex}`;
                        }
                        updateColor(item.key, nextVal);
                      }}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '5px',
                        border: '1px solid var(--border)',
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                        padding: 0,
                      }}
                    />
                    <input
                      type="text"
                      value={hexVal}
                      onChange={(e) => updateColor(item.key, e.target.value)}
                      className="mono"
                      style={{
                        width: '88px',
                        height: '28px',
                        padding: '0 6px',
                        borderRadius: '5px',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent)',
                        border: '1px solid var(--border)',
                        fontSize: '11.5px',
                        textAlign: 'center',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      </div>

      {/* 2. 布局、候选与指示样式 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
          <Layout size={17} color="var(--accent)" />
          <span>2. 布局、候选与指示样式</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
          {/* 横排 / 竖排 */}
          <div>
            <div style={fieldLabelStyle}>候选排列方向 (horizontal)</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => updateStyle({ horizontal: true })}
                style={{
                  height: '32px',
                  borderRadius: '6px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: styleConfig.horizontal ? '1px solid var(--accent)' : '1px solid var(--border)',
                  backgroundColor: styleConfig.horizontal ? 'var(--accent-glow)' : 'var(--bg-elevated)',
                  color: styleConfig.horizontal ? 'var(--accent)' : 'var(--text-main)',
                }}
              >
                横排展示
              </button>
              <button
                type="button"
                onClick={() => updateStyle({ horizontal: false })}
                style={{
                  height: '32px',
                  borderRadius: '6px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: !styleConfig.horizontal ? '1px solid var(--accent)' : '1px solid var(--border)',
                  backgroundColor: !styleConfig.horizontal ? 'var(--accent-glow)' : 'var(--bg-elevated)',
                  color: !styleConfig.horizontal ? 'var(--accent)' : 'var(--text-main)',
                }}
              >
                竖排展示
              </button>
            </div>
          </div>

          {/* 候选词个数 */}
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>每页候选词个数 (page_size)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.page_size} 词</span>
            </div>
            <input
              type="range"
              min={3}
              max={9}
              value={styleConfig.page_size}
              onChange={(e) => updateStyle({ page_size: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer', marginTop: '6px' }}
            />
          </div>
        </div>

        {/* 行内预编辑与预编辑类型 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', alignItems: 'center' }}>
          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>行内预编辑 (inline_preedit)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>拼音编码直接嵌在光标处，候选框仅显示候选词</div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={styleConfig.inline_preedit}
                onChange={(e) => updateStyle({ inline_preedit: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>
          <div>
            <div style={fieldLabelStyle}>预编辑区内容 (preedit_type)</div>
            <select
              value={styleConfig.preedit_type ?? 'composition'}
              onChange={(e) => updateStyle({ preedit_type: e.target.value })}
              style={selectStyle}
            >
              <option value="composition">拼音编码 (composition)</option>
              <option value="preview">首选词预览 (preview)</option>
              <option value="preview_all">首选词 + 编码 (preview_all)</option>
            </select>
          </div>
        </div>

        {/* 序号格式、指示条、对齐、截断长度 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <div style={fieldLabelStyle}>序号格式 (label_format)</div>
            <select
              value={styleConfig.label_format ?? '%s'}
              onChange={(e) => updateStyle({ label_format: e.target.value })}
              style={selectStyle}
            >
              <option value="%s">无点（1 2 3）</option>
              <option value="%s.">带点（1. 2. 3.）</option>
              <option value="%s、">顿号（1、2、3、）</option>
            </select>
          </div>

          <div>
            <div style={fieldLabelStyle}>首选项指示条 (mark_text)</div>
            <select
              value={styleConfig.mark_text ?? '❙'}
              onChange={(e) => updateStyle({ mark_text: e.target.value })}
              style={selectStyle}
            >
              <option value="❙">Win11 中粗竖条（❙）</option>
              <option value="|">细竖条（|）</option>
              <option value="▎">宽竖条（▎）</option>
              <option value="">隐藏指示条</option>
              {styleConfig.mark_text !== undefined &&
                !['❙', '|', '▎', ''].includes(styleConfig.mark_text) && (
                  <option value={styleConfig.mark_text}>自定义（{styleConfig.mark_text}）</option>
                )}
            </select>
          </div>

          <div>
            <div style={fieldLabelStyle}>候选项对齐 (align_type)</div>
            <select
              value={styleConfig.align_type ?? 'center'}
              onChange={(e) => updateStyle({ align_type: e.target.value })}
              style={selectStyle}
            >
              <option value="center">居中 (center)</option>
              <option value="top">顶对齐 (top)</option>
              <option value="bottom">底对齐 (bottom)</option>
            </select>
          </div>

          <div>
            <div style={fieldLabelStyle}>候选截断长度 (abbreviate)</div>
            <input
              type="number"
              min={0}
              max={200}
              value={styleConfig.candidate_abbreviate_length ?? 30}
              onChange={(e) =>
                updateStyle({ candidate_abbreviate_length: parseInt(e.target.value, 10) || 0 })
              }
              style={numInputStyle}
            />
          </div>
        </div>
      </div>

      {/* 3. 字体与渲染 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            <Type size={17} color="var(--accent)" />
            <span>3. 字体与渲染</span>
          </div>
          <button
            type="button"
            className="win11-btn"
            onClick={() => setShowFontPicker((v) => !v)}
          >
            <Search size={13} />
            {showFontPicker ? '收起本机字体库' : `浏览本机字体 (${systemFonts.length})`}
            {showFontPicker ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {/* 主字体 + 字号 + 抗锯齿 */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px', alignItems: 'end' }}>
          <div>
            <div style={fieldLabelStyle}>主候选字体 (font_face)</div>
            <input
              type="text"
              value={styleConfig.font_face}
              onChange={(e) => updateStyle({ font_face: e.target.value })}
              placeholder="Microsoft YaHei UI"
              style={numInputStyle}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>候选字号 (font_point)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.font_point} pt</span>
            </div>
            <input
              type="range"
              min={9}
              max={24}
              value={styleConfig.font_point}
              onChange={(e) => updateStyle({ font_point: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer', marginBottom: '6px' }}
            />
          </div>
          <div>
            <div style={fieldLabelStyle}>抗锯齿模式 (antialias_mode)</div>
            <select
              value={styleConfig.antialias_mode ?? 'grayscale'}
              onChange={(e) => updateStyle({ antialias_mode: e.target.value })}
              style={selectStyle}
            >
              <option value="grayscale">灰度抗锯齿 (grayscale)</option>
              <option value="cleartype">ClearType 次像素</option>
              <option value="default">跟随系统 (default)</option>
              <option value="aliased">无抗锯齿 (aliased)</option>
            </select>
          </div>
        </div>

        {/* 可展开本机字体搜索列表 */}
        {showFontPicker && (
          <div
            style={{
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '10px', color: 'var(--text-dim)' }} />
              <input
                type="text"
                value={fontSearch}
                onChange={(e) => setFontSearch(e.target.value)}
                placeholder="搜索本机已安装字体..."
                style={{ ...numInputStyle, paddingLeft: '30px' }}
              />
              {fontSearch && (
                <button type="button" className="win11-btn" onClick={() => setFontSearch('')}>
                  清空
                </button>
              )}
            </div>
            <div
              style={{
                overflowY: 'auto',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                gap: '6px',
                maxHeight: '190px',
              }}
            >
              {filteredFonts.map((fontName) => {
                const isSelected = primaryFontLower === fontName.toLowerCase();
                return (
                  <button
                    key={fontName}
                    type="button"
                    onClick={() => applyPrimaryFont(fontName)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      textAlign: 'left',
                      backgroundColor: isSelected ? 'var(--accent-glow)' : 'var(--bg-elevated)',
                      border: isSelected ? '1px solid var(--accent)' : '1px solid var(--border)',
                      color: isSelected ? 'var(--accent)' : 'var(--text-main)',
                      fontSize: '12px',
                      fontWeight: isSelected ? 700 : 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                      overflow: 'hidden',
                      fontFamily: fontName,
                    }}
                    title={fontName}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {fontName}
                    </span>
                    {isSelected && <Check size={12} style={{ flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 次级字体与行距微调（默认收起） */}
        <details style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', userSelect: 'none' }}>
            序号 / 注释独立字体与行距微调
          </summary>
          <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div>
              <div style={fieldLabelStyle}>序号字体 (label_font_face)</div>
              <input
                type="text"
                value={styleConfig.label_font_face || ''}
                onChange={(e) => updateStyle({ label_font_face: e.target.value.trim() ? e.target.value : undefined })}
                placeholder="留空跟随主字体"
                style={numInputStyle}
              />
            </div>
            <div>
              <div style={fieldLabelStyle}>序号字号 (label_font_point)</div>
              <input
                type="number"
                min={8}
                max={24}
                value={styleConfig.label_font_point ?? Math.max(10, styleConfig.font_point - 1)}
                onChange={(e) => updateStyle({ label_font_point: parseInt(e.target.value, 10) || 10 })}
                style={numInputStyle}
              />
            </div>
            <div>
              <div style={fieldLabelStyle}>注释/拼音字体 (comment_font_face)</div>
              <input
                type="text"
                value={styleConfig.comment_font_face || ''}
                onChange={(e) => updateStyle({ comment_font_face: e.target.value.trim() ? e.target.value : undefined })}
                placeholder="留空跟随主字体"
                style={numInputStyle}
              />
            </div>
            <div>
              <div style={fieldLabelStyle}>注释字号 (comment_font_point)</div>
              <input
                type="number"
                min={8}
                max={24}
                value={styleConfig.comment_font_point ?? Math.max(10, styleConfig.font_point - 1)}
                onChange={(e) => updateStyle({ comment_font_point: parseInt(e.target.value, 10) || 10 })}
                style={numInputStyle}
              />
            </div>
            <div>
              <div style={fieldLabelStyle}>行距 / 基线偏移 (linespacing / baseline)</div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="number"
                  placeholder="行距"
                  value={styleConfig.linespacing ?? ''}
                  onChange={(e) =>
                    updateStyle({ linespacing: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                  }
                  style={numInputStyle}
                />
                <input
                  type="number"
                  placeholder="基线"
                  value={styleConfig.baseline ?? ''}
                  onChange={(e) =>
                    updateStyle({ baseline: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                  }
                  style={numInputStyle}
                />
              </div>
            </div>
          </div>
        </details>
      </div>

      {/* 4. 几何尺寸、圆角与阴影 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
          <Square size={17} color="var(--accent)" />
          <span>4. 几何尺寸、圆角与阴影</span>
        </div>

        {/* 边距与间距 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>窗口水平边距 (margin_x)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.margin_x ?? 12} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              value={styleConfig.margin_x ?? 12}
              onChange={(e) => updateStyle({ margin_x: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>窗口垂直边距 (margin_y)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.margin_y ?? 8} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={styleConfig.margin_y ?? 8}
              onChange={(e) => updateStyle({ margin_y: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>候选词间距 (candidate_spacing)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.candidate_spacing ?? 16} px</span>
            </div>
            <input
              type="range"
              min={4}
              max={36}
              value={styleConfig.candidate_spacing ?? 16}
              onChange={(e) => updateStyle({ candidate_spacing: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>编码与候选间距 (spacing)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.spacing ?? 6} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={styleConfig.spacing ?? 6}
              onChange={(e) => updateStyle({ spacing: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
        </div>

        {/* 圆角、边框与阴影半径 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>窗口圆角 (corner_radius)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.corner_radius} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              value={styleConfig.corner_radius}
              onChange={(e) => updateStyle({ corner_radius: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>高亮块圆角 (hilited_corner_radius)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.hilited_corner_radius ?? 4} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={16}
              value={styleConfig.hilited_corner_radius ?? 4}
              onChange={(e) => updateStyle({ hilited_corner_radius: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>外边框宽度 (border_width)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.border_width} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              value={styleConfig.border_width}
              onChange={(e) => updateStyle({ border_width: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
          <div>
            <div style={{ ...fieldLabelStyle, display: 'flex', justifyContent: 'space-between' }}>
              <span>投影阴影半径 (shadow_radius)</span>
              <span className="mono" style={{ color: 'var(--accent)' }}>{styleConfig.shadow_radius ?? 0} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              value={styleConfig.shadow_radius ?? 0}
              onChange={(e) => updateStyle({ shadow_radius: parseInt(e.target.value, 10) })}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </div>
        </div>

        {/* 精细几何数值（高亮内边距、阴影偏移、宽高限制） */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
          <div>
            <div style={fieldLabelStyle}>高亮内边距 (hilite_padding)</div>
            <input
              type="number"
              min={0}
              max={30}
              placeholder="默认"
              value={styleConfig.hilite_padding ?? ''}
              onChange={(e) =>
                updateStyle({
                  hilite_padding: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined,
                  hilite_padding_x: undefined,
                  hilite_padding_y: undefined,
                })
              }
              style={numInputStyle}
            />
          </div>
          <div>
            <div style={fieldLabelStyle}>高亮水平/垂直内边距 (x / y)</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="number"
                min={0}
                max={30}
                placeholder="x"
                value={styleConfig.hilite_padding_x ?? ''}
                onChange={(e) =>
                  updateStyle({ hilite_padding_x: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
              <input
                type="number"
                min={0}
                max={30}
                placeholder="y"
                value={styleConfig.hilite_padding_y ?? ''}
                onChange={(e) =>
                  updateStyle({ hilite_padding_y: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>序号与词间距 (hilite_spacing)</div>
            <input
              type="number"
              min={0}
              max={30}
              placeholder="默认"
              value={styleConfig.hilite_spacing ?? ''}
              onChange={(e) =>
                updateStyle({ hilite_spacing: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
              }
              style={numInputStyle}
            />
          </div>
          <div>
            <div style={fieldLabelStyle}>阴影偏移 (offset_x / y)</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="number"
                min={-30}
                max={30}
                placeholder="X"
                value={styleConfig.shadow_offset_x ?? ''}
                onChange={(e) =>
                  updateStyle({ shadow_offset_x: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
              <input
                type="number"
                min={-30}
                max={30}
                placeholder="Y"
                value={styleConfig.shadow_offset_y ?? ''}
                onChange={(e) =>
                  updateStyle({ shadow_offset_y: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>宽度限制 (min / max_width)</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="number"
                min={0}
                placeholder="min"
                value={styleConfig.min_width ?? ''}
                onChange={(e) =>
                  updateStyle({ min_width: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
              <input
                type="number"
                min={0}
                placeholder="max"
                value={styleConfig.max_width ?? ''}
                onChange={(e) =>
                  updateStyle({ max_width: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
            </div>
          </div>
          <div>
            <div style={fieldLabelStyle}>高度限制 (min / max_height)</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="number"
                min={0}
                placeholder="min"
                value={styleConfig.min_height ?? ''}
                onChange={(e) =>
                  updateStyle({ min_height: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
              <input
                type="number"
                min={0}
                placeholder="max"
                value={styleConfig.max_height ?? ''}
                onChange={(e) =>
                  updateStyle({ max_height: e.target.value !== '' ? parseInt(e.target.value, 10) : undefined })
                }
                style={numInputStyle}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5. 系统交互与通知 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
          <Monitor size={17} color="var(--accent)" />
          <span>5. 系统交互与通知</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '10px' }}>
          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>全局中英文状态同步 (global_ascii)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>所有程序共用同一中英状态，不随切窗口跳变</div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={Boolean(styleConfig.global_ascii)}
                onChange={(e) => updateStyle({ global_ascii: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>

          <div style={settingRowStyle}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>鼠标悬停效果 (hover_type)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>指针滑过候选词时的高亮方式</div>
            </div>
            <select
              value={styleConfig.hover_type ?? 'semi_hilite'}
              onChange={(e) => updateStyle({ hover_type: e.target.value })}
              style={{ ...selectStyle, width: '155px', flexShrink: 0 }}
            >
              <option value="semi_hilite">半高亮 (semi_hilite)</option>
              <option value="hilite">全高亮 (hilite)</option>
              <option value="none">关闭 (none)</option>
            </select>
          </div>

          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>候选框滚轮翻页 (paging_on_scroll)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>指针悬停候选框时滚动滚轮翻页</div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={styleConfig.paging_on_scroll ?? true}
                onChange={(e) => updateStyle({ paging_on_scroll: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>

          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>状态切换悬浮通知 (show_notifications)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>切换中英或简繁时显示提示框</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="number"
                min={200}
                step={100}
                value={styleConfig.show_notifications_time ?? 1200}
                onChange={(e) =>
                  updateStyle({ show_notifications_time: parseInt(e.target.value, 10) || 1200 })
                }
                title="通知停留时长 (ms)"
                style={{ ...numInputStyle, width: '74px', height: '28px', textAlign: 'center' }}
              />
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={styleConfig.show_notifications ?? true}
                  onChange={(e) => updateStyle({ show_notifications: e.target.checked })}
                />
                <span className="slider" />
              </label>
            </div>
          </div>

          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>托盘独立图标 (display_tray_icon)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>在任务栏通知区显示额外小狼毫图标</div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={Boolean(styleConfig.display_tray_icon)}
                onChange={(e) => updateStyle({ display_tray_icon: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>

          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>英文提示跟随鼠标 (ascii_tip_follow_cursor)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>切英文时提示条出现在指针旁而非光标处</div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={Boolean(styleConfig.ascii_tip_follow_cursor)}
                onChange={(e) => updateStyle({ ascii_tip_follow_cursor: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>

          <div style={settingRowStyle}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>左键点击截图 (click_to_capture)</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>左键点击候选框将候选窗截屏到剪贴板</div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={Boolean(styleConfig.click_to_capture)}
                onChange={(e) => updateStyle({ click_to_capture: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>
        </div>
      </div>

      {/* 6. 竖排与全屏高级选项（默认收起） */}
      <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', verticalAlign: 'middle' }}>
            <Sliders size={15} color="var(--accent)" />
            <span>6. 竖排文字与全屏高级选项</span>
          </span>
        </summary>
        <div style={{ marginTop: '14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {[
            { key: 'fullscreen' as const, label: '全屏模式 (fullscreen)' },
            { key: 'vertical_text' as const, label: '竖排文字 (vertical_text)' },
            { key: 'vertical_text_left_to_right' as const, label: '竖排从左到右' },
            { key: 'vertical_text_with_wrap' as const, label: '竖排自动换行' },
            { key: 'vertical_auto_reverse' as const, label: '竖排自动反转' },
          ].map((item) => (
            <label
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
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
                checked={Boolean(styleConfig[item.key])}
                onChange={(e) => updateStyle({ [item.key]: e.target.checked })}
                style={{ width: '15px', height: '15px', accentColor: 'var(--accent)' }}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </details>

      {/* 新建 / 导入皮肤方案模态弹窗 */}
      {showNewModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setShowNewModal(false)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '640px',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '20px',
              borderRadius: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                <FileCode size={17} color="var(--accent)" />
                <span>新建或导入皮肤方案</span>
              </div>
              <button type="button" className="win11-btn" onClick={() => setShowNewModal(false)}>
                <X size={14} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setModalMode('yaml')}
                style={{
                  height: '32px',
                  borderRadius: '6px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: modalMode === 'yaml' ? '1px solid var(--accent)' : '1px solid var(--border)',
                  backgroundColor: modalMode === 'yaml' ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  color: modalMode === 'yaml' ? 'var(--accent)' : 'var(--text-main)',
                }}
              >
                粘贴 YAML 导入
              </button>
              <button
                type="button"
                onClick={() => setModalMode('manual')}
                style={{
                  height: '32px',
                  borderRadius: '6px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: modalMode === 'manual' ? '1px solid var(--accent)' : '1px solid var(--border)',
                  backgroundColor: modalMode === 'manual' ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  color: modalMode === 'manual' ? 'var(--accent)' : 'var(--text-main)',
                }}
              >
                手动调色创建
              </button>
            </div>

            {modalMode === 'yaml' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>粘贴小狼毫皮肤 YAML 片段</span>
                  <button type="button" className="win11-btn" onClick={handleFillSample}>
                    填入示例
                  </button>
                </div>
                <textarea
                  value={yamlText}
                  onChange={(e) => handleValidateYaml(e.target.value)}
                  rows={10}
                  className="mono"
                  placeholder="name: 我的皮肤&#10;back_color: 0xf9f9f9&#10;..."
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-main)',
                    border: '1px solid var(--border)',
                    fontSize: '12px',
                    boxSizing: 'border-box',
                  }}
                />
                {yamlError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-rose)', fontSize: '12px' }}>
                    <AlertCircle size={14} /> {yamlError}
                  </div>
                )}
                {parsedPreview && !yamlError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-green)', fontSize: '12px' }}>
                    <CheckCircle2 size={14} /> 解析成功：{parsedPreview.name} ({parsedPreview.id})
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  <div>
                    <div style={fieldLabelStyle}>皮肤名称</div>
                    <input type="text" value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="如：浅灰定制" style={numInputStyle} />
                  </div>
                  <div>
                    <div style={fieldLabelStyle}>英文 ID（可选）</div>
                    <input type="text" value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder="my_theme" style={numInputStyle} />
                  </div>
                  <div>
                    <div style={fieldLabelStyle}>颜色格式</div>
                    <select value={manualFormat} onChange={(e) => setManualFormat(e.target.value as 'argb' | 'rgba' | 'abgr')} style={selectStyle}>
                      <option value="abgr">abgr（小狼毫默认）</option>
                      <option value="argb">argb</option>
                      <option value="rgba">rgba</option>
                    </select>
                  </div>
                </div>
                <div>
                  <div style={fieldLabelStyle}>作者（可选）</div>
                  <input type="text" value={manualAuthor} onChange={(e) => setManualAuthor(e.target.value)} placeholder="User" style={numInputStyle} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                  {(
                    [
                      ['back_color', '背景色'],
                      ['border_color', '边框色'],
                      ['candidate_text_color', '普通文字'],
                      ['label_color', '序号色'],
                      ['hilited_back_color', '高亮背景'],
                      ['hilited_text_color', '高亮文字'],
                      ['comment_text_color', '注释色'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-main)' }}>{lbl}</span>
                      <input
                        type="color"
                        value={manualColors[k]}
                        onChange={(e) => setManualColors({ ...manualColors, [k]: e.target.value })}
                        style={{ width: '28px', height: '24px', border: 'none', background: 'none', cursor: 'pointer' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
              <button type="button" className="win11-btn" onClick={() => setShowNewModal(false)}>
                取消
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={modalMode === 'yaml' ? handleApplyYaml : handleApplyManual}
                style={{ height: '32px', padding: '0 16px', fontSize: '12.5px', cursor: 'pointer' }}
              >
                创建并应用
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 导出皮肤 YAML 模态弹窗 */}
      {showExportModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setShowExportModal(false)}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '580px',
              padding: '20px',
              borderRadius: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                导出皮肤 YAML：{currentScheme.name}
              </span>
              <button type="button" className="win11-btn" onClick={() => setShowExportModal(false)}>
                <X size={14} />
              </button>
            </div>
            <textarea
              readOnly
              value={exportedYaml}
              rows={14}
              className="mono"
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-main)',
                border: '1px solid var(--border)',
                fontSize: '12px',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="win11-btn" onClick={() => setShowExportModal(false)}>
                关闭
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleCopyExported}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '32px', padding: '0 14px', fontSize: '12.5px', cursor: 'pointer' }}
              >
                <Copy size={13} /> {copiedToast ? '已复制' : '复制 YAML'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
