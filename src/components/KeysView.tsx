import React, { useState, useRef, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { KeyBindingsConfig, SchemaItem, CustomPunctRule } from '../types';
import { CustomPunctCard } from './CustomPunctCard';
import { fluentConfirm } from './FluentDialogHost';
import { Keyboard, ArrowUpDown, Check, SlidersHorizontal, X, Radio, Command, Hash, AlertTriangle } from 'lucide-react';

interface KeysViewProps {
  keyBindings: KeyBindingsConfig;
  schemas: SchemaItem[];
  customPunctRules?: CustomPunctRule[];
  onKeyBindingsChange: (kb: KeyBindingsConfig) => void;
  onSchemasChange: (schemas: SchemaItem[]) => void;
  onCustomPunctRulesChange?: (rules: CustomPunctRule[]) => void;
}

export const KeysView: React.FC<KeysViewProps> = ({
  keyBindings,
  customPunctRules = [],
  onKeyBindingsChange,
  onCustomPunctRulesChange,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedHotkey, setRecordedHotkey] = useState<string | null>(null);
  const [recordedKeysDisplay, setRecordedKeysDisplay] = useState<string[]>([]);
  const [hasEngKeyboard, setHasEngKeyboard] = useState<boolean>(true);
  const recordInputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    invoke<boolean>('has_english_keyboard')
      .then((ok) => setHasEngKeyboard(ok))
      .catch(() => setHasEngKeyboard(true));
  }, []);

  useEffect(() => {
    if (isRecording && recordInputRef.current) {
      recordInputRef.current.focus();
    }
  }, [isRecording]);

  const updateKb = (partial: Partial<KeyBindingsConfig>) => {
    onKeyBindingsChange({ ...keyBindings, ...partial });
  };

  const togglePageKey = (keyId: string) => {
    const current = keyBindings.page_up_down_keys || [];
    const next = current.includes(keyId) ? current.filter((k) => k !== keyId) : [...current, keyId];
    updateKb({ page_up_down_keys: next });
  };

  const currentSwitcherKeys =
    keyBindings.switcher_hotkeys !== undefined ? keyBindings.switcher_hotkeys : ['Control+grave', 'F4'];

  const toggleSwitcherKey = (keyId: string) => {
    const next = currentSwitcherKeys.includes(keyId)
      ? currentSwitcherKeys.filter((k) => k !== keyId)
      : [...currentSwitcherKeys, keyId];
    updateKb({ switcher_hotkeys: next });
  };

  const handleKeyDownRecord = (e: React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const mods: string[] = [];
    const modDisplay: string[] = [];
    if (e.ctrlKey) { mods.push('Control'); modDisplay.push('Ctrl'); }
    if (e.shiftKey) { mods.push('Shift'); modDisplay.push('Shift'); }
    if (e.altKey) { mods.push('Alt'); modDisplay.push('Alt'); }
    if (e.metaKey) { mods.push('Super'); modDisplay.push('Win'); }

    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
      setRecordedKeysDisplay(modDisplay);
      setRecordedHotkey(null);
      return;
    }

    const keyMap: Record<string, [string, string]> = {
      '`': ['grave', '`'], '~': ['asciitilde', '~'], '-': ['minus', '-'], '_': ['underscore', '_'],
      '=': ['equal', '='], '+': ['plus', '+'], '[': ['bracketleft', '['], '{': ['braceleft', '{'],
      ']': ['bracketright', ']'], '}': ['braceright', '}'], '\\': ['backslash', '\\'], '|': ['bar', '|'],
      ';': ['semicolon', ';'], ':': ['colon', ':'], "'": ['apostrophe', "'"], '"': ['quotedbl', '"'],
      ',': ['comma', ','], '<': ['less', '<'], '.': ['period', '.'], '>': ['greater', '>'],
      '/': ['slash', '/'], '?': ['question', '?'], ' ': ['space', 'Space'],
      Escape: ['Escape', 'Esc'], Tab: ['Tab', 'Tab'], Enter: ['Return', 'Enter'], Backspace: ['BackSpace', 'Backspace'],
    };

    const key = e.key;
    if (keyMap[key]) {
      mods.push(keyMap[key][0]);
      modDisplay.push(keyMap[key][1]);
    } else if (/^F\d{1,2}$/i.test(key)) {
      mods.push(key.toUpperCase());
      modDisplay.push(key.toUpperCase());
    } else if (key.length === 1) {
      mods.push(key.toLowerCase());
      modDisplay.push(key.toUpperCase());
    } else {
      mods.push(key);
      modDisplay.push(key);
    }

    setRecordedHotkey(mods.join('+'));
    setRecordedKeysDisplay(modDisplay);
  };

  const handleConfirmRecorded = () => {
    if (recordedHotkey && !currentSwitcherKeys.includes(recordedHotkey)) {
      updateKb({ switcher_hotkeys: [...currentSwitcherKeys, recordedHotkey] });
    }
    setIsRecording(false);
    setRecordedHotkey(null);
    setRecordedKeysDisplay([]);
  };

  const shiftOptions = [
    { value: 'inline_ascii', label: '临时英文输入（回车上屏后自动回中文 · 推荐）' },
    { value: 'commit_code', label: '已打拼音字母上屏，并切英文' },
    { value: 'commit_text', label: '首选中文词上屏，并切英文' },
    { value: 'clear', label: '清空当前编码，并切英文' },
    { value: 'noop', label: '不响应（禁用此键切换）' },
  ];

  const capsOptions = [
    { value: 'clear', label: '清空未完成输入并切英文（官方默认）' },
    { value: 'commit_code', label: '已打拼音字母上屏并切英文' },
    { value: 'commit_text', label: '首选中文词上屏并切英文' },
    { value: 'inline_ascii', label: '进入临时英文模式' },
    { value: 'noop', label: '不切换输入法状态' },
  ];

  const ctrlOptions = [
    { value: 'noop', label: '不响应（推荐，避免与 Ctrl+C/V 冲突）' },
    { value: 'commit_code', label: '已打拼音字母上屏并切英文' },
    { value: 'commit_text', label: '首选中文词上屏并切英文' },
    { value: 'inline_ascii', label: '临时英文输入' },
    { value: 'clear', label: '清空编码并切英文' },
  ];

  const pagePresets = [
    { id: 'comma_period', label: '逗号 , / 句号 .', desc: '最常用的中文翻页习惯，手不离主键区' },
    { id: 'minus_equal', label: '减号 - / 等号 =', desc: '传统五笔与 Rime 默认翻页键' },
    { id: 'bracket', label: '方括号 [ / ]', desc: '适合逗号句号需要直接上屏标点的场景' },
  ];

  const switcherPresets = [
    { id: 'Control+grave', label: 'Ctrl + `', desc: '默认组合键' },
    { id: 'F4', label: 'F4', desc: '一键呼出' },
    { id: 'Control+Shift+grave', label: 'Ctrl + Shift + `', desc: '防误触组合' },
    { id: 'Alt+grave', label: 'Alt + `', desc: '单手组合键' },
  ];

  const wanxiangHotkeyItems = [
    { id: 'english_chinese', key: 'Ctrl + E', desc: '切换英译中注释' },
    { id: 'tone_hint', key: 'Ctrl + A', desc: '切换候选声调注释' },
    { id: 'tone_display', key: 'Ctrl + S', desc: '切换编码区声调显示' },
    { id: 'super_tips', key: 'Ctrl + T', desc: '切换超级提示' },
    { id: 'charset_filter', key: 'Ctrl + G', desc: '切换大/小字集过滤' },
    { id: 's2t', key: 'Ctrl + Shift + 4', desc: '快速切换简/繁体' },
    { id: 'ascii_punct', key: 'Ctrl + Shift + 3', desc: '快速切换中/英标点' },
    { id: 'tab_syllable', key: 'Tab', desc: '编码区按音节右移光标' },
    { id: 'ctrl_w_delete', key: 'Ctrl + W', desc: '删除光标前一个词' },
    { id: 'super_sequence', key: 'Ctrl + J / K / P / L', desc: '候选词手动调序：前移 / 后移 / 永久置顶 / 还原（推荐开启）' },
  ];

  const disabledWxHotkeys = keyBindings.disabled_wanxiang_hotkeys || [];
  const enabledWxCount = wanxiangHotkeyItems.length - disabledWxHotkeys.length;
  const customRecordedHotkeys = currentSwitcherKeys.filter(
    (k) => !switcherPresets.some((p) => p.id === k)
  );

  const selectStyle: React.CSSProperties = {
    width: '100%',
    padding: '7px 10px',
    borderRadius: '4px',
    fontSize: '12.5px',
  };

  const forceChinese = Boolean(keyBindings.force_chinese_mode);

  const handleToggleForceChinese = async (enabled: boolean) => {
    if (enabled) {
      if (!hasEngKeyboard) {
        const confirmed = await fluentConfirm({
          title: '未检测到系统英文键盘（ENG）',
          message:
            '开启「锁定纯中文模式」后，Rime 内部将禁用 Shift / Caps Lock 中英切换。如果系统没有英文键盘，可能会导致难以输入英文。\n\n建议先在 Windows「设置 → 时间和语言 → 语言和区域」中添加英语键盘。\n\n确定仍要开启吗？',
          confirmText: '仍要开启',
          cancelText: '暂不开启',
          tone: 'warning',
        });
        if (!confirmed) return;
      }
      updateKb({
        force_chinese_mode: true,
        caps_lock: 'noop',
        shift_l: 'noop',
        shift_r: 'noop',
        control_l: 'noop',
        control_r: 'noop',
        good_old_caps_lock: true,
      });
    } else {
      const wasAllNoop =
        keyBindings.shift_l === 'noop' &&
        keyBindings.shift_r === 'noop' &&
        (keyBindings.caps_lock || 'noop') === 'noop';
      updateKb({
        force_chinese_mode: false,
        ...(wasAllNoop
          ? { shift_l: 'inline_ascii', shift_r: 'commit_code', caps_lock: 'clear' }
          : {}),
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '28px' }}>
      {/* 1. 最高频：中英文切换键 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <Keyboard size={17} color="var(--accent)" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            1. 中英文切换键
          </span>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          推荐开启「锁定纯中文模式」配合系统 Rime / ENG 切换；关闭后可自由自定义 Shift、Caps Lock 或 Ctrl 动作。
        </div>

        {/* 强制中文模式总开关 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 14px',
            borderRadius: '6px',
            marginBottom: '14px',
            backgroundColor: forceChinese ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
            border: forceChinese ? '1px solid var(--accent)' : '1px solid var(--border)',
          }}
        >
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)' }}>
              锁定纯中文模式（强制中文 · 推荐）
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>
              开启后禁用内部切换键、自动关闭 global_ascii 并注入 force_chinese.lua 引擎拦截器，实时按住 Windows TSF / 密码框 / 任务栏误点切英文
            </div>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={forceChinese}
              onChange={(e) => handleToggleForceChinese(e.target.checked)}
            />
            <span className="slider"></span>
          </label>
        </div>

        {!hasEngKeyboard && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 12px',
              marginBottom: '12px',
              borderRadius: '6px',
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              fontSize: '12px',
              color: '#f59e0b',
            }}
          >
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>未检测到 Windows 英文键盘（ENG），如需使用「锁定纯中文模式」，建议先在系统设置中添加英语键盘以配合 Win+Space 切换。</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', opacity: forceChinese ? 0.52 : 1 }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>左 Shift（Shift_L）</div>
            <select disabled={forceChinese} value={keyBindings.shift_l} onChange={(e) => updateKb({ shift_l: e.target.value })} style={selectStyle}>
              {shiftOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>右 Shift（Shift_R）</div>
            <select disabled={forceChinese} value={keyBindings.shift_r} onChange={(e) => updateKb({ shift_r: e.target.value })} style={selectStyle}>
              {shiftOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>大写锁定键（Caps_Lock）</div>
            <select disabled={forceChinese} value={keyBindings.caps_lock || 'clear'} onChange={(e) => updateKb({ caps_lock: e.target.value })} style={selectStyle}>
              {capsOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>左 Ctrl（Control_L）</div>
            <select disabled={forceChinese} value={keyBindings.control_l} onChange={(e) => updateKb({ control_l: e.target.value })} style={selectStyle}>
              {ctrlOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>右 Ctrl（Control_R）</div>
            <select disabled={forceChinese} value={keyBindings.control_r} onChange={(e) => updateKb({ control_r: e.target.value })} style={selectStyle}>
              {ctrlOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)', opacity: forceChinese ? 0.52 : 1 }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>保留传统大写锁定行为（good_old_caps_lock）</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>开启：按 Caps Lock 切换大写字母；关闭：按 Caps Lock 直接切换中英文</div>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              disabled={forceChinese}
              checked={keyBindings.good_old_caps_lock ?? true}
              onChange={(e) => updateKb({ good_old_caps_lock: e.target.checked })}
            />
            <span className="slider"></span>
          </label>
        </div>
      </div>

      {/* 2. 高频：翻页、选词与编码分隔 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <ArrowUpDown size={17} color="var(--accent)" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            2. 翻页、选词与音节分隔
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          {pagePresets.map((p) => {
            const active = (keyBindings.page_up_down_keys || []).includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePageKey(p.id)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: active ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '4px',
                    marginTop: '2px',
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    border: active ? '1px solid var(--accent)' : '1px solid var(--text-dim)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {active && <Check size={11} color="var(--accent-text)" />}
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{p.label}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>{p.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              自定义选词按键（menu/alternative_select_keys）
            </div>
            <input
              type="text"
              placeholder="留空默认 1234567890（例如可改 ASDFGHJKL）"
              value={keyBindings.alternative_select_keys ?? ''}
              onChange={(e) => updateKb({ alternative_select_keys: e.target.value || undefined })}
              style={{ ...selectStyle, fontFamily: 'Cascadia Mono, Consolas, monospace' }}
            />
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '3px' }}>
              留空则使用数字键 1–9 选词；双拼或数字编码方案可改用字母键选词。
            </div>
          </div>

          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              拼音音节分隔符（speller/delimiter）
            </div>
            <input
              type="text"
              placeholder={"留空默认 \" '\"（空格与单引号）"}
              value={keyBindings.speller_delimiter ?? ''}
              onChange={(e) => updateKb({ speller_delimiter: e.target.value || undefined })}
              style={{ ...selectStyle, fontFamily: 'Cascadia Mono, Consolas, monospace' }}
            />
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '3px' }}>
              第一位为显示分隔符，第二位为手动切分键（如输入 xi'an 区分“西安”与“先”）。
            </div>
          </div>
        </div>
      </div>

      {/* 3. 万象内置组合快捷键 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Command size={17} color="var(--accent)" />
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              3. 万象内置组合快捷键（已启用 {enabledWxCount} / {wanxiangHotkeyItems.length}）
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="win11-btn"
              onClick={() => updateKb({ disabled_wanxiang_hotkeys: [] })}
            >
              全部启用
            </button>
            <button
              type="button"
              className="win11-btn"
              onClick={() => updateKb({ disabled_wanxiang_hotkeys: wanxiangHotkeyItems.map((i) => i.id) })}
            >
              全部关闭
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px' }}>
          {wanxiangHotkeyItems.map((item) => {
            const enabled = !disabledWxHotkeys.includes(item.id);
            return (
              <label
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  backgroundColor: enabled ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  border: enabled ? '1px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? disabledWxHotkeys.filter((x) => x !== item.id)
                      : [...disabledWxHotkeys, item.id];
                    updateKb({ disabled_wanxiang_hotkeys: next });
                  }}
                  style={{ width: '15px', height: '15px', accentColor: 'var(--accent)', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>
                    {item.key}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '1px' }}>{item.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* 4. 低频：状态面板热键与菜单样式（默认收起） */}
      <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', verticalAlign: 'middle' }}>
            <SlidersHorizontal size={15} color="var(--accent)" />
            <span>
              4. 状态面板热键与菜单样式（{currentSwitcherKeys.length > 0 ? `已绑 ${currentSwitcherKeys.length} 个` : '未绑定'}）
            </span>
          </span>
        </summary>

        <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>呼出热键（可多选或清空禁用）</span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" className="win11-btn" onClick={() => setIsRecording((v) => !v)}>
                <Radio size={13} />
                <span>{isRecording ? '取消录制' : '录制热键'}</span>
              </button>
              {currentSwitcherKeys.length > 0 && (
                <button type="button" className="win11-btn" onClick={() => updateKb({ switcher_hotkeys: [] })}>
                  清空
                </button>
              )}
            </div>
          </div>

          {isRecording && (
            <div
              ref={recordInputRef}
              tabIndex={0}
              onKeyDown={handleKeyDownRecord}
              style={{
                padding: '10px 12px',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                outline: 'none',
              }}
            >
              <span style={{ fontSize: '12.5px', color: 'var(--text-main)' }}>
                {recordedKeysDisplay.length > 0
                  ? `已捕获：${recordedKeysDisplay.join(' + ')}（${recordedHotkey || '请再按一个主键'}）`
                  : '请直接按下组合键（例如 Ctrl + Shift + M）...'}
              </span>
              {recordedHotkey && (
                <button type="button" className="btn-primary" style={{ height: '28px', padding: '0 12px', fontSize: '12px', cursor: 'pointer' }} onClick={handleConfirmRecorded}>
                  添加
                </button>
              )}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px' }}>
            {switcherPresets.map((p) => {
              const active = currentSwitcherKeys.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleSwitcherKey(p.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    backgroundColor: active ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                    border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: active ? 'var(--accent)' : 'var(--text-main)' }}>{p.label}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{p.desc}</span>
                </button>
              );
            })}
          </div>

          {customRecordedHotkeys.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>已录制：</span>
              {customRecordedHotkeys.map((hk) => (
                <span
                  key={hk}
                  className="mono"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    backgroundColor: 'var(--accent-glow)',
                    border: '1px solid var(--border-accent)',
                    color: 'var(--text-main)',
                    fontSize: '12px',
                  }}
                >
                  {hk}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => updateKb({ switcher_hotkeys: currentSwitcherKeys.filter((k) => k !== hk) })} />
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', paddingTop: '10px', borderTop: '1px solid var(--border)', fontSize: '12.5px', color: 'var(--text-main)' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={keyBindings.switcher_fold_options ?? true}
                onChange={(e) => updateKb({ switcher_fold_options: e.target.checked })}
                style={{ width: '15px', height: '15px', accentColor: 'var(--accent)' }}
              />
              折叠显示状态面板开关
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={keyBindings.switcher_abbreviate_options ?? true}
                onChange={(e) => updateKb({ switcher_abbreviate_options: e.target.checked })}
                style={{ width: '15px', height: '15px', accentColor: 'var(--accent)' }}
              />
              折叠时缩写开关名称
            </label>
          </div>
        </div>
      </details>

      {/* 5. 低频：自定义标点符号映射（默认收起） */}
      {onCustomPunctRulesChange && (
        <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', verticalAlign: 'middle' }}>
              <Hash size={15} color="var(--accent)" />
              <span>5. 自定义标点符号映射（已配置 {customPunctRules.length} 条）</span>
            </span>
          </summary>
          <div style={{ marginTop: '14px' }}>
            <CustomPunctCard rules={customPunctRules} onChange={onCustomPunctRulesChange} />
          </div>
        </details>
      )}
    </div>
  );
};
