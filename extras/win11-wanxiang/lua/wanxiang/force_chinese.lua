-- force_chinese.lua
-- 强制锁定纯中文模式：拦截 Windows TSF、密码框、终端或任务栏误点对 ascii_mode 的修改，
-- 一旦检测到 ascii_mode 变为 true 立即在引擎层拉回 false，彻底告别中英文状态乱跳。
local M = {}

local function enforce_chinese(ctx, env)
  if not ctx or env._fc_locking then
    return
  end
  if ctx:get_option("ascii_mode") then
    env._fc_locking = true
    pcall(function()
      ctx:set_option("ascii_mode", false)
    end)
    env._fc_locking = false
  end
end

function M.init(env)
  env._fc_locking = false
  local ctx = env.engine.context
  enforce_chinese(ctx, env)
  env._fc_opt_conn = ctx.option_update_notifier:connect(function(c, name)
    if name == "ascii_mode" then
      enforce_chinese(c, env)
    end
  end)
end

function M.fini(env)
  if env._fc_opt_conn then
    pcall(function()
      env._fc_opt_conn:disconnect()
    end)
    env._fc_opt_conn = nil
  end
end

function M.func(key, env)
  enforce_chinese(env.engine.context, env)
  return 2 -- kNoop：不拦截任何按键，仅保证上下文始终锁定中文
end

return M
