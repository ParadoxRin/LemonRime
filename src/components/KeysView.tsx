import React, { useState, useRef, useEffect } from 'react';
import { KeyBindingsConfig, SchemaItem, CustomPunctRule } from '../types';
import { CustomPunctCard } from './CustomPunctCard';
import { Keyboard, ArrowUpDown, Check, SlidersHorizontal, X, Radio } from 'lucide-react';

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
  const recordInputRef = useRef<HTMLDivElement>(null);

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
    { id: 'pageup_down', label: 'PageUp / PageDown', desc: '方向区独立翻页键（系统原生始终可用）' },
  ];

  const switcherPresets = [
    { id: 'Control+grave', label: 'Ctrl + `', desc: '万象与 Rime 默认状态面板快捷键' },
    { id: 'F4', label: 'F4', desc: '经典一键呼出（注意与部分软件快捷键冲突）' },
    { id: 'Control+Shift+grave', label: 'Ctrl + Shift + `', desc: '更防误触的组合键' },
    { id: 'Alt+grave', label: 'Alt + `', desc: '单手便捷组合键' },
  ];

  const selectStyle: React.CSSProperties = {
    width: '100%',
    padding: '7px 10px',
    borderRadius: '4px',
    fontSize: '12.5px',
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
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
          设置打字中途按下 Shift、Caps Lock 或 Ctrl 时的动作；设为「不响应」可避免误触切英文。
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>左 Shift（Shift_L）</div>
            <select value={keyBindings.shift_l} onChange={(e) => updateKb({ shift_l: e.target.value })} style={selectStyle}>
              {shiftOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>右 Shift（Shift_R）</div>
            <select value={keyBindings.shift_r} onChange={(e) => updateKb({ shift_r: e.target.value })} style={selectStyle}>
              {shiftOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>大写锁定键（Caps_Lock）</div>
            <select value={keyBindings.caps_lock || 'clear'} onChange={(e) => updateKb({ caps_lock: e.target.value })} style={selectStyle}>
              {capsOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>左 Ctrl（Control_L）</div>
            <select value={keyBindings.control_l} onChange={(e) => updateKb({ control_l: e.target.value })} style={selectStyle}>
              {ctrlOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>右 Ctrl（Control_R）</div>
            <select value={keyBindings.control_r} onChange={(e) => updateKb({ control_r: e.target.value })} style={selectStyle}>
              {ctrlOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>保留传统大写锁定行为（good_old_caps_lock）</div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>开启：按 Caps Lock 切换大写字母；关闭：按 Caps Lock 直接切换中英文</div>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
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
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
          勾选需要的候选翻页键，未勾选的旧绑定会在保存时自动清除。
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

      {/* 3. 中频：状态面板快捷键与显示样式 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <SlidersHorizontal size={17} color="var(--accent)" />
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              3. 状态面板快捷键与菜单样式
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className="win11-btn" onClick={() => setIsRecording((v) => !v)}>
              <Radio size={13} />
              <span>{isRecording ? '取消录制' : '录制自定义热键'}</span>
            </button>
            <button type="button" className="win11-btn" onClick={() => updateKb({ switcher_hotkeys: [] })}>
              全部清空
            </button>
          </div>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          呼出「万象状态面板」的热键，用于打字时临时切换简繁、标点或预测模式。
        </div>

        {isRecording && (
          <div
            ref={recordInputRef}
            tabIndex={0}
            onKeyDown={handleKeyDownRecord}
            style={{
              marginBottom: '12px',
              padding: '12px',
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
                : '请直接按下你想要的组合键（例如 Ctrl + Shift + M）...'}
            </span>
            {recordedHotkey && (
              <button type="button" className="btn-primary" style={{ height: '28px', padding: '0 12px', fontSize: '12px', cursor: 'pointer' }} onClick={handleConfirmRecorded}>
                添加到列表
              </button>
            )}
          </div>
        )}

        {/* 当前已绑定标签 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
          {currentSwitcherKeys.length === 0 ? (
            <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>当前未设置任何状态面板快捷键</span>
          ) : (
            currentSwitcherKeys.map((hk) => (
              <span
                key={hk}
                className="mono"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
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
            ))
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px', marginBottom: '12px' }}>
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
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  backgroundColor: active ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span className="mono" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-main)' }}>{p.label}</span>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{p.desc}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', paddingTop: '10px', borderTop: '1px solid var(--border)', fontSize: '12.5px', color: 'var(--text-muted)' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={keyBindings.switcher_fold_options ?? true}
              onChange={(e) => updateKb({ switcher_fold_options: e.target.checked })}
            />
            折叠显示状态面板开关（单方案建议关闭以直接展开全部开关）
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={keyBindings.switcher_abbreviate_options ?? true}
              onChange={(e) => updateKb({ switcher_abbreviate_options: e.target.checked })}
            />
            折叠时缩写开关名称
          </label>
        </div>

        {/* 万象内置常用快捷切换键速查（只读，默认收起） */}
        <details style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
          <summary style={{ cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', userSelect: 'none' }}>
            查看万象内置组合快捷键速查（只读参考）
          </summary>
          <div style={{ marginTop: '8px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '6px', fontSize: '12px', color: 'var(--text-dim)' }}>
            <div><code className="mono">Ctrl + E</code>：切换英译中注释</div>
            <div><code className="mono">Ctrl + A</code>：切换候选声调注释</div>
            <div><code className="mono">Ctrl + S</code>：切换编码区声调显示</div>
            <div><code className="mono">Ctrl + T</code>：切换超级提示</div>
            <div><code className="mono">Ctrl + G</code>：切换大/小字集过滤</div>
            <div><code className="mono">Ctrl + Shift + 4</code>：快速切换简/繁体</div>
            <div><code className="mono">Ctrl + Shift + 3</code>：快速切换中/英标点</div>
            <div><code className="mono">Tab</code>：编码区按音节右移光标</div>
            <div><code className="mono">Ctrl + W</code>：删除光标前一个词</div>
            <div><code className="mono">Ctrl + J / K / P / L</code>：候选词左移 / 右移 / 置顶 / 还原</div>
          </div>
        </details>
      </div>

      {/* 4. 低频：自定义标点符号映射（默认收起） */}
      {onCustomPunctRulesChange && (
        <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
            4. 自定义标点符号映射（已配置 {customPunctRules.length} 条）
          </summary>
          <div style={{ marginTop: '14px' }}>
            <CustomPunctCard rules={customPunctRules} onChange={onCustomPunctRulesChange} />
          </div>
        </details>
      )}
    </div>
  );
};
