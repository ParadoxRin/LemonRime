import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import { EnvironmentStatus, DeployResult } from '../types';
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FolderOpen,
  Cpu,
  Sparkles,
  BookOpen,
  Palette,
  Keyboard,
  History,
} from 'lucide-react';

interface DashboardViewProps {
  env: EnvironmentStatus | null;
  loading: boolean;
  onRefreshEnv: () => void;
  onDeploy: () => void;
  deploying: boolean;
  lastDeployResult: DeployResult | null;
  onNavigate: (tab: string) => void;
  enableGrammar?: boolean;
  activeGrammarModel?: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  env,
  loading,
  onRefreshEnv,
  onDeploy,
  deploying,
  lastDeployResult,
  onNavigate,
  enableGrammar = false,
  activeGrammarModel = '',
}) => {
  const models = env?.available_grammar_models || [];
  const activeModelObj = models.find((m) => m.name === activeGrammarModel) || models[0];

  const quickLinks = [
    { tab: 'keys', icon: Keyboard, title: '中英文与按键', desc: '万象中英切换键、翻页与选词键、状态面板热键' },
    { tab: 'wanxiang_core', icon: Sparkles, title: '词库与特性', desc: 'Octagram 语言模型、万象常用开关、官方词库与模糊音' },
    { tab: 'appearance', icon: Palette, title: '外观与渲染', desc: 'Win11 微软拼音皮肤、字体与真小狼毫实测对比' },
    { tab: 'phrases', icon: BookOpen, title: '自定义短语', desc: '快捷短语管理（自动同步万象 custom_phrase.dict.yaml）' },
    { tab: 'backups', icon: History, title: '本地备份与恢复', desc: '快照 Diff 审查、一键回滚与离线迁移包' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* 1. 当前运行环境概览 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
            1. 运行环境与生效状态
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className="win11-btn" onClick={onRefreshEnv} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              <span>重新检测</span>
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={onDeploy}
              disabled={deploying || !env?.weasel_installed}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '30px', padding: '0 14px', fontSize: '12.5px', cursor: deploying ? 'not-allowed' : 'pointer' }}
            >
              <RefreshCw size={13} className={deploying ? 'spin' : ''} />
              <span>{deploying ? '正在部署...' : '立即重新部署'}</span>
            </button>
          </div>
        </div>

        {lastDeployResult && (
          <div
            style={{
              marginBottom: '12px',
              padding: '8px 12px',
              borderRadius: '4px',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: lastDeployResult.success ? 'var(--diff-add-bg)' : 'var(--diff-rem-bg)',
              color: lastDeployResult.success ? 'var(--diff-add-text)' : 'var(--diff-rem-text)',
            }}
          >
            {lastDeployResult.success ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            <span>{lastDeployResult.message}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
          {/* 小狼毫引擎 */}
          <div style={{ padding: '12px 14px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginBottom: '4px' }}>小狼毫引擎</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: env?.weasel_installed ? 'var(--accent-green)' : 'var(--accent-rose)' }} />
              <span>{env?.weasel_installed ? `Weasel ${env.weasel_version}` : '未检测到安装'}</span>
            </div>
            <div className="mono" style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={env?.weasel_root}>
              {env?.weasel_root || '—'}
            </div>
          </div>

          {/* 当前主方案 */}
          <div style={{ padding: '12px 14px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginBottom: '4px' }}>当前主方案</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
              {env?.active_schema_name || '未识别'}
            </div>
            <div className="mono" style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>
              schema_id: {env?.active_schema_id || '—'}
            </div>
          </div>

          {/* 语言模型 */}
          <div style={{ padding: '12px 14px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--text-dim)', marginBottom: '4px' }}>
              <span>Octagram 语言模型</span>
              <Cpu size={13} />
            </div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: enableGrammar ? 'var(--accent-green)' : 'var(--text-muted)' }}>
              {enableGrammar && activeModelObj ? activeModelObj.filename : enableGrammar ? (activeGrammarModel || '已启用') : '未启用'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>
              {models.length > 0 ? `本地共 ${models.length} 个模型 (${activeModelObj?.size_formatted || ''})` : '未检测到 .gram 文件'}
            </div>
          </div>

          {/* 短语与补丁 */}
          <div style={{ padding: '12px 14px', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginBottom: '4px' }}>短语与补丁</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
              {env?.total_phrases_count ?? 0} 条短语 · {(env?.patch_files_found || []).length} 个补丁
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => env?.rime_user_dir && invoke('open_in_explorer', { path: env.rime_user_dir }).catch(() => {})}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <FolderOpen size={12} /> 打开用户配置文件夹
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. 常用设置快捷入口 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
          2. 快捷功能导航
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="glow-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
