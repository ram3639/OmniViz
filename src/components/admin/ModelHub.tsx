/**
 * src/components/admin/ModelHub.tsx
 * ────────────────────────────────
 * Centered Offline System AI Model Manager:
 *   - Displays Required Model checklist & indicates when an existing local model suffices
 *   - Supports running multiple concurrent models on distinct TCP ports (Start Additional / Stop individual / Stop All)
 *   - Supports downloading GGUF models with live progress + Cancel Download
 *   - Supports deleting any installed model (both OmniViz GGUF downloads and Ollama models)
 */

import { useState, useCallback, useEffect } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  Play,
  RefreshCw,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import { listen } from '@tauri-apps/api/event';
import { useAI } from '../../hooks/useAI';
import { aiApi } from '../../lib/tauriApi';

interface RecommendedModel {
  id: string;
  name: string;
  filename: string;
  size_label: string;
  required?: boolean;
  required_role?: string;
  compat_badge?: string;
  description: string;
  download_url: string;
}

interface InstalledModel {
  filename: string;
  display_name?: string;
  size_bytes: number;
  path: string;
  source?: string;
  managed?: boolean;
}

export default function ModelHub() {
  const {
    modelStatus,
    isLoading,
    error,
    clearError,
    stopModel,
    checkStatus,
  } = useAI();

  const [catalog, setCatalog] = useState<RecommendedModel[]>([]);
  const [installed, setInstalled] = useState<InstalledModel[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [installingFile, setInstallingFile] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState<number>(0);
  const [localError, setLocalError] = useState<string | null>(null);

  const refreshModels = useCallback(async () => {
    try {
      const [rec, inst] = await Promise.all([
        aiApi.getRecommendedModels() as Promise<RecommendedModel[]>,
        aiApi.listInstalledModels() as Promise<InstalledModel[]>,
      ]);
      setCatalog(rec);
      setInstalled(inst);
      if (inst.length > 0 && !inst.some((m) => m.filename === selectedFile)) {
        setSelectedFile(inst[0].filename);
      } else if (inst.length === 0) {
        setSelectedFile('');
      }
    } catch {
      // Ignore outside Tauri runtime
    }
  }, [selectedFile]);

  useEffect(() => {
    refreshModels();
    checkStatus();
    let unlisten: (() => void) | undefined;
    listen<{ filename: string; percent: number }>('model-download-progress', (ev) => {
      setInstallingFile(ev.payload.filename);
      setDownloadPct(ev.payload.percent);
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});
    return () => {
      unlisten?.();
    };
  }, [refreshModels, checkStatus]);

  const handleInstall = async (model: RecommendedModel) => {
    setLocalError(null);
    setInstallingFile(model.filename);
    setDownloadPct(0);
    try {
      await aiApi.installModelFromCatalog(model.filename, model.download_url);
      await refreshModels();
      setSelectedFile(model.filename);
    } catch (err) {
      setLocalError(String(err));
    } finally {
      setInstallingFile(null);
    }
  };

  const handleCancelDownload = async () => {
    try {
      await aiApi.cancelModelDownload();
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (filename: string) => {
    if (!confirm(`Delete model "${filename}" from this device?`)) return;
    setLocalError(null);
    try {
      await aiApi.deleteInstalledModel(filename);
      await checkStatus();
      await refreshModels();
    } catch (err) {
      setLocalError(String(err));
    }
  };

  const handleStartSelected = async (fname?: string) => {
    setLocalError(null);
    try {
      await aiApi.start(fname || selectedFile || undefined);
      await checkStatus();
    } catch (err) {
      setLocalError(String(err));
    }
  };

  const formatBytes = (b: number) => `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  const isRunning = Boolean(modelStatus?.model_loaded);
  const activeModels = modelStatus?.active_models ?? [];
  const modelsDir = (modelStatus as { models_dir?: string } | null)?.models_dir;

  const tutorCandidate =
    installed.find((m) => !m.filename.toLowerCase().includes('coder') && m.size_bytes >= 200 * 1024 * 1024) ??
    installed.find((m) => m.size_bytes >= 900 * 1024 * 1024);
  const coderCandidate =
    installed.find((m) => m.filename.toLowerCase().includes('coder')) ??
    installed.find((m) => m.size_bytes >= 900 * 1024 * 1024);

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px 20px' }}>
      <div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Cpu size={20} /> Offline AI Models
        </h2>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Once downloaded, every model runs 100% offline with zero internet required. Multiple models bind to separate ports automatically.
        </div>
        {modelsDir && (
          <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)', marginTop: '3px' }}>
            Folder: {modelsDir} (plus auto-detected Downloads &amp; Ollama models)
          </div>
        )}
      </div>

      {/* Required Models Checklist with Local Model Sufficiency */}
      <div
        style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-primary)',
          borderLeft: '4px solid var(--accent-primary)',
          borderRadius: 'var(--radius-md)',
          padding: '12px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '10px',
        }}
      >
        <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
          <strong>Required #1 — Tutor &amp; Quiz:</strong>{' '}
          <span style={{ color: tutorCandidate ? 'var(--accent-success)' : 'var(--text-secondary)', fontWeight: 700 }}>
            {tutorCandidate
              ? `Local model sufficient for this (${tutorCandidate.display_name || tutorCandidate.filename})`
              : 'Install Qwen 2.5 1.5B (below)'}
          </span>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
          <strong>Required #2 — Code Lab Verification:</strong>{' '}
          <span style={{ color: coderCandidate ? 'var(--accent-success)' : 'var(--text-secondary)', fontWeight: 700 }}>
            {coderCandidate
              ? `Local model sufficient for this (${coderCandidate.display_name || coderCandidate.filename})`
              : 'Install Qwen 2.5 Coder 1.5B (below)'}
          </span>
        </div>
      </div>

      {/* Active Download Banner */}
      {installingFile && (
        <div
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--accent-primary)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Downloading {installingFile} ({downloadPct}%)
            </span>
            <button
              type="button"
              onClick={handleCancelDownload}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--accent-primary)',
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <XCircle size={13} /> Stop Download
            </button>
          </div>
          <div style={{ height: '7px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ width: `${downloadPct}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.2s' }} />
          </div>
        </div>
      )}

      {/* Active Runtime Status & Concurrent Instances */}
      <div
        style={{
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-primary)',
          padding: '18px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isRunning ? <CheckCircle2 size={18} color="var(--accent-success)" /> : <HardDrive size={18} color="var(--text-secondary)" />}
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                {isRunning
                  ? `${activeModels.length || 1} Active Model(s) Running Offline`
                  : installed.length > 0
                  ? `${installed.length} model(s) ready on this system`
                  : 'No model installed yet'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {isRunning
                  ? `Primary port ${modelStatus?.port} · Start additional models to bind separate ports`
                  : 'Select any installed model and click Start'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              checkStatus();
              refreshModels();
            }}
            style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-sm)', padding: '6px 10px', color: 'var(--text-primary)', cursor: 'pointer' }}
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {installed.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={selectedFile}
              onChange={(e) => setSelectedFile(e.target.value)}
              style={{
                flex: 1,
                minWidth: '200px',
                padding: '8px 12px',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.84rem',
              }}
            >
              {installed.map((m) => (
                <option key={m.path} value={m.filename}>
                  {m.display_name || m.filename} ({formatBytes(m.size_bytes)})
                </option>
              ))}
            </select>

            {!isRunning ? (
              <button
                type="button"
                onClick={() => handleStartSelected()}
                disabled={isLoading || !selectedFile}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-primary)',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Play size={15} /> Start
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleStartSelected()}
                  disabled={isLoading || !selectedFile}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-primary)',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Play size={14} /> Start Additional
                </button>
                <button
                  type="button"
                  onClick={() => stopModel()}
                  disabled={isLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-tertiary)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--accent-primary)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Square size={14} /> Stop All
                </button>
              </>
            )}

            {selectedFile && (
              <button
                type="button"
                onClick={() => handleDelete(selectedFile)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-primary)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                title="Delete selected model"
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
          </div>
        )}

        {activeModels.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-primary)' }}>
            {activeModels.map((inst) => (
              <div
                key={`${inst.display_name}-${inst.port}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  fontSize: '0.8rem',
                }}
              >
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {inst.display_name}{' '}
                  <span style={{ color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>· Port {inst.port}</span>
                </span>
                <button
                  type="button"
                  onClick={() => stopModel(inst.display_name)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--accent-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Stop
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {(error || localError) && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-secondary)',
            borderLeft: '3px solid var(--accent-primary)',
            border: '1px solid var(--border-primary)',
            color: 'var(--text-primary)',
            fontSize: '0.84rem',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>{localError || error}</span>
          <button
            type="button"
            onClick={() => {
              clearError();
              setLocalError(null);
            }}
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Built-In App Model Catalog */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h3 style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Built-In Offline Model Catalog
        </h3>
        {catalog.map((item) => {
          const isInstalled = installed.some(
            (i) => i.filename.toLowerCase() === item.filename.toLowerCase()
          );
          const isThisDownloading = installingFile === item.filename;
          return (
            <div
              key={item.id}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-primary)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    {item.name}
                  </span>
                  {item.compat_badge && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 'var(--radius-full)',
                        background: item.required ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                        border: item.required ? '1px solid var(--accent-primary)' : '1px solid var(--border-primary)',
                        color: item.required ? '#ffffff' : 'var(--text-secondary)',
                      }}
                    >
                      {item.compat_badge}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                  {item.size_label} · {item.description}
                </div>
              </div>

              {isInstalled ? (
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => handleStartSelected(item.filename)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--accent-success)',
                      color: 'var(--text-primary)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <CheckCircle2 size={14} color="var(--accent-success)" /> Start
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.filename)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '7px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                    title="Delete model"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ) : isThisDownloading ? (
                <button
                  type="button"
                  onClick={handleCancelDownload}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--accent-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <XCircle size={14} /> Stop ({downloadPct}%)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleInstall(item)}
                  disabled={Boolean(installingFile)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-primary)',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: installingFile ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Download size={14} /> Install
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
