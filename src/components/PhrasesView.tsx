import React, { useState, useEffect } from 'react';
import { CustomPhraseItem, PhraseFileInfo } from '../types';
import { Plus, Trash2, Search, Save, X, FolderOpen, ExternalLink, RefreshCw, FileText } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';

interface PhrasesViewProps {
  phrases: CustomPhraseItem[];
  currentFileName?: string;
  onPhrasesChange?: (items: CustomPhraseItem[]) => void;
  onSavePhrases: (items: CustomPhraseItem[], fileName?: string) => Promise<void> | void;
  onSaveAndDeploy?: () => void;
  saving: boolean;
  deploying?: boolean;
  userDir?: string;
  activeSchemaId?: string;
  activeSchemaName?: string;
  recommendedFile?: string;
  isDoublePinyin?: boolean;
}

export const PhrasesView: React.FC<PhrasesViewProps> = ({
  phrases: initialPhrases,
  currentFileName = 'custom_phrase.txt',
  onPhrasesChange,
  onSavePhrases,
  onSaveAndDeploy,
  saving,
  deploying = false,
  userDir,
  activeSchemaId,
  activeSchemaName,
  recommendedFile = 'custom_phrase.txt',
  isDoublePinyin = false,
}) => {
  const [items, setItems] = useState<CustomPhraseItem[]>(initialPhrases);
  const [selectedFile, setSelectedFile] = useState<string>(currentFileName || recommendedFile);
  const [phraseFiles, setPhraseFiles] = useState<PhraseFileInfo[]>([]);
  const [fileLoading, setFileLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [newText, setNewText] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newWeight, setNewWeight] = useState<string>('1');

  useEffect(() => {
    setItems(initialPhrases);
  }, [initialPhrases]);

  useEffect(() => {
    if (currentFileName) setSelectedFile(currentFileName);
  }, [currentFileName]);

  const refreshFileStatuses = async () => {
    if (!userDir) return;
    try {
      const stats = await invoke<PhraseFileInfo[]>('get_phrase_files_status', {
        userDir,
        schemaId: activeSchemaId || null,
      });
      setPhraseFiles(stats);
    } catch (e) {
      console.warn('获取短语文件状态失败', e);
    }
  };

  useEffect(() => {
    refreshFileStatuses();
  }, [userDir, activeSchemaId, selectedFile]);

  const handleSwitchFile = async (targetFile: string) => {
    if (targetFile === selectedFile || !userDir) return;
    setFileLoading(true);
    try {
      const [newItems, , resolvedFile] = await invoke<[CustomPhraseItem[], string[], string]>('get_custom_phrases', {
        userDir,
        fileName: targetFile,
        schemaId: activeSchemaId || null,
      });
      setSelectedFile(resolvedFile);
      setItems(newItems);
      onPhrasesChange?.(newItems);
    } catch (err) {
      console.error('切换短语文件失败:', err);
    } finally {
      setFileLoading(false);
    }
  };

  const updateItems = (next: CustomPhraseItem[]) => {
    setItems(next);
    onPhrasesChange?.(next);
  };

  const handleAdd = () => {
    const t = newText.trim();
    const c = newCode.trim();
    if (!t || !c) return;
    const w = newWeight.trim() ? parseInt(newWeight.trim(), 10) : undefined;
    const next: CustomPhraseItem[] = [
      { id: `phrase_${Date.now()}`, text: t, code: c, weight: Number.isNaN(w as number) ? undefined : w },
      ...items,
    ];
    updateItems(next);
    setNewText('');
    setNewCode('');
    setNewWeight('1');
  };

  const handleRemove = (id: string) => {
    updateItems(items.filter((i) => i.id !== id));
  };

  const handleEditCell = (id: string, field: 'text' | 'code' | 'weight', val: string) => {
    updateItems(
      items.map((item) => {
        if (item.id !== id) return item;
        if (field === 'weight') {
          const parsed = val.trim() ? parseInt(val.trim(), 10) : undefined;
          return { ...item, weight: Number.isNaN(parsed as number) ? undefined : parsed };
        }
        return { ...item, [field]: val };
      })
    );
  };

  const handleSaveCurrent = async () => {
    await onSavePhrases(items, selectedFile);
    await refreshFileStatuses();
  };

  const filtered = searchInput.trim()
    ? items.filter(
        (i) =>
          i.text.toLowerCase().includes(searchInput.trim().toLowerCase()) ||
          i.code.toLowerCase().includes(searchInput.trim().toLowerCase())
      )
    : items;

  const isWanxiang = (activeSchemaId || '').toLowerCase().includes('wanxiang');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '28px' }}>
      {/* 1. 短语词库与快速新增 */}
      <div className="glass-panel" style={{ padding: '20px', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={17} color="var(--accent)" />
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              1. 自定义快捷短语（共 {items.length} 条）
            </span>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {userDir && (
              <>
                <button
                  type="button"
                  className="win11-btn"
                  onClick={() => invoke('open_in_explorer', { path: `${userDir}\\${isWanxiang ? 'custom_phrase.dict.yaml' : selectedFile}` }).catch(() => {})}
                >
                  <FolderOpen size={13} /> 定位文件
                </button>
                <button
                  type="button"
                  className="win11-btn"
                  onClick={() => invoke('open_file_in_editor', { path: `${userDir}\\${isWanxiang ? 'custom_phrase.dict.yaml' : selectedFile}` }).catch(() => {})}
                >
                  <ExternalLink size={13} /> 外部编辑
                </button>
              </>
            )}
            <button type="button" className="win11-btn" onClick={handleSaveCurrent} disabled={saving || deploying}>
              <Save size={13} /> {saving ? '保存中...' : '仅保存短语'}
            </button>
            {onSaveAndDeploy && (
              <button
                type="button"
                className="btn-primary"
                disabled={saving || deploying}
                onClick={async () => {
                  await handleSaveCurrent();
                  onSaveAndDeploy();
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '30px', padding: '0 14px', fontSize: '12.5px', cursor: 'pointer' }}
              >
                <RefreshCw size={13} className={deploying ? 'spin' : ''} />
                <span>保存并部署</span>
              </button>
            )}
          </div>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
          打简码直接置顶上屏{isWanxiang ? '，保存时自动同步至 custom_phrase.dict.yaml' : ''}。
        </div>

        {/* 紧凑添加栏 */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 80px auto', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
          <input
            type="text"
            placeholder="短语内容（如：example@gmail.com）"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            style={{ padding: '7px 10px', fontSize: '12.5px' }}
          />
          <input
            type="text"
            placeholder="触发编码（如：yx）"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            style={{ padding: '7px 10px', fontSize: '12.5px', fontFamily: 'Cascadia Mono, Consolas, monospace' }}
          />
          <input
            type="number"
            placeholder="权重"
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            style={{ padding: '7px 8px', fontSize: '12.5px', textAlign: 'center' }}
          />
          <button
            type="button"
            className="btn-primary"
            onClick={handleAdd}
            disabled={!newText.trim() || !newCode.trim()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', height: '32px', padding: '0 14px', fontSize: '12.5px', cursor: 'pointer' }}
          >
            <Plus size={14} /> 添加
          </button>
        </div>

        {/* 搜索过滤 */}
        <div style={{ position: 'relative', marginBottom: '10px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
          <input
            type="text"
            placeholder="按短语内容或编码实时筛选..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{ width: '100%', padding: '7px 30px 7px 32px', fontSize: '12.5px' }}
          />
          {searchInput && (
            <X
              size={14}
              onClick={() => setSearchInput('')}
              style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)', cursor: 'pointer' }}
            />
          )}
        </div>

        {/* 短语表格 */}
        <div style={{ maxHeight: '420px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                <th style={{ padding: '8px 10px', fontWeight: 600 }}>短语内容</th>
                <th style={{ padding: '8px 10px', fontWeight: 600, width: '180px' }}>触发编码</th>
                <th style={{ padding: '8px 10px', fontWeight: 600, width: '90px' }}>权重</th>
                <th style={{ padding: '8px 10px', fontWeight: 600, width: '60px', textAlign: 'center' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {fileLoading ? (
                <tr>
                  <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-dim)' }}>正在加载短语...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-dim)' }}>
                    {searchInput ? '没有匹配的短语' : '暂无自定义短语，可在上方输入内容与编码后点击「添加」'}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '6px 10px' }}>
                      <input
                        type="text"
                        value={item.text}
                        onChange={(e) => handleEditCell(item.id, 'text', e.target.value)}
                        style={{ width: '100%', padding: '4px 8px', fontSize: '12.5px' }}
                      />
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      <input
                        type="text"
                        value={item.code}
                        onChange={(e) => handleEditCell(item.id, 'code', e.target.value)}
                        style={{ width: '100%', padding: '4px 8px', fontSize: '12.5px', fontFamily: 'Cascadia Mono, Consolas, monospace' }}
                      />
                    </td>
                    <td style={{ padding: '6px 10px' }}>
                      <input
                        type="number"
                        value={item.weight ?? ''}
                        onChange={(e) => handleEditCell(item.id, 'weight', e.target.value)}
                        style={{ width: '100%', padding: '4px 6px', fontSize: '12.5px', textAlign: 'center' }}
                      />
                    </td>
                    <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        title="删除此短语"
                        style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', padding: '4px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. 低频：全拼 / 双拼短语文件切换（默认收起） */}
      <details className="glass-panel" style={{ padding: '16px 20px', borderRadius: '8px' }}>
        <summary style={{ cursor: 'pointer', fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', userSelect: 'none' }}>
          2. 切换短语文件（当前：{selectedFile} · {activeSchemaName || (isDoublePinyin ? '双拼' : '全拼')}）
        </summary>
        <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
          {(phraseFiles.length > 0 ? phraseFiles : [
            { file_name: 'custom_phrase.txt', exists: true, phrase_count: items.length, is_recommended: !isDoublePinyin, description: '全拼自定义短语（万象会自动同步 custom_phrase.dict.yaml）' },
            { file_name: 'custom_phrase_double.txt', exists: false, phrase_count: 0, is_recommended: isDoublePinyin, description: '双拼专用自定义短语' },
          ]).map((pf) => {
            const active = pf.file_name === selectedFile;
            return (
              <button
                key={pf.file_name}
                type="button"
                onClick={() => handleSwitchFile(pf.file_name)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: active ? 'var(--accent-glow)' : 'var(--bg-tertiary)',
                  border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span className="mono" style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-main)' }}>{pf.file_name}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{pf.phrase_count} 条{pf.is_recommended ? ' · 推荐' : ''}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-dim)', marginTop: '4px' }}>{pf.description}</div>
              </button>
            );
          })}
        </div>
      </details>
    </div>
  );
};
