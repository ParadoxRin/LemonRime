import React, { useEffect, useState } from 'react';
import { AlertTriangle, Info, Trash2 } from 'lucide-react';

export interface FluentDialogRequest {
  mode: 'alert' | 'confirm';
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'accent' | 'warning' | 'danger';
  resolve: (result: boolean) => void;
}

type DialogListener = (req: FluentDialogRequest) => void;
let activeListener: DialogListener | null = null;
const pendingQueue: FluentDialogRequest[] = [];

function enqueueDialog(req: FluentDialogRequest) {
  if (activeListener) {
    activeListener(req);
  } else {
    pendingQueue.push(req);
  }
}

export function fluentConfirm(options: {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'accent' | 'warning' | 'danger';
}): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    enqueueDialog({
      mode: 'confirm',
      title: options.title,
      message: options.message,
      confirmText: options.confirmText ?? '确定',
      cancelText: options.cancelText ?? '取消',
      tone: options.tone ?? 'accent',
      resolve,
    });
  });
}

export function fluentAlert(options: {
  title: string;
  message: string;
  okText?: string;
  tone?: 'accent' | 'warning' | 'danger';
}): Promise<void> {
  return new Promise<void>((resolve) => {
    enqueueDialog({
      mode: 'alert',
      title: options.title,
      message: options.message,
      confirmText: options.okText ?? '知道了',
      tone: options.tone ?? 'accent',
      resolve: () => resolve(),
    });
  });
}

export const FluentDialogHost: React.FC = () => {
  const [queue, setQueue] = useState<FluentDialogRequest[]>([]);

  useEffect(() => {
    if (pendingQueue.length > 0) {
      setQueue((prev) => [...prev, ...pendingQueue.splice(0, pendingQueue.length)]);
    }
    const listener: DialogListener = (req) => {
      setQueue((prev) => [...prev, req]);
    };
    activeListener = listener;
    return () => {
      if (activeListener === listener) {
        activeListener = null;
      }
    };
  }, []);

  const current = queue[0] || null;

  const closeCurrent = (result: boolean) => {
    if (!current) return;
    setQueue((prev) => prev.slice(1));
    current.resolve(result);
  };

  useEffect(() => {
    if (!current) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCurrent(current.mode === 'alert');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current]);

  if (!current) return null;

  const tone = current.tone || 'accent';
  const iconBg =
    tone === 'danger'
      ? 'rgba(239, 68, 68, 0.14)'
      : tone === 'warning'
        ? 'rgba(245, 158, 11, 0.16)'
        : 'var(--accent-glow)';
  const iconColor =
    tone === 'danger'
      ? '#ef4444'
      : tone === 'warning'
        ? '#d97706'
        : 'var(--accent)';
  const primaryBg =
    tone === 'danger'
      ? '#dc2626'
      : tone === 'warning'
        ? '#d97706'
        : 'var(--accent)';
  const primaryFg = tone === 'accent' ? 'var(--accent-text)' : '#ffffff';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={() => closeCurrent(current.mode === 'alert')}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: '10px',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.32)',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '18px 20px 14px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              backgroundColor: iconBg,
              color: iconColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '1px',
            }}
          >
            {tone === 'danger' ? (
              <Trash2 size={17} />
            ) : tone === 'warning' ? (
              <AlertTriangle size={17} />
            ) : (
              <Info size={17} />
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
              {current.title}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                lineHeight: 1.65,
                color: 'var(--text-muted)',
                whiteSpace: 'pre-line',
                wordBreak: 'break-word',
              }}
            >
              {current.message}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '12px 20px',
            backgroundColor: 'var(--bg-tertiary)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
          }}
        >
          {current.mode === 'confirm' && (
            <button
              type="button"
              onClick={() => closeCurrent(false)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12.5px',
                fontWeight: 500,
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-main)',
                border: '1px solid var(--border)',
                cursor: 'pointer',
              }}
            >
              {current.cancelText || '取消'}
            </button>
          )}
          <button
            type="button"
            onClick={() => closeCurrent(true)}
            style={{
              padding: '6px 16px',
              borderRadius: '6px',
              fontSize: '12.5px',
              fontWeight: 600,
              backgroundColor: primaryBg,
              color: primaryFg,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {current.confirmText || '确定'}
          </button>
        </div>
      </div>
    </div>
  );
};
