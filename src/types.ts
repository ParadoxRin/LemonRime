export interface GrammarModelItem {
  name: string;
  filename: string;
  size_bytes: number;
  size_formatted: string;
}

export interface EnvironmentStatus {
  weasel_installed: boolean;
  weasel_version: string;
  weasel_root: string;
  deployer_path: string;
  rime_user_dir: string;
  is_rime_ice_detected: boolean;
  active_schema_id: string;
  active_schema_name: string;
  patch_files_found: string[];
  total_phrases_count: number;
  recommended_phrase_file?: string;
  is_double_pinyin?: boolean;
  available_grammar_models?: GrammarModelItem[];
}

export interface PhraseFileInfo {
  file_name: string;
  exists: boolean;
  phrase_count: number;
  is_recommended: boolean;
  description: string;
}

export interface ColorSchemeItem {
  id: string;
  name: string;
  author: string;
  color_format?: string;
  back_color: string;
  text_color: string;
  label_color: string;
  candidate_text_color: string;
  hilited_text_color: string;
  hilited_back_color: string;
  hilited_candidate_text_color?: string;
  hilited_candidate_back_color?: string;
  hilited_label_color?: string;
  hilited_comment_text_color?: string;
  hilited_mark_color?: string;
  shadow_color?: string;
  border_color: string;
  comment_text_color: string;
}

export interface WeaselStyleConfig {
  horizontal: boolean;
  page_size: number;
  color_scheme: string;
  color_scheme_dark?: string;
  font_face: string;
  font_point: number;
  comment_font_face?: string;
  comment_font_point?: number;
  label_font_face?: string;
  label_font_point?: number;
  corner_radius: number;
  hilited_corner_radius?: number;
  border_width: number;
  margin_x?: number;
  margin_y?: number;
  spacing?: number;
  candidate_spacing?: number;
  inline_preedit: boolean;
  display_tray_icon?: boolean;
  show_notifications?: boolean;
  show_notifications_time?: number;
  global_ascii?: boolean;
  shadow_radius?: number;
  antialias_mode?: string;
  label_format?: string;
  mark_text?: string;
  hover_type?: string;
  paging_on_scroll?: boolean;
  ascii_tip_follow_cursor?: boolean;
  candidate_abbreviate_length?: number;
  click_to_capture?: boolean;
  fullscreen?: boolean;
  preedit_type?: string;
  vertical_text?: boolean;
  vertical_text_left_to_right?: boolean;
  vertical_text_with_wrap?: boolean;
  vertical_auto_reverse?: boolean;
  align_type?: string;
  min_width?: number;
  max_width?: number;
  min_height?: number;
  max_height?: number;
  hilite_spacing?: number;
  hilite_padding?: number;
  hilite_padding_x?: number;
  hilite_padding_y?: number;
  shadow_offset_x?: number;
  shadow_offset_y?: number;
  linespacing?: number;
  baseline?: number;
}

export interface AppOptionItem {
  app_name: string;
  ascii_mode: boolean;
  inline_preedit: boolean;
}

export interface SystemAppItem {
  name: string;
  display_name: string;
  is_running: boolean;
  window_title?: string;
  is_webview2?: boolean;
}

export interface KeyBindingsConfig {
  page_up_down_keys: string[]; // 支持多选: "comma_period", "minus_equal", "bracket", "pageup_down"
  caps_lock?: string; // Caps Lock 动作: "clear", "inline_ascii", "commit_code", "commit_text", "noop"
  shift_l: string;
  shift_r: string;
  control_l: string;
  control_r: string;
  good_old_caps_lock?: boolean;
  switcher_hotkeys?: string[]; // 方案选单切换快捷键, 如 ["Control+grave", "F4"]
  alternative_select_keys?: string; // 自定义选词键, 如 "1234567890" 或 "ASDFGHJKL"
  switcher_fold_options?: boolean; // 状态面板是否折叠显示开关
  switcher_abbreviate_options?: boolean; // 折叠时是否缩写开关名称
  speller_delimiter?: string; // 编码分隔符, 默认 " '"
  disabled_wanxiang_hotkeys?: string[]; // 已关闭的万象内置组合快捷键 ID 列表
  force_chinese_mode?: boolean; // 锁定纯中文模式（禁用 Rime 内部中英切换并强制 switches/@0/reset: 0）
}

export interface FuzzyPinyinConfig {
  z_zh: boolean;
  c_ch: boolean;
  s_sh: boolean;
  l_n: boolean;
  f_h: boolean;
  l_r: boolean;
  an_ang: boolean;
  en_eng: boolean;
  in_ing: boolean;
  ian_iang: boolean;
  uan_uang: boolean;
  common_typos: boolean;
}

export interface RimeIceToggles {
  emoji: boolean;
  traditionalization: boolean; // 简繁切换 (false: 简体, true: 繁体)
  full_shape: boolean;         // 全半角切换 (false: 半角, true: 全角)
  ascii_punct: boolean;        // 中英文标点 (false: 中文标点, true: 英文标点)
  search_single_char: boolean; // 词单字模式 (false: 词组优先, true: 单字优先)
  spelling_hints?: boolean;    // 候选词旁注音/拼音显示 (spelling_hints)
  dict_comment: boolean;
  dict_comment_chinese_to_english: boolean;
  dict_comment_chinese_to_japanese?: boolean;
  dict_comment_english_to_chinese: boolean;
  dict_comment_max_defs: number;
  dict_comment_max_length: number;
  enable_radical_pinyin: boolean;
  enable_melt_eng: boolean;
  melt_eng_all_case?: boolean; // 英语派生规则 (false: 4字母以上派生全小写防简拼重码, true: 任意长度英文大小写不敏感匹配支持apk/mac)
  enable_markdown: boolean;
  // 词库与字表定制
  dict_large_char: boolean;   // 41448 大字表
  dict_base: boolean;         // 基础词库 (base)
  dict_ext: boolean;          // 扩展词库 (ext)
  dict_tencent: boolean;      // 腾讯词向量词库 (tencent)
  dict_others: boolean;       // 杂项诗词网络词 (others)
  enable_caps_word: boolean;  // 大写字母直接造词 (Shift+字母)
  enable_number_word: boolean;// 数字参与拼音造词 (如 5G网络、3D打印)
  enable_v_symbol: boolean;   // v 模式符号映射
  // 方案专属特色开关
  chinese_english?: boolean;  // 中英互译模式 (白霜 / 万象)
  mars?: boolean;            // 火星文输出模式 (白霜)
  chaifen?: boolean;         // 墨奇部件拆字字根提示 (白霜)
  pin_cand?: boolean;        // 高频候选临时置顶 (白霜)
  tone_display?: boolean;    // 实时声调全拼显示 (薄荷 / 万象)
  super_tips?: boolean;      // 超级实时数据提示区 (万象)
  charset_filter?: boolean;  // 字符集过滤 (万象: 8105通规 / 全字表)
  abbrev?: boolean;          // 公共简码加速匹配 (万象)
  user_predict_mode?: number;// 万象联想预测模式 (0: 关闭预测, 1: 上下文调频, 2: 弹出预测)
  // Octagram 语言模型
  enable_grammar?: boolean;  // 上下文语言模型开关
  grammar_model?: string;    // 模型标识名 (如 wanxiang-lts-zh-hans)
  grammar_collocation_max_length?: number; // 搭配最大长度 (默认 6)
  grammar_collocation_min_length?: number; // 搭配最小长度 (默认 3)
  // 打字统计
  enable_typing_stats?: boolean; // 打字统计开关
  // 候选词排序与置顶控制
  enable_user_dict?: boolean;      // 自动调频开关 (translator/enable_user_dict，默认 true)
  enable_long_word_filter?: boolean; // 长词优先开关 (long_word_filter，仅雾凇全拼等挂载了该滤波器的方案生效)
  reduce_english_mode?: 'custom' | 'all' | 'none'; // 降低英文候选排位模式 (reduce_english_filter/mode)
  pin_cand_rules?: PinCandRule[];  // 特定编码置顶/排序规则 (pin_cand_filter)
}

export interface PinCandRule {
  code: string;
  candidates: string;
}

export interface TypingStatsStatus {
  enabled: boolean;
  lua_installed: boolean;
  data_exists: boolean;
  total_chars: number;
  file_path: string;
}

export interface SchemaItem {
  id: string;
  name: string;
  enabled: boolean;
  description: string;
  file_path: string;
}

export interface DictFileInfo {
  name: string;
  relative_path: string;
  full_path: string;
  size_kb: number;
  description: string;
  is_user_dict: boolean;
}

export interface CustomDictItem {
  name: string;
  file_name: string;
  full_path: string;
  description: string;
  enabled: boolean;
  size_kb: number;
}

export interface SchemaDictMountItem {
  name: string;
  relative_path: string;
  description: string;
  enabled: boolean;
  exists: boolean;
  size_kb: number;
}

export interface SchemaDictMountsInfo {
  schema_id: string;
  schema_name: string;
  primary_dict_file: string;
  primary_dict_path: string;
  mounted_tables: SchemaDictMountItem[];
  is_ice_extended_managed: boolean;
}

export interface CustomPunctRule {
  key: string;
  half_shape: string;
  full_shape: string;
  enabled: boolean;
}

export interface CustomLuaScriptItem {
  name: string;
  file_name: string;
  full_path: string;
  component_type: 'translator' | 'filter' | 'processor' | 'segmentor' | string;
  enabled: boolean;
  description: string;
  size_kb: number;
}

export interface ShiEmojiConfig {
  enabled: boolean;
  default_state?: 'remember' | 'on' | 'off';
  tier: 'strict' | 'general' | 'divergent';
  zero_key: boolean;
  emoji_only: boolean;
  skin: 'default' | 'light' | 'medium_light' | 'medium' | 'medium_dark' | 'dark';
  gender: 'neutral' | 'female' | 'male';
  adult: boolean;
}

export interface WanxiangAdvancedConfig {
  user_predict_max_candidates?: number;
  user_predict_max_predictions?: number;
  user_predict_context_timeout?: number;
  user_predict_max_context_length?: number;
  user_predict_enable_fallback_reorder?: boolean;
  abbrev_insert_position?: number;
  abbrev_max_candidates?: number;
  date_formats?: string[];
  time_formats?: string[];
  datetime_formats?: string[];
  english_date_formats?: string[];
  cmd_shijian_enabled?: boolean;
  cmd_shijian_keys?: string;
  cmd_calculator_enabled?: boolean;
  cmd_calculator_prefix?: string;
  cmd_number_enabled?: boolean;
  cmd_number_prefix?: string;
  cmd_unicode_enabled?: boolean;
  cmd_unicode_prefix?: string;
  cmd_reverse_enabled?: boolean;
  cmd_reverse_prefix?: string;
  cmd_symbols_prefix_sym?: string;
  cmd_symbols_prefix_emoji?: string;
  cmd_paired_trigger?: string;
  enable_completion?: boolean;
  english_completion?: boolean;
  english_spacing?: 'smart' | 'before' | 'after' | 'off' | string;
  slash_symbols_enabled?: boolean;
  partial_commit_enabled?: boolean;
  auto_phrase_enabled?: boolean;
  url_email_recognizer_enabled?: boolean;
  ascii_symbol_keep_english?: boolean;
  emoji_pos?: number;
  emoji_max_count?: number;
  kaomoji_enabled?: boolean;
  kaomoji_pos?: number;
  kaomoji_max_count?: number;
  module_overrides?: Record<string, string>;
}

export interface UnifiedFullConfig {
  style: WeaselStyleConfig;
  preset_schemes: ColorSchemeItem[];
  app_options: AppOptionItem[];
  key_bindings: KeyBindingsConfig;
  fuzzy_pinyin: FuzzyPinyinConfig;
  rime_ice_toggles: RimeIceToggles;
  schemas: SchemaItem[];
  dict_files: DictFileInfo[];
  custom_dicts: CustomDictItem[];
  custom_punct_rules?: CustomPunctRule[];
  custom_lua_scripts?: CustomLuaScriptItem[];
  shi_emoji?: ShiEmojiConfig;
  shi_emoji_installed?: boolean;
  wanxiang_advanced?: WanxiangAdvancedConfig;
}

export interface CustomPhraseItem {
  id: string;
  text: string;
  code: string;
  weight?: number;
}

export interface BackupSnapshot {
  id: string;
  timestamp: string;
  folder_name: string;
  files: string[];
}

export interface DiffItem {
  filename: string;
  current_content: string;
  backup_content: string;
}

export interface DeployResult {
  success: boolean;
  message: string;
  deployer_used: string;
}

export interface SchemeFeatureItem {
  trigger: string;
  name: string;
  description: string;
  example: string;
  category: 'symbols' | 'lookup' | 'date_time' | 'tools' | 'markdown' | 'assist';
}

export interface RimeSyncConfig {
  installation_id: string;
  sync_dir: string;
}

export interface SchemaVariantSpec {
  id: string;
  group: 'Base' | 'Lite' | 'Pure' | 'Pro' | string;
  label: string;
  description: string;
  asset_name: string;
}

export interface SchemaStoreItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  repo: string;
  repo_url: string;
  kind: 'schema' | 'grammar' | 'dict' | 'plugin' | string;
  tags: string[];
  variants: SchemaVariantSpec[];
  default_variant: string;
  installed: boolean;
  detected_locally: boolean;
  installed_version?: string | null;
  installed_variant?: string | null;
  installed_updated_at?: string | null;
  installed_at?: string | null;
  installed_file_count?: number;
  installed_variants?: string[];
  installed_variant_versions?: Record<string, string>;
  latest_version?: string | null;
  latest_updated_at?: string | null;
  latest_notes?: string | null;
  download_url?: string | null;
  asset_size_bytes?: number | null;
  has_update: boolean;
  check_error?: string | null;
}

export interface SchemaInstallProgress {
  item_id: string;
  stage: 'backing_up' | 'downloading' | 'extracting' | 'deploying' | 'done' | 'error' | string;
  downloaded_bytes: number;
  total_bytes?: number | null;
  percent?: number | null;
  message: string;
}

export interface SchemaInstallResult {
  success: boolean;
  item_id: string;
  version: string;
  variant: string;
  extracted_files: number;
  skipped_user_files: number;
  cleaned_old_files?: number;
  backup_id?: string | null;
  deploy_message?: string | null;
  message: string;
}

export interface SchemaUninstallResult {
  success: boolean;
  item_id: string;
  removed_files: number;
  backup_id?: string | null;
  deploy_message?: string | null;
  message: string;
}

