/**
 * src/components/studio/MakeItVisualBtn.tsx
 * ─────────────────────────────────────────
 * Sparkle button that calls the AI to inject OmniViz viz SDK calls
 * into the user's code. Shows a diff preview and Accept/Reject buttons.
 * Integrates with the useAI hook for injectViz.
 */

import { useState, useCallback } from 'react';
import { Sparkles, Check, X, Loader2 } from 'lucide-react';
import { useAI } from '../../hooks/useAI';

interface MakeItVisualBtnProps {
  sourceCode: string;
  language: string;
  onAccept: (newCode: string) => void;
}

export default function MakeItVisualBtn({
  sourceCode,
  language,
  onAccept,
}: MakeItVisualBtnProps) {
  const { injectViz, isLoading, modelStatus } = useAI();
  const [preview, setPreview] = useState<string | null>(null);

  const handleInject = useCallback(async () => {
    if (!sourceCode.trim()) return;
    try {
      const result = await injectViz(sourceCode, language);
      setPreview(result);
    } catch {
      // Error handled by hook
    }
  }, [sourceCode, language, injectViz]);

  const handleAccept = useCallback(() => {
    if (preview) {
      onAccept(preview);
      setPreview(null);
    }
  }, [preview, onAccept]);

  const handleReject = useCallback(() => {
    setPreview(null);
  }, []);

  // Show diff preview modal
  if (preview) {
    return (
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1000,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-primary)',
            maxWidth: '700px',
            width: '100%',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--border-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Sparkles size={16} style={{ color: 'var(--accent-primary)' }} /> Instrumented Code Preview
            </h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleAccept}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-success)',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <Check size={14} /> Accept
              </button>
              <button
                onClick={handleReject}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--accent-primary)',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <X size={14} /> Reject
              </button>
            </div>
          </div>
          {/* Code preview */}
          <pre
            style={{
              flex: 1,
              overflow: 'auto',
              padding: '16px 20px',
              margin: 0,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.82rem',
              color: 'var(--text-primary)',
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
            }}
          >
            {preview}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={handleInject}
      disabled={
        isLoading ||
        !sourceCode.trim() ||
        (modelStatus !== null && !modelStatus.model_loaded)
      }
      title={
        modelStatus && !modelStatus.model_loaded
          ? 'Start AI model first'
          : 'AI: Add visualization calls to your code'
      }
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '5px',
        padding: '6px 14px',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--accent-primary)',
        color: '#ffffff',
        border: 'none',
        fontWeight: 600,
        fontSize: '0.82rem',
        cursor:
          isLoading || !sourceCode.trim() ? 'not-allowed' : 'pointer',
        opacity: isLoading || !sourceCode.trim() ? 0.5 : 1,
      }}
    >
      {isLoading ? <Loader2 size={14} /> : <Sparkles size={14} />}
      Make It Visual
    </button>
  );
}
