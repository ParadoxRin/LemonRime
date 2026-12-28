import React from 'react';
import { WanxiangAdvancedConfig } from '../types';
import { Terminal } from 'lucide-react';

interface WanxiangQuickCmdsCardProps {
  value: WanxiangAdvancedConfig;
  onChange: (next: WanxiangAdvancedConfig) => void;
}

export const WanxiangQuickCmdsCard: React.FC<WanxiangQuickCmdsCardProps> = ({ value, onChange }) => {
  const update = (patch: Partial<WanxiangAdvancedConfig>) => onChange({ ...value, ...patch });

  const inputStyle: React.CSSProperties = {
    width: '92px',
    padding: '5px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontFamily: 'Cascadia Mono, Consolas, monospace',
    textAlign: 'center',
  };

  const rows: Array<{
    title: string;
    desc: string;
    enabled: boolean;
    onToggle?: (v: boolean) => void;
    prefixVal: string;
    prefixPlaceholder: string;
    onPrefixChange: (s: string) => void;
  }> = [
    {
      title: '日期 / 时间 / 农历 / 节气',
      desc: '输入引导符 + 日期简码（如 /rq、/sj），多个引导符用英文逗号分隔',
      enabled: value.cmd_shijian_enabled ?? true,
      onToggle: (v) => update({ cmd_shijian_enabled: v }),
      prefixVal: value.cmd_shijian_keys ?? '/,o',
      prefixPlaceholder: '/,o',
      onPrefixChange: (s) => update({ cmd_shijian_keys: s }),
    },
    {
      title: '超级计算器',
      desc: '输入前缀后接数学表达式直接出结果（如 V1+2*3）',
      enabled: value.cmd_calculator_enabled ?? true,
      onToggle: (v) => update({ cmd_calculator_enabled: v }),
      prefixVal: value.cmd_calculator_prefix ?? 'V',
      prefixPlaceholder: 'V',
      onPrefixChange: (s) => update({ cmd_calculator_prefix: s }),
    },
    {
      title: '大写数字与金额转换',
      desc: '输入前缀后接数字转中文大写（如 R1234 → 壹仟贰佰叁拾肆）',
      enabled: value.cmd_number_enabled ?? true,
      onToggle: (v) => update({ cmd_number_enabled: v }),
      prefixVal: value.cmd_number_prefix ?? 'R',
      prefixPlaceholder: 'R',
      onPrefixChange: (s) => update({ cmd_number_prefix: s }),
    },
    {
      title: 'Unicode 编码输入',
      desc: '输入前缀 + 十六进制码点直接输出对应字符（如 U4e2d → 中）',
      enabled: value.cmd_unicode_enabled ?? true,
      onToggle: (v) => update({ cmd_unicode_enabled: v }),
      prefixVal: value.cmd_unicode_prefix ?? 'U',
      prefixPlaceholder: 'U',
      onPrefixChange: (s) => update({ cmd_unicode_prefix: s }),
    },
    {
      title: '部件拆字 / 笔画反查',
      desc: '遇到不认识的生僻字，输入前缀按部件或笔画反查读音',
      enabled: value.cmd_reverse_enabled ?? true,
      onToggle: (v) => update({ cmd_reverse_enabled: v }),
      prefixVal: value.cmd_reverse_prefix ?? '`',
      prefixPlaceholder: '`',
      onPrefixChange: (s) => update({ cmd_reverse_prefix: s }),
    },
    {
      title: '超级符号库前缀',
      desc: '精确或模糊搜索箭头、数学、标点符号（如 /sym?arrow）',
      enabled: true,
      prefixVal: value.cmd_symbols_prefix_sym ?? '/sym',
      prefixPlaceholder: '/sym',
      onPrefixChange: (s) => update({ cmd_symbols_prefix_sym: s }),
    },
    {
      title: '超级 Emoji 前缀',
      desc: '按英文关键词检索 Emoji（如 /emoji.smile）',
      enabled: true,
      prefixVal: value.cmd_symbols_prefix_emoji ?? '/emoji',
      prefixPlaceholder: '/emoji',
      onPrefixChange: (s) => update({ cmd_symbols_prefix_emoji: s }),
    },
    {
      title: '成对符号包裹触发符',
      desc: '输入后锁定首候选并自动包裹成对符号（留空禁用，默认 \\）',
      enabled: (value.cmd_paired_trigger ?? '\\') !== '',
      onToggle: (v) => update({ cmd_paired_trigger: v ? '\\' : '' }),
      prefixVal: value.cmd_paired_trigger ?? '\\',
      prefixPlaceholder: '\\',
      onPrefixChange: (s) => update({ cmd_paired_trigger: s }),
    },
  ];

  return (
    <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <Terminal size={17} color="var(--accent)" />
        <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
          快捷指令开关与触发前缀
        </span>
      </div>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
        按需开启日期、计算器、拆字反查等快捷指令；默认全部关闭以防误触（保存并重新部署后生效）。
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {rows.map((row) => (
          <div
            key={row.title}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 12px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border)',
              opacity: row.enabled ? 1 : 0.65,
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{row.title}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '2px' }}>{row.desc}</div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>触发键</span>
                <input
                  type="text"
                  disabled={!row.enabled}
                  value={row.prefixVal}
                  placeholder={row.prefixPlaceholder}
                  onChange={(e) => row.onPrefixChange(e.target.value)}
                  style={inputStyle}
                />
              </div>

              {row.onToggle ? (
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={row.enabled}
                    onChange={(e) => row.onToggle!(e.target.checked)}
                  />
                  <span className="slider"></span>
                </label>
              ) : (
                <div style={{ width: '40px' }} />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
