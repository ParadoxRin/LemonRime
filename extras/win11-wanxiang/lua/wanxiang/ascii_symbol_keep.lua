-- LemonRime: 半角符号保留英文上屏拦截器（仿微软拼音）
-- 当正在输入拼音（composing）且直接按下中文模式下仍为半角的符号键
-- （- / @ # % & * + = |）时，不自动提交第 1 候选中文，而是将已输入的字母
-- 连同该半角符号原样作为英文上屏（如 woshisi- -> woshisi-）。
-- 所有中文全角标点键（, . ? ! ; : ' " ( ) [ ] < > \ ^ _ $ ~）完全放行，
-- 保持「打完拼音直接按逗号/句号上屏中文+标点」的流畅体验。
-- 当处于快捷指令（计算器/大写数字/Unicode/反查/斜杠菜单）或网址/邮箱直通状态时自动放行，避免组合冲突。

local M = {}

local ASCII_KEEP_KEYS = {
  [45]  = "-", -- minus
  [47]  = "/", -- slash
  [64]  = "@", -- at
  [35]  = "#", -- numbersign
  [37]  = "%", -- percent
  [38]  = "&", -- ampersand
  [42]  = "*", -- asterisk
  [43]  = "+", -- plus
  [61]  = "=", -- equal
  [124] = "|", -- bar
}

local PASSTHROUGH_TAGS = {
  "calculator",
  "number",
  "unicode",
  "wanxiang_reverse",
  "url",
  "email",
  "punct",
  "super_sym",
  "super_emoji",
  "super_sym_pre",
  "super_emoji_pre",
}

local function in_special_segment(ctx)
  local comp = ctx.composition
  if not comp or comp:empty() then
    return false
  end
  local seg = comp:back()
  if not seg then
    return false
  end
  for _, tag in ipairs(PASSTHROUGH_TAGS) do
    if seg:has_tag(tag) then
      return true
    end
  end
  return false
end

function M.func(key, env)
  if key:release() or key:ctrl() or key:alt() or key:super() then
    return 2 -- kNoop
  end

  local ch = ASCII_KEEP_KEYS[key.keycode]
  if not ch then
    return 2 -- kNoop
  end

  local ctx = env.engine.context
  if not ctx:is_composing() then
    return 2 -- kNoop
  end

  -- 英文模式放行
  if ctx:get_option("ascii_mode") then
    return 2 -- kNoop
  end

  local raw = ctx.input or ""
  if raw == "" or raw:sub(1, 1) == "/" then
    return 2 -- kNoop
  end

  -- 处于万象快捷指令（V 计算器 / R 大写数字 / U Unicode / ` 反查）或网址/邮箱直通状态时放行
  if in_special_segment(ctx) then
    return 2 -- kNoop
  end

  env.engine:commit_text(raw .. ch)
  ctx:clear()
  return 1 -- kAccepted
end

return M
