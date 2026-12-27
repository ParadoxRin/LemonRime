import React, { useState } from 'react';
import { Sun, Moon, Pin, PinOff, Keyboard } from 'lucide-react';
import { ColorSchemeItem, WeaselStyleConfig, RimeIceToggles } from '../types';

interface CandidatePreviewProps {
  styleConfig: WeaselStyleConfig;
  activeScheme?: ColorSchemeItem;
  darkScheme?: ColorSchemeItem;
  toggles?: RimeIceToggles;
  activeSchemaId?: string;
  isPinned?: boolean;
  onTogglePin?: () => void;
  previewEnv?: 'light' | 'dark';
  onPreviewEnvChange?: (env: 'light' | 'dark') => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').replace(/[^0-9a-fA-F]/g, '');
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(128, 128, 128, ${alpha})`;
}

export const CandidatePreview: React.FC<CandidatePreviewProps> = ({
  styleConfig,
  activeScheme,
  darkScheme,
  toggles,
  activeSchemaId,
  isPinned = false,
  onTogglePin,
  previewEnv: controlledEnv,
  onPreviewEnvChange,
}) => {
  const [internalEnv, setInternalEnv] = useState<'light' | 'dark'>('light');
  const [hilitedIdx, setHilitedIdx] = useState<number>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [liveTestInput, setLiveTestInput] = useState<string>('');
  const previewEnv = controlledEnv ?? internalEnv;
  const isDarkPreview = previewEnv === 'dark';

  const handleToggleEnv = () => {
    const next: 'light' | 'dark' = isDarkPreview ? 'light' : 'dark';
    setInternalEnv(next);
    onPreviewEnvChange?.(next);
  };

  const currentScheme: ColorSchemeItem =
    (isDarkPreview && darkScheme ? darkScheme : activeScheme) || {
      id: 'default',
      name: '默认皮肤',
      author: 'Rime',
      back_color: '#262626',
      text_color: '#F0F0F0',
      label_color: '#E6E6E6',
      candidate_text_color: '#F0F0F0',
      hilited_text_color: '#FFFFFF',
      hilited_back_color: '#3E3E3E',
      hilited_candidate_text_color: '#FFFFFF',
      hilited_candidate_back_color: '#3E3E3E',
      hilited_label_color: '#FFFFFF',
      hilited_mark_color: '#60CDFF',
      shadow_color: '#00000045',
      border_color: '#3F3F3F',
      comment_text_color: '#969696',
    };

  const schemaId = (activeSchemaId || 'wanxiang').toLowerCase();
  const isWanxiang = schemaId.includes('wanxiang');

  const showSpelling = toggles !== undefined ? Boolean(toggles.spelling_hints) : false;
  const showDictComment = Boolean(toggles?.chinese_english);

  const rawCandidates = isWanxiang
    ? [
        { num: 1, text: '万象', comment: showSpelling ? 'wàn xiàng' : showDictComment ? 'myriad' : '' },
        { num: 2, text: '晚霞', comment: showSpelling ? 'wǎn xiá' : showDictComment ? 'sunset glow' : '' },
        { num: 3, text: '玩耍', comment: showSpelling ? 'wán shuǎ' : showDictComment ? 'play' : '' },
        { num: 4, text: '完美', comment: showSpelling ? 'wán měi' : showDictComment ? 'perfect' : '' },
        { num: 5, text: '玩笑', comment: showSpelling ? 'wán xiào' : showDictComment ? 'joke' : '' },
        { num: 6, text: '万岁', comment: showSpelling ? 'wàn suì' : showDictComment ? 'cheers' : '' },
        { num: 7, text: '完善', comment: showSpelling ? 'wán shàn' : showDictComment ? 'improve' : '' },
        { num: 8, text: '完整', comment: showSpelling ? 'wán zhěng' : showDictComment ? 'complete' : '' },
        { num: 9, text: '晚安', comment: showSpelling ? 'wǎn ān' : showDictComment ? 'good night' : '' },
      ]
    : [
        { num: 1, text: '雾凇', comment: showSpelling ? 'wù sōng' : '' },
        { num: 2, text: '务必', comment: showSpelling ? 'wù bì' : '' },
        { num: 3, text: '武汉', comment: showSpelling ? 'wǔ hàn' : '' },
        { num: 4, text: '物理', comment: showSpelling ? 'wù lǐ' : '' },
        { num: 5, text: '舞台', comment: showSpelling ? 'wǔ tái' : '' },
        { num: 6, text: '武装', comment: showSpelling ? 'wǔ zhuāng' : '' },
        { num: 7, text: '无线', comment: showSpelling ? 'wú xiàn' : '' },
        { num: 8, text: '无畏', comment: showSpelling ? 'wú wèi' : '' },
        { num: 9, text: '无奈', comment: showSpelling ? 'wú nài' : '' },
      ];

  const pageSize = Math.max(1, Math.min(9, styleConfig.page_size || 7));
  const abbrevLen = styleConfig.candidate_abbreviate_length ?? 0;
  const candidates = rawCandidates.slice(0, pageSize).map((c) => ({
    ...c,
    text: abbrevLen > 0 && c.text.length > abbrevLen ? `${c.text.slice(0, abbrevLen)}…` : c.text,
  }));
  const activeHilitedIdx = hilitedIdx < candidates.length ? hilitedIdx : 0;

  // 高分屏 DPI 物理像素取整修正，减少 125% / 150% / 175% 缩放下与 DirectWrite 的亚像素偏差
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const snapPx = (v: number) => Math.round(v * dpr) / dpr;

  // 严格按小狼毫 Weasel HorizontalLayout / VerticalLayout 几何公式计算
  const borderWidth = snapPx(styleConfig.border_width ?? 1);
  const cornerRadius = snapPx(styleConfig.corner_radius ?? 8);
  const hilitedRadius = snapPx(styleConfig.hilited_corner_radius ?? Math.max(0, cornerRadius - 4));
  const marginX = styleConfig.margin_x ?? 14;
  const marginY = styleConfig.margin_y ?? 8;
  const candSpacing = styleConfig.candidate_spacing ?? 22;
  const preeditSpacing = snapPx(styleConfig.spacing ?? 6);
  const hiliteSpacing = snapPx(styleConfig.hilite_spacing ?? 4);

  const hilitePad = styleConfig.hilite_padding ?? 4;
  const hilitePadX = snapPx(styleConfig.hilite_padding_x ?? hilitePad);
  const hilitePadY = snapPx(styleConfig.hilite_padding_y ?? hilitePad);

  // 外框到高亮胶囊边缘的真实同心间隙（不重复叠加 padding）
  const outerGapX = snapPx(Math.max(0, marginX - hilitePadX));
  const outerGapY = snapPx(Math.max(0, marginY - hilitePadY));
  // 相邻两个候选胶囊之间的真实槽距
  const slotGapX = snapPx(Math.max(0, candSpacing - 2 * hilitePadX));
  const slotGapY = snapPx(Math.max(0, candSpacing - 2 * hilitePadY));

  const fontPoint = styleConfig.font_point ?? 11;
  const labelPoint = styleConfig.label_font_point ?? Math.max(9, fontPoint - 1);
  const commentPoint = styleConfig.comment_font_point ?? Math.max(9, fontPoint - 1);

  const shadowRadius = styleConfig.shadow_radius ?? 0;
  const shadowOffX = styleConfig.shadow_offset_x ?? 0;
  const shadowOffY = styleConfig.shadow_offset_y ?? 4;

  const rawShadowColor = (currentScheme.shadow_color || '').trim();
  const shadowColor = (() => {
    if (!rawShadowColor) return isDarkPreview ? 'rgba(0, 0, 0, 0.38)' : 'rgba(0, 0, 0, 0.16)';
    if (/^#[0-9a-fA-F]{8}$/.test(rawShadowColor)) return rawShadowColor;
    if (/^#[0-9a-fA-F]{6}$/.test(rawShadowColor)) {
      return hexToRgba(rawShadowColor, isDarkPreview ? 0.36 : 0.18);
    }
    return rawShadowColor;
  })();

  const alignItemsMap: Record<string, React.CSSProperties['alignItems']> = {
    top: 'flex-start',
    center: 'center',
    bottom: 'flex-end',
  };
  const itemAlign = alignItemsMap[styleConfig.align_type || 'center'] || 'center';

  const lineHeightVal =
    styleConfig.linespacing && styleConfig.linespacing !== 0
      ? Math.max(1.0, 1.2 + styleConfig.linespacing / 100)
      : 1.2;
  const baselineShift = styleConfig.baseline ? `${styleConfig.baseline / 10}px` : undefined;

  const rawCode = isWanxiang ? 'wan xiang' : 'wu song';
  const preeditText =
    styleConfig.preedit_type === 'preview'
      ? candidates[activeHilitedIdx]?.text || rawCode
      : styleConfig.preedit_type === 'preview_all'
        ? `${candidates[activeHilitedIdx]?.text || ''} (${rawCode})`
        : rawCode;

  const isVerticalText = Boolean(styleConfig.vertical_text);
  const writingMode: React.CSSProperties['writingMode'] = isVerticalText
    ? styleConfig.vertical_text_left_to_right
      ? 'vertical-lr'
      : 'vertical-rl'
    : 'horizontal-tb';

  const mainFont = styleConfig.font_face || 'Microsoft YaHei UI, Segoe UI Emoji, Segoe UI Variable Text, Segoe UI Symbol, sans-serif';
  const labelFont = styleConfig.label_font_face || mainFont;
  const commentFont = styleConfig.comment_font_face || mainFont;
  const hoverMode = styleConfig.hover_type || 'semi_hilite';
  const markText = styleConfig.mark_text ?? '❙';

  const displayCandidates =
    isVerticalText && styleConfig.vertical_auto_reverse ? [...candidates].reverse() : candidates;

  const containerStyle: React.CSSProperties = {
    backgroundColor: currentScheme.back_color,
    border: borderWidth > 0 ? `${borderWidth}px solid ${currentScheme.border_color}` : 'none',
    borderRadius: `${cornerRadius}px`,
    fontFamily: mainFont,
    boxShadow:
      shadowRadius > 0
        ? `${shadowOffX}px ${shadowOffY}px ${shadowRadius * 2}px ${shadowColor}`
        : 'none',
    padding: `${outerGapY}px ${outerGapX}px`,
    minWidth: styleConfig.min_width ? `${styleConfig.min_width}px` : undefined,
    maxWidth: styleConfig.max_width ? `${styleConfig.max_width}px` : undefined,
    minHeight: styleConfig.min_height ? `${styleConfig.min_height}px` : undefined,
    maxHeight: styleConfig.max_height ? `${styleConfig.max_height}px` : undefined,
    display: 'inline-flex',
    flexDirection: 'column',
    gap: `${preeditSpacing}px`,
    flexShrink: 0,
    writingMode,
    WebkitFontSmoothing: styleConfig.antialias_mode === 'aliased' ? 'none' : 'antialiased',
    transition: 'background-color 0.16s ease, border-color 0.16s ease, border-radius 0.12s ease',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* 顶部控制条 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
            实时候选框模拟器
          </span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-dim)' }}>
            {styleConfig.horizontal ? '横排' : '竖排'} · {isDarkPreview ? '深色' : '浅色'}（{currentScheme.name}）
          </span>
        </div>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              className="win11-btn"
              style={{
                borderColor: isPinned ? 'var(--accent)' : undefined,
                color: isPinned ? 'var(--accent)' : undefined,
              }}
            >
              {isPinned ? <Pin size={12} /> : <PinOff size={12} />}
              <span>{isPinned ? '已置顶' : '置顶'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleEnv}
            className="win11-btn"
          >
            {isDarkPreview ? <Sun size={12} /> : <Moon size={12} />}
            <span>{isDarkPreview ? '切浅色预览' : '切深色预览'}</span>
          </button>
        </div>
      </div>

      {/* Win11 模拟桌面画布 */}
      <div
        style={{
          position: 'relative',
          minHeight: styleConfig.horizontal ? '138px' : '220px',
          borderRadius: '8px',
          padding: '16px 20px 26px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          overflowX: 'auto',
          border: '1px solid var(--border)',
          background: isDarkPreview
            ? 'radial-gradient(circle at 20% 15%, rgba(56, 130, 210, 0.22), transparent 52%), radial-gradient(circle at 82% 85%, rgba(92, 118, 168, 0.18), transparent 48%), linear-gradient(145deg, #1b1f26 0%, #14171c 100%)'
            : 'radial-gradient(circle at 20% 15%, rgba(0, 120, 212, 0.14), transparent 52%), radial-gradient(circle at 82% 85%, rgba(120, 168, 224, 0.16), transparent 48%), linear-gradient(145deg, #eef3f8 0%, #dde6f0 100%)',
        }}
      >
        {/* 内置真小狼毫对照输入框（外观模拟 Win11 编辑器行内预编辑光标行） */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            width: '100%',
            maxWidth: '460px',
            padding: '5px 10px',
            borderRadius: '6px',
            backgroundColor: isDarkPreview ? 'rgba(32, 32, 32, 0.78)' : 'rgba(255, 255, 255, 0.85)',
            border: isDarkPreview ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.09)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <Keyboard size={13} color={isDarkPreview ? '#9e9e9e' : '#5c5c5c'} style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={liveTestInput}
            onChange={(e) => setLiveTestInput(e.target.value)}
            placeholder={
              styleConfig.inline_preedit
                ? `点此用真实小狼毫打字 1:1 对照（行内编码：${rawCode}）`
                : '点此用真实小狼毫打字 1:1 对照'
            }
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '12px',
              color: isDarkPreview ? '#f0f0f0' : '#1b1b1b',
              fontFamily: 'Segoe UI Variable Text, Microsoft YaHei UI, sans-serif',
            }}
          />
          {liveTestInput && (
            <button
              type="button"
              onClick={() => setLiveTestInput('')}
              style={{
                border: 'none',
                background: 'transparent',
                color: isDarkPreview ? '#9e9e9e' : '#6b6b6b',
                fontSize: '11px',
                cursor: 'pointer',
                padding: '0 4px',
              }}
            >
              清空
            </button>
          )}
        </div>

        {/* 1:1 几何高精度小狼毫候选框 */}
        <div style={containerStyle}>
          {/* 非行内预编辑时，在候选框内渲染真实编码栏 */}
          {!styleConfig.inline_preedit && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: `${Math.max(1, hilitePadY - 1)}px ${hilitePadX}px`,
                fontSize: `${fontPoint}pt`,
                lineHeight: lineHeightVal,
                color: currentScheme.text_color,
                borderBottom: `1px solid ${hexToRgba(currentScheme.border_color, 0.45)}`,
              }}
            >
              <span
                style={{
                  backgroundColor: currentScheme.hilited_back_color,
                  color: currentScheme.hilited_text_color,
                  padding: '1px 5px',
                  borderRadius: `${Math.max(2, hilitedRadius - 1)}px`,
                }}
              >
                {preeditText}
              </span>
            </div>
          )}

          {/* 候选词列表区 */}
          <div
            style={{
              display: 'flex',
              flexDirection: styleConfig.horizontal ? 'row' : 'column',
              flexWrap: isVerticalText && styleConfig.vertical_text_with_wrap ? 'wrap' : 'nowrap',
              gap: styleConfig.horizontal ? `${slotGapX}px` : `${slotGapY}px`,
              alignItems: styleConfig.horizontal ? 'stretch' : 'stretch',
            }}
          >
            {displayCandidates.map((cand, idx) => {
              const isHilited = idx === activeHilitedIdx;
              const isHovered = hoveredIdx === idx && !isHilited;
              const applyFullHover = isHovered && hoverMode === 'hilite';
              const applySemiHover = isHovered && hoverMode === 'semi_hilite';

              const hiliteBack = currentScheme.hilited_candidate_back_color || currentScheme.hilited_back_color;
              const candBack =
                isHilited || applyFullHover
                  ? hiliteBack
                  : applySemiHover
                    ? hexToRgba(hiliteBack, 0.5)
                    : 'transparent';

              const candText =
                isHilited || applyFullHover
                  ? currentScheme.hilited_candidate_text_color || currentScheme.hilited_text_color
                  : currentScheme.candidate_text_color;

              const candLabel =
                isHilited || applyFullHover
                  ? currentScheme.hilited_label_color ||
                    currentScheme.hilited_candidate_text_color ||
                    currentScheme.hilited_text_color ||
                    currentScheme.label_color
                  : currentScheme.label_color;

              const candComment =
                isHilited || applyFullHover
                  ? currentScheme.hilited_comment_text_color || currentScheme.candidate_text_color
                  : currentScheme.comment_text_color || currentScheme.label_color;

              return (
                <div
                  key={cand.num}
                  onClick={() => setHilitedIdx(idx)}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    display: 'flex',
                    alignItems: itemAlign,
                    gap: `${hiliteSpacing}px`,
                    padding: `${hilitePadY}px ${hilitePadX}px`,
                    borderRadius: `${hilitedRadius}px`,
                    backgroundColor: candBack,
                    color: candText,
                    cursor: 'pointer',
                    fontSize: `${fontPoint}pt`,
                    lineHeight: lineHeightVal,
                    whiteSpace: 'nowrap',
                    transition: 'background-color 0.08s ease',
                  }}
                >
                  {/* 真实字体渲染 mark_text（不做假色块替换） */}
                  {isHilited && markText !== '' && (
                    <span
                      style={{
                        color: currentScheme.hilited_mark_color || candLabel,
                        fontFamily: mainFont,
                        fontSize: `${fontPoint}pt`,
                        lineHeight: 1,
                        flexShrink: 0,
                      }}
                    >
                      {markText}
                    </span>
                  )}

                  {/* 序号 */}
                  <span
                    style={{
                      fontFamily: labelFont,
                      fontSize: `${labelPoint}pt`,
                      color: candLabel,
                      lineHeight: 1,
                      position: baselineShift ? 'relative' : undefined,
                      top: baselineShift,
                    }}
                  >
                    {(styleConfig.label_format ?? '%s').replace('%s', String(cand.num))}
                  </span>

                  {/* 候选字 */}
                  <span
                    style={{
                      fontFamily: mainFont,
                      fontWeight: 400,
                      lineHeight: lineHeightVal,
                      position: baselineShift ? 'relative' : undefined,
                      top: baselineShift,
                    }}
                  >
                    {cand.text}
                  </span>

                  {/* 拼音注释 / 释义 */}
                  {cand.comment && (
                    <span
                      style={{
                        fontFamily: commentFont,
                        fontSize: `${commentPoint}pt`,
                        color: candComment,
                        lineHeight: 1,
                        marginLeft: '1px',
                      }}
                    >
                      {cand.comment}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 右下角实时几何参数标尺 */}
        <div
          className="mono"
          style={{
            position: 'absolute',
            right: '10px',
            bottom: '6px',
            fontSize: '10.5px',
            color: isDarkPreview ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.45)',
            userSelect: 'none',
          }}
        >
          同心缝 {outerGapX}×{outerGapY}px · 槽距 {styleConfig.horizontal ? slotGapX : slotGapY}px · R {cornerRadius}/{hilitedRadius}px
        </div>
      </div>
    </div>
  );
};
