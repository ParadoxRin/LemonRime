-- emoji_pos3.lua
-- 1. 将紧跟在首候选之后（第 2 位）的 Emoji 候选顺延至第 3 位，把前两位留给正文/整句候选
-- 2. 首候选关联多个相近/重复 Emoji（如 恶魔 -> 😈 / 👿）时，仅在第 3 位保留 1 个最匹配表情
-- 3. 若第 1 位本身就是 Emoji（如 /ebq 表情检索模式），保持原始顺序与全部表情不做拦截
local function is_emoji_text(text)
  if not text or #text == 0 or #text > 40 then
    return false
  end
  local has_emoji = false
  for _, cp in utf8.codes(text) do
    -- 若包含常规汉字，则视为普通文本候选，不移动
    if (cp >= 0x4E00 and cp <= 0x9FFF) or (cp >= 0x3400 and cp <= 0x4DBF) then
      return false
    end
    if
      (cp >= 0x1F000 and cp <= 0x1FAFF)
      or (cp >= 0x2600 and cp <= 0x27BF)
      or (cp >= 0x2300 and cp <= 0x23FF)
      or (cp >= 0x2B00 and cp <= 0x2BFF)
      or cp == 0x3297
      or cp == 0x3299
      or cp == 0x3030
      or cp == 0x303D
      or cp == 0x203C
      or cp == 0x2049
      or cp == 0x20E3
      or cp == 0xFE0F
    then
      has_emoji = true
    end
  end
  return has_emoji
end

-- 剥离变体选择符 U+FE0F，识别本质相同的重复 Emoji（如 ❤ 与 ❤️）
local function normalize_emoji_key(text)
  local out = {}
  for _, cp in utf8.codes(text) do
    if cp ~= 0xFE0F then
      out[#out + 1] = utf8.char(cp)
    end
  end
  return table.concat(out)
end

local M = {}

function M.func(input, env)
  local yielded_count = 0
  local primary_emoji = nil
  local seen_emojis = {}
  local passthrough = false

  for cand in input:iter() do
    if passthrough then
      if is_emoji_text(cand.text) then
        local key = normalize_emoji_key(cand.text)
        if not seen_emojis[key] then
          seen_emojis[key] = true
          yield(cand)
        end
      else
        yield(cand)
      end
    elseif yielded_count == 0 then
      -- 若第 1 位本身就是 Emoji（如 /ebq 专用检索模式），原样透传全部表情
      if is_emoji_text(cand.text) then
        seen_emojis[normalize_emoji_key(cand.text)] = true
        passthrough = true
      end
      yield(cand)
      yielded_count = 1
    elseif yielded_count == 1 then
      if is_emoji_text(cand.text) then
        -- 首词关联多个相近 Emoji 时，仅保留第 1 个主表情放到第 3 位
        local key = normalize_emoji_key(cand.text)
        if not primary_emoji then
          primary_emoji = cand
        end
        seen_emojis[key] = true
      else
        -- 产出第 2 位普通中文/英文候选后，立即把主 Emoji 放在第 3 位
        yield(cand)
        yielded_count = 2
        if primary_emoji then
          yield(primary_emoji)
          yielded_count = 3
          primary_emoji = nil
        end
        passthrough = true
      end
    else
      yield(cand)
    end
  end

  -- 兜底：若第 1 位之后已没有其他普通候选，依然吐出已缓存的主 Emoji
  if primary_emoji then
    yield(primary_emoji)
  end
end

return M
