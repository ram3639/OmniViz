/**
 * src/components/admin/ModelHub.tsx
 * ────────────────────────────────
 * Model management panel for OmniViz admins.
 * Shows system info (CPU, RAM), model status (Not Downloaded/Ready/Active),
 * Start/Stop controls, and a Cloud API fallback toggle with API key input.
 * Integrates with the AI sidecar via useAI hook.
 */

import { useState, useCallback } from 'react';
import {
  Cpu,
  HardDrive,
  Play,
  Square,
  RefreshCw,
  Cloud,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAI } from '../../hooks/useAI';

type ModelState = 'not_downloaded' | 'ready' | 'active' | 'starting';

export default function ModelHub() {
  const {
    modelStatus,
    isLoading,
    error,
    clearError,
    startModel,
    stopModel,
    checkStatus,
  } = useAI();

  const [cloudEnabled, setCloudEnabled] = useState(false);
  const [apiKey, setApiKey] = useState('');

  const getModelState = useCallback((): ModelState => {
    if (!modelStatus) return 'not_downloaded';
    if (isLoading) return 'starting';
    if (modelStatus.model_loaded) return 'active';
    if (modelStatus.model_name !== 'None') return 'ready';
    return 'not_downloaded';
  }, [modelStatus, isLoading]);

  const modelState = getModelState();

  const statusConfig: Record<
    ModelState,
    { label: string; color: string; icon: React.ReactNode }
  > = {
    not_downloaded: {
      label: 'No Model Found',
      color: 'var(--text-tertiary)',
      icon: <AlertCircle size={18} />,
    },
    ready: {
      label: 'Ready to Start',
      color: 'var(--accent-warning)',
      icon: <HardDrive size={18} />,
    },
    active: {
      label: 'Running',
      color: 'var(--accent-success)',
      icon: <CheckCircle2 size={18} />,
    },
    starting: {
      label: 'Starting...',
      color: 'var(--accent-primary)',
      icon: <RefreshCw size={18} />,
    },
  };

  const current = statusConfig[modelState];

  return (
    <div style={{ padding: '24px', maxWidth: '600px' }}>
      <h2
        style={{
          fontSize: '1.2rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <Cpu size={22} /> Model Hub
      </h2>

      {/* Status Card */}
      <div
        style={{
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-primary)',
          padding: '20px',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}
        >
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
          >
            <span style={{ color: current.color }}>{current.icon}</span>
            <div>
              <div
                style={{
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  fontSize: '0.95rem',
                }}
              >
                {modelStatus?.model_name ?? 'No model'}
              </div>
              <div style={{ color: current.color, fontSize: '0.8rem' }}>
                {current.label}
              </div>
            </div>
          </div>

          <button
            onClick={() => checkStatus()}
            style={{
              padding: '6px',
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
            title="Refresh status"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Model details */}
        {modelStatus && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              padding: '12px',
              background: 'var(--bg-primary)',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '16px',
            }}
          >
            <div>
              <span
                style={{
                  color: 'var(--text-tertiary)',
                  fontSize: '0.75rem',
                }}
              >
                Context Size
              </span>
              <div
                style={{
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                {modelStatus.ctx_size} tokens
              </div>
            </div>
            <div>
              <span
                style={{
                  color: 'var(--text-tertiary)',
                  fontSize: '0.75rem',
                }}
              >
                Threads
              </span>
              <div
                style={{
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                {modelStatus.threads}
              </div>
            </div>
            {modelStatus.port && (
              <div>
                <span
                  style={{
                    color: 'var(--text-tertiary)',
                    fontSize: '0.75rem',
                  }}
                >
                  Port
                </span>
                <div
                  style={{
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                  }}
                >
                  {modelStatus.port}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Start/Stop buttons */}
        <div style={{ display: 'flex', gap: '10px' }}>
          {modelState !== 'active' ? (
            <button
              onClick={() => startModel()}
              disabled={isLoading || modelState === 'not_downloaded'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 20px',
                borderRadius: 'var(--radius-sm)',
                background:
                  modelState === 'not_downloaded'
                    ? 'var(--bg-tertiary)'
                    : 'var(--accent-success)',
                color:
                  modelState === 'not_downloaded'
                    ? 'var(--text-tertiary)'
                    : '#fff',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Play size={16} /> Start Model
            </button>
          ) : (
            <button
              onClick={() => stopModel()}
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 20px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(248, 113, 113, 0.1)',
                color: 'var(--accent-error)',
                border: '1px solid var(--accent-error)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Square size={16} /> Stop Model
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(248, 113, 113, 0.08)',
            border: '1px solid var(--accent-error)',
            color: 'var(--accent-error)',
            fontSize: '0.85rem',
            marginBottom: '20px',
          }}
        >
          {error}
          <button
            onClick={clearError}
            style={{
              marginLeft: '10px',
              background: 'none',
              border: 'none',
              color: 'var(--accent-error)',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Instructions for no model */}
      {modelState === 'not_downloaded' && (
        <div
          style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-primary)',
            padding: '20px',
            marginBottom: '20px',
          }}
        >
          <h3
            style={{
              color: 'var(--text-primary)',
              fontSize: '0.95rem',
              fontWeight: 600,
              marginBottom: '10px',
            }}
          >
            📥 How to add a model
          </h3>
          <ol
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.85rem',
              lineHeight: 1.7,
              paddingLeft: '20px',
              margin: 0,
            }}
          >
            <li>
              Download a GGUF model (recommended:
              Qwen2.5-3B-Instruct-Q4_K_M.gguf)
            </li>
            <li>Place it in the app data models folder</li>
            <li>Click &quot;Start Model&quot; above</li>
            <li>Wait 30-60 seconds for the model to load</li>
          </ol>
        </div>
      )}

      {/* Cloud API Fallback */}
      <div
        style={{
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-primary)',
          padding: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: cloudEnabled ? '14px' : '0',
          }}
        >
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
          >
            <Cloud size={18} color="var(--text-secondary)" />
            <div>
              <div
                style={{
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                }}
              >
                Cloud API Fallback
              </div>
              <div
                style={{
                  color: 'var(--text-tertiary)',
                  fontSize: '0.78rem',
                }}
              >
                Use a remote API when local model is unavailable
              </div>
            </div>
          </div>

          <label
            style={{
              position: 'relative',
              display: 'inline-block',
              width: '44px',
              height: '24px',
            }}
          >
            <input
              type="checkbox"
              checked={cloudEnabled}
              onChange={(e) => setCloudEnabled(e.target.checked)}
              style={{ opacity: 0, width: 0, height: 0 }}
            />
            <span
              style={{
                position: 'absolute',
                cursor: 'pointer',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: '12px',
                background: cloudEnabled
                  ? 'var(--accent-primary)'
                  : 'var(--bg-tertiary)',
                transition: 'background 0.2s',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  height: '18px',
                  width: '18px',
                  left: cloudEnabled ? '23px' : '3px',
                  bottom: '3px',
                  borderRadius: '50%',
                  background: '#fff',
                  transition: 'left 0.2s',
                }}
              />
            </span>
          </label>
        </div>

        {cloudEnabled && (
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
              }}
            >
              API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your API key..."
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
