import React, { useState } from 'react';
import { WanxiangAdvancedConfig } from '../types';
import { Sliders, ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';

interface WanxiangAdvancedCardProps {
  value: WanxiangAdvancedConfig;
  onChange: (next: WanxiangAdvancedConfig) => void;
}

const EXTRA_MODULES: Array<{ key: string; label: string; desc: string; placeholder: string }> = [
  { key: 'paired_symbols', label: '成对符号补全 (paired_symbols)', desc: '输入左括号/引号自动补全右半并移动光标', placeholder: 'trigger: "("\n# 留空保持万象默认' },
  { key: 'quick_symbol_text', label: '快捷符号文本 (quick_symbol_text)', desc: '符号快捷引导与自定义符号映射', placeholder: 'trigger: "^;([a-zA-Z0-9]+)$"' },
  { key: 'super_comment', label: '超级注释 (super_comment)', desc: '错音提示、声调注释、部件拆字注释配置', placeholder: 'candidate_length: 1\ncorrector_type: "{comment}"' },
  { key: 'super_sequence', label: '手动调序快捷键 (super_sequence)', desc: '候选词左移/右移/置顶/还原快捷键', placeholder: 'move_left: "Control+j"\nmove_right: "Control+k"\npin: "Control+p"\nreset: "Control+l"' },
  { key: 'partial_commit', label: '局部上屏 (partial_commit)', desc: '长句按 Ctrl+1~0 上屏前几个字的配置', placeholder: '# 按需覆写 partial_commit 参数' },
  { key: 'super_processor', label: '超级处理器 (super_processor)', desc: '万象按键预处理与组合行为', placeholder: '# 按需覆写 super_processor 参数' },
  { key: 'tone_preedit', label: '声调预编辑 (tone_preedit)', desc: '编码区声调渲染规则', placeholder: '# 按需覆写 tone_preedit 参数' },
  { key: 'wanxiang_mixedcode', label: '中英混输 (wanxiang_mixedcode)', desc: '中英混合词条翻译器参数', placeholder: 'initial_quality: 1.5' },
  { key: 'wanxiang_lookup', label: '超级反查 (wanxiang_lookup)', desc: '笔画/部件反查及辅助码过滤规则', placeholder: '# 按需覆写 wanxiang_lookup 参数' },
  { key: 'recognizer', label: '规则识别器 (recognizer)', desc: '网址、命令、反查等正则识别规则', placeholder: 'patterns:\n  email: "^[A-Za-z][-_.0-9A-Za-z]*@.*$"' },
  { key: 'editor', label: '编辑器按键 (editor)', desc: '回车、退格、清空编码等编辑区键位', placeholder: 'bindings:\n  Return: confirm' },
  { key: 'navigator', label: '光标导航 (navigator)', desc: '编码区左右按字/按音节移动快捷键', placeholder: 'bindings:\n  Left: left_by_char_no_loop\n  Right: right_by_char_no_loop' },
];

export const WanxiangAdvancedCard: React.FC<WanxiangAdvancedCardProps> = ({ value, onChange }) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedModule, setSelectedModule] = useState<string>('paired_symbols');

  const update = (patch: Partial<WanxiangAdvancedConfig>) => {
    onChange({ ...value, ...patch });
  };

  const overrides = value.module_overrides || {};
  const activeMeta = EXTRA_MODULES.find((m) => m.key === selectedModule) || EXTRA_MODULES[0];
  const overriddenCount = Object.values(overrides).filter((v) => v && v.trim().length > 0).length;

  const parseLines = (text: string): string[] | undefined => {
    const arr = text.split('\n').map((s) => s.trim()).filter(Boolean);
    return arr.length > 0 ? arr : undefined;
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '7px 10px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-main)',
    fontSize: '12px',
  };

  return (
    <div
      style={{
        gridColumn: '1 / -1',
        marginTop: '4px',
        padding: '16px 20px',
        borderRadius: '12px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          color: 'var(--text-main)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sliders size={18} color="#38bdf8" />
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '15px', fontWeight: 700 }}>
              万象高级模块全量配置（预测细项 / 简码 / 日期格式 / 12 个扩展模块）
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '2px' }}>
              覆盖万象 v18 全部高级参数，留空项默认继承万象官方配置
              {overriddenCount > 0 ? ` · 已自定义 ${overriddenCount} 个扩展模块` : ''}
            </div>
          </div>
        </div>
        {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
      </button>

      {expanded && (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* 1. user_predict 细项 */}
          <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
              联想预测细项参数 (user_predict)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>每轮最大联想数 (max_candidates)</div>
                <input
                  type="number"
                  min={1}
                  max={10}
                  placeholder="默认 5"
                  value={value.user_predict_max_candidates ?? ''}
                  onChange={(e) => update({ user_predict_max_candidates: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                  style={inputStyle}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>最多连续预测轮数 (max_predictions)</div>
                <input
                  type="number"
                  min={1}
                  max={10}
                  placeholder="默认 3"
                  value={value.user_predict_max_predictions ?? ''}
                  onChange={(e) => update({ user_predict_max_predictions: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                  style={inputStyle}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>上下文超时 ms (context_timeout)</div>
                <input
                  type="number"
                  min={500}
                  step={500}
                  placeholder="默认 5000"
                  value={value.user_predict_context_timeout ?? ''}
                  onChange={(e) => update({ user_predict_context_timeout: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                  style={inputStyle}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>学习上文最大字数 (max_context_length)</div>
                <input
                  type="number"
                  min={1}
                  max={20}
                  placeholder="默认 8"
                  value={value.user_predict_max_context_length ?? ''}
                  onChange={(e) => update({ user_predict_max_context_length: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                  style={inputStyle}
                />
              </div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '10px', fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(value.user_predict_enable_fallback_reorder)}
                onChange={(e) => update({ user_predict_enable_fallback_reorder: e.target.checked })}
              />
              启用回退重排 (enable_fallback_reorder)
            </label>
          </div>

          {/* 2. abbrev_phrase 简码前置 */}
          <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
              简码前置位置 (abbrev_phrase)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>前置插入候选位 (insert_position)</div>
                <input
                  type="number"
                  min={1}
                  max={9}
                  placeholder="默认 6"
                  value={value.abbrev_insert_position ?? ''}
                  onChange={(e) => update({ abbrev_insert_position: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                  style={inputStyle}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>前置简码数量 (max_candidates)</div>
                <input
                  type="number"
                  min={0}
                  max={5}
                  placeholder="默认 1"
                  value={value.abbrev_max_candidates ?? ''}
                  onChange={(e) => update({ abbrev_max_candidates: e.target.value ? parseInt(e.target.value, 10) : undefined })}
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* 3. 日期时间格式 */}
          <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
              日期与时间输出格式（每行一个格式，留空使用万象默认）
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>日期格式 (date_formats)</div>
                <textarea
                  rows={2}
                  placeholder={'Y年m月d日\nY-m-d'}
                  value={(value.date_formats || []).join('\n')}
                  onChange={(e) => update({ date_formats: parseLines(e.target.value) })}
                  style={{ ...inputStyle, fontFamily: 'Consolas, monospace', resize: 'vertical' }}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>时间格式 (time_formats)</div>
                <textarea
                  rows={2}
                  placeholder={'H:M:S\nH:M'}
                  value={(value.time_formats || []).join('\n')}
                  onChange={(e) => update({ time_formats: parseLines(e.target.value) })}
                  style={{ ...inputStyle, fontFamily: 'Consolas, monospace', resize: 'vertical' }}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>日期时间格式 (datetime_formats)</div>
                <textarea
                  rows={2}
                  placeholder={'Y-m-d H:M:S'}
                  value={(value.datetime_formats || []).join('\n')}
                  onChange={(e) => update({ datetime_formats: parseLines(e.target.value) })}
                  style={{ ...inputStyle, fontFamily: 'Consolas, monospace', resize: 'vertical' }}
                />
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginBottom: '4px' }}>英文日期格式 (english_date_formats)</div>
                <textarea
                  rows={2}
                  placeholder={'%B %d, %Y'}
                  value={(value.english_date_formats || []).join('\n')}
                  onChange={(e) => update({ english_date_formats: parseLines(e.target.value) })}
                  style={{ ...inputStyle, fontFamily: 'Consolas, monospace', resize: 'vertical' }}
                />
              </div>
            </div>
          </div>

          {/* 4. 其余 12 个万象高级模块 YAML 覆写 */}
          <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>
                万象扩展模块 YAML 覆写（12 个模块全接入）
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  style={{ ...inputStyle, width: 'auto', fontWeight: 600 }}
                >
                  {EXTRA_MODULES.map((m) => {
                    const hasVal = Boolean(overrides[m.key]?.trim());
                    return (
                      <option key={m.key} value={m.key}>
                        {hasVal ? '● ' : ''}{m.label}
                      </option>
                    );
                  })}
                </select>
                {overrides[selectedModule]?.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...overrides };
                      delete next[selectedModule];
                      update({ module_overrides: next });
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-muted)',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={12} /> 恢复默认
                  </button>
                )}
              </div>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginBottom: '8px' }}>
              {activeMeta.desc} — 在下方填入该模块内部的 YAML 内容（无需写外层模块名，留空则不覆写）
            </div>
            <textarea
              rows={5}
              placeholder={activeMeta.placeholder}
              value={overrides[selectedModule] ?? ''}
              onChange={(e) => {
                const next = { ...overrides };
                if (e.target.value.trim()) {
                  next[selectedModule] = e.target.value;
                } else {
                  delete next[selectedModule];
                }
                update({ module_overrides: next });
              }}
              style={{ ...inputStyle, fontFamily: 'Consolas, monospace', resize: 'vertical', lineHeight: 1.5 }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
