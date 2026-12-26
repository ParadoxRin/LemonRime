import React, { useState, useEffect, useRef, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { AppOptionItem, SystemAppItem } from '../types';
import { Monitor, Plus, Trash2, RefreshCw } from 'lucide-react';

interface AppRulesViewProps {
  appOptions: AppOptionItem[];
  onChange: (options: AppOptionItem[]) => void;
}

const COMMON_APPS = [
  { name: 'windowsterminal.exe', label: 'Windows 终端' },
  { name: 'powershell.exe', label: 'PowerShell' },
  { name: 'cmd.exe', label: '命令提示符' },
  { name: 'code.exe', label: 'VS Code' },
  { name: 'cursor.exe', label: 'Cursor' },
  { name: 'idea64.exe', label: 'IntelliJ IDEA' },
  { name: 'msedge.exe', label: 'Edge 浏览器' },
  { name: 'chrome.exe', label: 'Chrome 浏览器' },
];

export const AppRulesView: React.FC<AppRulesViewProps> = ({
  appOptions = [],
  onChange,
}) => {
  const [newAppName, setNewAppName] = useState('');
  const [newAscii, setNewAscii] = useState(true);
  const [newInline, setNewInline] = useState(true);
  const [systemApps, setSystemApps] = useState<SystemAppItem[]>([]);
  const [scanningApps, setScanningApps] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const refreshRunningApps = useCallback(() => {
    setScanningApps(true);
    invoke<SystemAppItem[]>('get_system_applications')
      .then((res) => { if (res) setSystemApps(res); })
      .catch(() => {})
      .finally(() => setScanningApps(false));
  }, []);

  useEffect(() => {
    refreshRunningApps();
  }, [refreshRunningApps]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleAdd = () => {
    let name = newAppName.trim();
    if (!name) return;
    if (!name.includes('.')) name += '.exe';
    if (appOptions.some((a) => a.app_name.toLowerCase() === name.toLowerCase())) {
      showNotice(`已存在 ${name} 的规则，可直接在上方列表中修改`);
      return;
    }
    onChange([{ app_name: name, ascii_mode: newAscii, inline_preedit: newInline }, ...appOptions]);
    setNewAppName('');
    showNotice(`已添加 ${name}，点击顶部「保存并重新部署」生效`);
  };

  const handleToggle = (name: string, field: 'ascii_mode' | 'inline_preedit') => {
    onChange(appOptions.map((a) => (a.app_name === name ? { ...a, [field]: !a[field] } : a)));
  };

  const handleDelete = (name: string) => {
    onChange(appOptions.filter((a) => a.app_name !== name));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '28px' }}>
      {/* 1. 已配置的应用规则（最常用） */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Monitor size={17} color="var(--accent)" />
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              1. 已配置的应用专属规则（{appOptions.length} 个）
            </span>
          </div>
          {appOptions.length > 0 && (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" className="win11-btn" onClick={() => onChange(appOptions.map((a) => ({ ...a, ascii_mode: true })))}>
                全部默认英文
              </button>
              <button type="button" className="win11-btn" onClick={() => onChange(appOptions.map((a) => ({ ...a, ascii_mode: false })))}>
                全部保持中文
              </button>
            </div>
          )}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          按程序 `.exe` 单独控制切入该窗口时是否自动切英文（终端推荐开启）以及是否启用行内预编辑。
        </div>

        {notice && (
          <div style={{ marginBottom: '10px', padding: '8px 12px', borderRadius: '4px', backgroundColor: 'var(--accent-glow)', border: '1px solid var(--border-accent)', fontSize: '12px', color: 'var(--text-main)' }}>
            {notice}
          </div>
        )}

        {appOptions.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-dim)', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', border: '1px solid var(--border)' }}>
            尚未配置应用规则，可在下方添加常用终端或编辑器。
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {appOptions.map((item) => (
              <div
                key={item.app_name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border)',
                }}
              >
                <span className="mono" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                  {item.app_name}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <input type="checkbox" checked={item.ascii_mode} onChange={() => handleToggle(item.app_name, 'ascii_mode')} />
                    默认英文
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <input type="checkbox" checked={item.inline_preedit} onChange={() => handleToggle(item.app_name, 'inline_preedit')} />
                    行内预编辑
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.app_name)}
                    title="移除此规则"
                    style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', padding: '4px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. 添加新规则与快捷点选 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
          2. 添加应用程序规则
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          输入程序名（如 <code className="mono">code.exe</code>）或点击下方常用/运行中程序一键填入。
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '12px' }}>
          <input
            ref={inputRef}
            type="text"
            placeholder="程序进程名，如 windowsterminal.exe"
            value={newAppName}
            onChange={(e) => setNewAppName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            style={{ flex: '1 1 220px', padding: '7px 10px', fontSize: '12.5px', fontFamily: 'Cascadia Mono, Consolas, monospace' }}
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <input type="checkbox" checked={newAscii} onChange={(e) => setNewAscii(e.target.checked)} />
            默认英文
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <input type="checkbox" checked={newInline} onChange={(e) => setNewInline(e.target.checked)} />
            行内预编辑
          </label>
          <button
            type="button"
            className="btn-primary"
            onClick={handleAdd}
            disabled={!newAppName.trim()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', height: '32px', padding: '0 14px', fontSize: '12.5px', cursor: 'pointer' }}
          >
            <Plus size={14} /> 添加规则
          </button>
        </div>

        <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginBottom: '6px' }}>常用程序快捷填入：</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {COMMON_APPS.map((a) => (
            <button
              key={a.name}
              type="button"
              className="win11-btn"
              style={{ height: '26px', padding: '0 10px', fontSize: '11.5px' }}
              onClick={() => {
                setNewAppName(a.name);
                inputRef.current?.focus();
              }}
            >
              {a.label} ({a.name})
            </button>
          ))}
        </div>

        {/* 探测本机运行中的桌面窗口程序（默认收起） */}
        <details style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
          <summary style={{ cursor: 'pointer', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main)', userSelect: 'none' }}>
            从当前正在运行的桌面窗口选择（已探测 {systemApps.length} 个）
          </summary>
          <div style={{ marginTop: '10px' }}>
            <button type="button" className="win11-btn" onClick={refreshRunningApps} disabled={scanningApps} style={{ marginBottom: '8px' }}>
              <RefreshCw size={12} className={scanningApps ? 'spin' : ''} /> 刷新运行中程序
            </button>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
              {systemApps.map((app) => (
                <button
                  key={app.name}
                  type="button"
                  className="win11-btn"
                  style={{ height: '26px', padding: '0 10px', fontSize: '11.5px' }}
                  onClick={() => {
                    setNewAppName(app.name);
                    inputRef.current?.focus();
                    if (app.is_webview2) {
                      showNotice(`提示：${app.name} 基于 WebView2，输入焦点实际在 msedgewebview2.exe 中`);
                    }
                  }}
                >
                  {app.display_name || app.name}
                </button>
              ))}
            </div>
          </div>
        </details>
      </div>
    </div>
  );
};
