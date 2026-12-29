-- emoji_pos3.lua (LemonRime v1.4.0 全局配额控位与颜文字预测滤镜)
-- 1. 全局限制整页候选中的 Emoji 总数（默认最多 1 个），根治后续正文词带出多个表情刷屏的 Bug
-- 2. 将 Emoji 精确插入到设定候选位（默认第 3 位），前排留给正文/整句候选
-- 3. 按需读取 lua/data/kaomoji_map.txt，按前排中文候选词自动预测颜文字并精确落位（默认关闭，开启后默认第 4 位、最多 1 个）
-- 4. 若第 1 位候选本身就是 Emoji（如 /ebq 专用检索模式），保持原始顺序与全部表情不做拦截

local function is_emoji_text(text)
  if not text or #text == 0 or #text > 40 then
    return false
  end
  local has_emoji = false
  for _, cp in utf8.codes(text) do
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

local function normalize_emoji_key(text)
  local out = {}
  for _, cp in utf8.codes(text) do
    if cp ~= 0xFE0F then
      out[#out + 1] = utf8.char(cp)
    end
  end
  return table.concat(out)
end

local function load_kaomoji_map()
  local map = {}
  local user_dir = rime_api and rime_api.get_user_data_dir and rime_api.get_user_data_dir() or ""
  if user_dir == "" then
    return map
  end
  local path = user_dir .. "/lua/data/kaomoji_map.txt"
  local f = io.open(path, "r")
  if not f then
    return map
  end
  for line in f:lines() do
    if line ~= "" and line:sub(1, 1) ~= "#" then
      local parts = {}
      for part in line:gmatch("[^\t]+") do
        parts[#parts + 1] = part
      end
      if #parts >= 2 then
        local word = parts[1]
        local faces = {}
        for i = 2, #parts do
          local face = parts[i]
          if face and face ~= "" then
            faces[#faces + 1] = face
          end
        end
        if #faces > 0 then
          map[word] = faces
        end
      end
    end
  end
  f:close()
  return map
end

local function clamp_int(val, default_val, min_v, max_v)
  if type(val) ~= "number" then
    return default_val
  end
  val = math.floor(val)
  if val < min_v then return min_v end
  if val > max_v then return max_v end
  return val
end

local M = {}

function M.init(env)
  local cfg = env.engine.schema.config
  env.emoji_pos = clamp_int(cfg:get_int("lemon_candidates/emoji_pos"), 3, 2, 9)
  env.emoji_max = clamp_int(cfg:get_int("lemon_candidates/emoji_max_count"), 1, 0, 5)
  local k_en = cfg:get_bool("lemon_candidates/kaomoji_enabled")
  env.kaomoji_enabled = (k_en == true)
  env.kaomoji_pos = clamp_int(cfg:get_int("lemon_candidates/kaomoji_pos"), 4, 2, 9)
  env.kaomoji_max = clamp_int(cfg:get_int("lemon_candidates/kaomoji_max_count"), 1, 0, 5)
  env.kaomoji_map = env.kaomoji_enabled and load_kaomoji_map() or {}
end

function M.func(input, env)
  local emoji_pos = env.emoji_pos or 3
  local emoji_max = env.emoji_max or 1
  local kaomoji_enabled = env.kaomoji_enabled and (env.kaomoji_max or 0) > 0
  local kaomoji_pos = env.kaomoji_pos or 4
  local kaomoji_max = env.kaomoji_max or 1
  local kaomoji_map = env.kaomoji_map or {}

  -- 若要插入 Emoji 或颜文字，先收集一小组普通候选和匹配到的表情，保证全局配额严格生效
  local emoji_pool = {}
  local seen_emojis = {}
  local kaomoji_pool = {}
  local seen_kaomoji = {}
  local emitted_count = 0
  local inserted_emoji = false
  local inserted_kaomoji = false
  local checked_first = false
  local passthrough = false

  -- 预缓冲少量候选以便在精确位置插入 Emoji 和颜文字
  local buf_normals = {}
  local overflow_iter_done = false

  local function collect_kaomoji(word, _start, _end)
    if not kaomoji_enabled or #kaomoji_pool >= kaomoji_max then
      return
    end
    local faces = kaomoji_map[word]
    if not faces then
      return
    end
    for _, face in ipairs(faces) do
      if #kaomoji_pool >= kaomoji_max then
        break
      end
      if not seen_kaomoji[face] then
        seen_kaomoji[face] = true
        kaomoji_pool[#kaomoji_pool + 1] = Candidate("kaomoji", _start or 0, _end or 0, face, "")
      end
    end
  end

  local function flush_specials_before_slot()
    -- 循环按目标起始位从小到大检查，确保 kaomoji_pos < emoji_pos 时也严格按目标顺位插入
    while true do
      local next_slot = emitted_count + 1
      local want_emoji = (not inserted_emoji) and (#emoji_pool > 0) and (next_slot >= emoji_pos)
      local want_kaomoji = kaomoji_enabled and (not inserted_kaomoji) and (#kaomoji_pool > 0) and (next_slot >= kaomoji_pos)
      if not want_emoji and not want_kaomoji then
        break
      end
      if want_emoji and ((not want_kaomoji) or (emoji_pos <= kaomoji_pos)) then
        for _, ec in ipairs(emoji_pool) do
          yield(ec)
          emitted_count = emitted_count + 1
        end
        inserted_emoji = true
      else
        for _, kc in ipairs(kaomoji_pool) do
          yield(kc)
          emitted_count = emitted_count + 1
        end
        inserted_kaomoji = true
      end
    end
  end

  for cand in input:iter() do
    if passthrough then
      yield(cand)
    elseif not checked_first then
      checked_first = true
      -- 若第 1 位本身就是 Emoji（如 /ebq 专用检索模式），原样透传全部表情
      if is_emoji_text(cand.text) then
        passthrough = true
        yield(cand)
      else
        buf_normals[#buf_normals + 1] = cand
        collect_kaomoji(cand.text, cand.start, cand._end)
      end
    elseif is_emoji_text(cand.text) then
      local key = normalize_emoji_key(cand.text)
      if not seen_emojis[key] and #emoji_pool < emoji_max then
        seen_emojis[key] = true
        emoji_pool[#emoji_pool + 1] = cand
      end
      -- 超出 emoji_max 配额的后续 Emoji 一律丢弃，绝不再刷屏
    else
      collect_kaomoji(cand.text, cand.start, cand._end)
      -- 若仍未填满插入前所需缓冲，先暂存；一旦收集够 2 个正文词且已尝试捕获首词后的 Emoji，就开始按目标位置流式吐出
      if #buf_normals < math.max(emoji_pos, kaomoji_pos) then
        buf_normals[#buf_normals + 1] = cand
      else
        if emitted_count == 0 and #buf_normals > 0 then
          for _, nc in ipairs(buf_normals) do
            flush_specials_before_slot()
            yield(nc)
            emitted_count = emitted_count + 1
          end
          buf_normals = {}
        end
        flush_specials_before_slot()
        yield(cand)
        emitted_count = emitted_count + 1
      end
    end
    overflow_iter_done = true
  end

  if passthrough then
    return
  end

  if #buf_normals > 0 then
    for _, nc in ipairs(buf_normals) do
      flush_specials_before_slot()
      yield(nc)
      emitted_count = emitted_count + 1
    end
  end

  if overflow_iter_done then
    if not inserted_emoji and #emoji_pool > 0 then
      for _, ec in ipairs(emoji_pool) do
        yield(ec)
      end
    end
    if kaomoji_enabled and not inserted_kaomoji and #kaomoji_pool > 0 then
      for _, kc in ipairs(kaomoji_pool) do
        yield(kc)
      end
    end
  end
end

return M
