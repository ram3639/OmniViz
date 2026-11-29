/**
 * src/components/admin/AdminPanel.tsx
 * ───────────────────────────────────
 * Admin panel with tabs: User Management, Configuration, Model Hub,
 * System Info, and Database tools (backup/factory reset).
 * Only accessible by admin role (guarded by AuthGuard in routing).
 */

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Settings,
  Database,
  Info,
  Shield,
  UserX,
  UserCheck,
  KeyRound,
  RefreshCw,
  Download,
  AlertTriangle,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import ModelHub from './ModelHub';

type TabId = 'users' | 'config' | 'model' | 'system' | 'database';

interface UserRecord {
  id: string;
  reg_no: string | null;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  is_demo: boolean;
}

interface ConfigRecord {
  key: string;
  value: string;
}

interface SystemInfo {
  os: string;
  arch: string;
  cpu_threads: number;
  app_version: string;
}

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'users', label: 'Users', icon: <Users size={16} /> },
  { id: 'config', label: 'Config', icon: <Settings size={16} /> },
  { id: 'model', label: 'Model Hub', icon: <Shield size={16} /> },
  { id: 'system', label: 'System', icon: <Info size={16} /> },
  { id: 'database', label: 'Database', icon: <Database size={16} /> },
];

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<TabId>('users');
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [configs, setConfigs] = useState<ConfigRecord[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState<{
    userId: string;
    value: string;
  } | null>(null);

  /** Load users */
  const loadUsers = useCallback(async () => {
    try {
      const result = await invoke<UserRecord[]>('list_users');
      setUsers(result);
    } catch (err) {
      setError(String(err));
    }
  }, []);

  /** Load configs */
  const loadConfigs = useCallback(async () => {
    try {
      const result = await invoke<ConfigRecord[]>('get_all_config');
      setConfigs(result);
    } catch (err) {
      setError(String(err));
    }
  }, []);

  /** Load system info */
  const loadSystemInfo = useCallback(async () => {
    try {
      const result = await invoke<SystemInfo>('get_system_info');
      setSystemInfo(result);
    } catch (err) {
      setError(String(err));
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'config') loadConfigs();
    if (activeTab === 'system') loadSystemInfo();
  }, [activeTab, loadUsers, loadConfigs, loadSystemInfo]);

  /** Toggle user active status */
  const handleToggleActive = useCallback(
    async (userId: string, active: boolean) => {
      try {
        await invoke('toggle_user_active', { userId, active });
        loadUsers();
      } catch (err) {
        setError(String(err));
      }
    },
    [loadUsers],
  );

  /** Reset user password */
  const handleResetPassword = useCallback(async () => {
    if (!resetPassword || !resetPassword.value) return;
    try {
      await invoke('reset_user_password', {
        userId: resetPassword.userId,
        newPassword: resetPassword.value,
      });
      setResetPassword(null);
      setError(null);
    } catch (err) {
      setError(String(err));
    }
  }, [resetPassword]);

  /** Factory reset */
  const handleFactoryReset = useCallback(async () => {
    if (!confirm('⚠️ This will delete ALL user data (except the admin account). Continue?')) return;
    try {
      await invoke('factory_reset');
      loadUsers();
    } catch (err) {
      setError(String(err));
    }
  }, [loadUsers]);

  return (
    <div style={{ padding: '24px' }}>
      <h1
        style={{
          fontSize: '1.3rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <Shield size={22} /> Admin Panel
      </h1>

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
            marginBottom: '16px',
          }}
        >
          {error}
          <button
            onClick={() => setError(null)}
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

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '4px',
          marginBottom: '20px',
          borderBottom: '1px solid var(--border-primary)',
          paddingBottom: '0',
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
              border: 'none',
              background:
                activeTab === tab.id
                  ? 'var(--bg-secondary)'
                  : 'transparent',
              color:
                activeTab === tab.id
                  ? 'var(--accent-primary)'
                  : 'var(--text-secondary)',
              fontWeight: activeTab === tab.id ? 600 : 400,
              fontSize: '0.85rem',
              cursor: 'pointer',
              borderBottom:
                activeTab === tab.id
                  ? '2px solid var(--accent-primary)'
                  : '2px solid transparent',
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'users' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
            }}
          >
            <h3
              style={{
                color: 'var(--text-primary)',
                fontSize: '1rem',
                fontWeight: 600,
              }}
            >
              User Management ({users.length})
            </h3>
            <button
              onClick={loadUsers}
              style={{
                padding: '4px 10px',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} />
            </button>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            {users.map((u) => (
              <div
                key={u.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-primary)',
                }}
              >
                <div>
                  <div
                    style={{
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      fontSize: '0.9rem',
                    }}
                  >
                    {u.full_name}
                    {u.is_demo && (
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '0.7rem',
                          color: 'var(--accent-warning)',
                          background: 'rgba(251, 191, 36, 0.1)',
                          padding: '1px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        DEMO
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      color: 'var(--text-tertiary)',
                      fontSize: '0.78rem',
                    }}
                  >
                    {u.email} · {u.role}
                    {!u.is_active && ' · DEACTIVATED'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() =>
                      handleToggleActive(u.id, !u.is_active)
                    }
                    title={
                      u.is_active ? 'Deactivate' : 'Activate'
                    }
                    style={{
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'none',
                      border: '1px solid var(--border-primary)',
                      color: u.is_active
                        ? 'var(--accent-error)'
                        : 'var(--accent-success)',
                      cursor: 'pointer',
                    }}
                  >
                    {u.is_active ? (
                      <UserX size={14} />
                    ) : (
                      <UserCheck size={14} />
                    )}
                  </button>
                  <button
                    onClick={() =>
                      setResetPassword({
                        userId: u.id,
                        value: '',
                      })
                    }
                    title="Reset password"
                    style={{
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'none',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <KeyRound size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Reset password modal */}
          {resetPassword && (
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
              }}
            >
              <div
                style={{
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '24px',
                  width: '360px',
                  border: '1px solid var(--border-primary)',
                }}
              >
                <h3
                  style={{
                    color: 'var(--text-primary)',
                    marginBottom: '12px',
                  }}
                >
                  Reset Password
                </h3>
                <input
                  type="password"
                  value={resetPassword.value}
                  onChange={(e) =>
                    setResetPassword({
                      ...resetPassword,
                      value: e.target.value,
                    })
                  }
                  placeholder="New password..."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-primary)',
                    marginBottom: '12px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    gap: '8px',
                    justifyContent: 'flex-end',
                  }}
                >
                  <button
                    onClick={() => setResetPassword(null)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      color: 'var(--text-primary)',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResetPassword}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--accent-primary)',
                      color: '#fff',
                      border: 'none',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'config' && (
        <div>
          <h3
            style={{
              color: 'var(--text-primary)',
              fontSize: '1rem',
              fontWeight: 600,
              marginBottom: '12px',
            }}
          >
            Application Config
          </h3>
          {configs.length === 0 ? (
            <p
              style={{
                color: 'var(--text-tertiary)',
                fontSize: '0.85rem',
              }}
            >
              No configuration entries yet.
            </p>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              {configs.map((c) => (
                <div
                  key={c.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                  }}
                >
                  <span
                    style={{
                      color: 'var(--accent-primary)',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '0.82rem',
                    }}
                  >
                    {c.key}
                  </span>
                  <span
                    style={{
                      color: 'var(--text-primary)',
                      fontSize: '0.82rem',
                    }}
                  >
                    {c.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'model' && <ModelHub />}

      {activeTab === 'system' && systemInfo && (
        <div>
          <h3
            style={{
              color: 'var(--text-primary)',
              fontSize: '1rem',
              fontWeight: 600,
              marginBottom: '12px',
            }}
          >
            System Information
          </h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
            }}
          >
            {[
              { label: 'OS', value: systemInfo.os },
              { label: 'Architecture', value: systemInfo.arch },
              {
                label: 'CPU Threads',
                value: String(systemInfo.cpu_threads),
              },
              { label: 'App Version', value: systemInfo.app_version },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-primary)',
                }}
              >
                <span
                  style={{
                    color: 'var(--text-tertiary)',
                    fontSize: '0.75rem',
                    display: 'block',
                  }}
                >
                  {item.label}
                </span>
                <span
                  style={{
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                  }}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'database' && (
        <div>
          <h3
            style={{
              color: 'var(--text-primary)',
              fontSize: '1rem',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            Database Tools
          </h3>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <button
              onClick={async () => {
                try {
                  const { save } = await import(
                    '@tauri-apps/plugin-dialog'
                  );
                  const path = await save({
                    filters: [
                      { name: 'SQLite', extensions: ['db'] },
                    ],
                    defaultPath: 'omniviz_backup.db',
                  });
                  if (path) {
                    await invoke('backup_database', {
                      destinationPath: path,
                    });
                    setError(null);
                  }
                } catch (err) {
                  setError(String(err));
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-primary)',
                color: '#fff',
                border: 'none',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Download size={16} /> Backup Database
            </button>

            <button
              onClick={handleFactoryReset}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 20px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(248, 113, 113, 0.1)',
                color: 'var(--accent-error)',
                border: '1px solid var(--accent-error)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <AlertTriangle size={16} /> Factory Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
