/**
 * src/components/admin/AdminPanel.tsx
 * ───────────────────────────────────
 * Full Admin Oversight & Operations Panel:
 *   - Overview tab: live user/student/employee metrics + app activity summary
 *     plus the 24-Hour Rotating Employee Registration Key (copy & force-rotate)
 *   - Users tab: inspect every student & employee ID, explored/mastered counts,
 *     activate/deactivate accounts, and reset passwords
 *   - Config, Model Hub, System Info, and SQLite Backup/Reset tabs
 */

import { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  Copy,
  Database,
  Download,
  Info,
  KeyRound,
  RefreshCw,
  Settings,
  Shield,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { progressApi, type EmployeeKeyInfo } from '../../lib/tauriApi';
import { useAuthStore } from '../../stores/authStore';
import { useProgressStore } from '../../stores/progressStore';
import ModelHub from './ModelHub';

type TabId = 'overview' | 'users' | 'config' | 'model' | 'system' | 'database';

interface UserRecord {
  id: string;
  reg_no: string | null;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
  explored_count: number;
  mastered_count: number;
}

interface AppOverview {
  total_users: number;
  active_users: number;
  students: number;
  employees: number;
  mastered_total: number;
  explored_total: number;
  custom_algorithms: number;
  notes_count: number;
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
  { id: 'overview', label: 'Overview & 24h Key', icon: <Activity size={15} /> },
  { id: 'users', label: 'All Users', icon: <Users size={15} /> },
  { id: 'config', label: 'Config', icon: <Settings size={15} /> },
  { id: 'model', label: 'Model Hub', icon: <Shield size={15} /> },
  { id: 'system', label: 'System', icon: <Info size={15} /> },
  { id: 'database', label: 'Database', icon: <Database size={15} /> },
];

export default function AdminPanel() {
  const { user: currentUser, sessionToken } = useAuthStore();
  const setModules = useProgressStore((s) => s.setModules);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [overview, setOverview] = useState<AppOverview | null>(null);
  const [empKey, setEmpKey] = useState<EmployeeKeyInfo | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [configs, setConfigs] = useState<ConfigRecord[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState<{ userId: string; value: string } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const [ov, keyInfo] = await Promise.all([
        invoke<AppOverview>('get_app_overview', { sessionToken }),
        invoke<EmployeeKeyInfo>('get_employee_reg_key', { sessionToken }),
      ]);
      setOverview(ov);
      setEmpKey(keyInfo);
    } catch (err) {
      setError(String(err));
    }
  }, [sessionToken]);

  const loadUsers = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const result = await invoke<UserRecord[]>('list_users', { sessionToken });
      setUsers(result);
    } catch (err) {
      setError(String(err));
    }
  }, [sessionToken]);

  const loadConfigs = useCallback(async () => {
    if (!sessionToken) return;
    try {
      const result = await invoke<ConfigRecord[]>('get_all_config', { sessionToken });
      setConfigs(result);
    } catch (err) {
      setError(String(err));
    }
  }, [sessionToken]);

  const loadSystemInfo = useCallback(async () => {
    try {
      const result = await invoke<SystemInfo>('get_system_info');
      setSystemInfo(result);
    } catch (err) {
      setError(String(err));
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') {
      loadOverview();
      loadUsers();
    }
    if (activeTab === 'users') loadUsers();
    if (activeTab === 'config') loadConfigs();
    if (activeTab === 'system') loadSystemInfo();
  }, [activeTab, loadOverview, loadUsers, loadConfigs, loadSystemInfo]);

  const handleRotateKey = async () => {
    if (!sessionToken) return;
    try {
      const keyInfo = await invoke<EmployeeKeyInfo>('rotate_employee_reg_key', { sessionToken });
      setEmpKey(keyInfo);
    } catch (err) {
      setError(String(err));
    }
  };

  const handleCopyKey = () => {
    if (!empKey) return;
    navigator.clipboard.writeText(empKey.key).catch(() => {});
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 1500);
  };

  const handleToggleActive = useCallback(
    async (userId: string, active: boolean) => {
      if (!sessionToken) return;
      try {
        await invoke('toggle_user_active', { sessionToken, userId, active });
        loadUsers();
        loadOverview();
      } catch (err) {
        setError(String(err));
      }
    },
    [sessionToken, loadUsers, loadOverview]
  );

  const handleResetUserProgress = useCallback(
    async (targetId: string, label: string) => {
      if (!sessionToken) return;
      if (!confirm(`Reset all module progress and quiz scores for ${label}?`)) return;
      try {
        await progressApi.resetUserProgress(sessionToken, targetId);
        if (currentUser && targetId === currentUser.id) {
          setModules([]);
        }
        loadUsers();
        loadOverview();
      } catch (err) {
        setError(String(err));
      }
    },
    [sessionToken, currentUser, setModules, loadUsers, loadOverview]
  );

  const handleResetPassword = useCallback(async () => {
    if (!sessionToken || !resetPassword || !resetPassword.value) return;
    try {
      await invoke('reset_user_password', {
        sessionToken,
        userId: resetPassword.userId,
        newPassword: resetPassword.value,
      });
      setResetPassword(null);
      setError(null);
    } catch (err) {
      setError(String(err));
    }
  }, [sessionToken, resetPassword]);

  const handleFactoryReset = useCallback(async () => {
    if (!sessionToken) return;
    if (!confirm('This deletes all non-admin user data. Continue?')) return;
    try {
      await invoke('factory_reset', { sessionToken });
      loadUsers();
      loadOverview();
    } catch (err) {
      setError(String(err));
    }
  }, [sessionToken, loadUsers, loadOverview]);

  const formatRemaining = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    return `${hrs}h ${mins}m remaining`;
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1080px', margin: '0 auto' }}>
      <h1
        style={{
          fontSize: '1.35rem',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <Shield size={22} color="var(--accent-primary)" /> Admin Oversight Console
      </h1>

      {error && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-secondary)',
            borderLeft: '3px solid var(--accent-primary)',
            border: '1px solid var(--border-primary)',
            color: 'var(--text-primary)',
            fontSize: '0.85rem',
            marginBottom: '16px',
          }}
        >
          {error}
          <button
            type="button"
            onClick={() => setError(null)}
            style={{
              marginLeft: '10px',
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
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
          flexWrap: 'wrap',
        }}
      >
        {TABS.map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
              border: 'none',
              color: activeTab === tab.id ? '#ffffff' : 'var(--text-secondary)',
              background: activeTab === tab.id ? 'var(--accent-primary)' : 'transparent',
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: '0.84rem',
              cursor: 'pointer',
              borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Overview & 24h Key */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* 24-Hour Employee Key Card */}
          <div
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-secondary)',
              borderLeft: '4px solid var(--accent-primary)',
              borderRadius: 'var(--radius-md)',
              padding: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.95rem' }}>
                  <KeyRound size={17} color="var(--accent-primary)" />
                  24-Hour Rotating Employee Registration Key
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '4px' }}>
                  Share this key with employees registering a new account. Auto-rotates every 24 hours.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRotateKey}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-primary)',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={14} /> Rotate Key Now
              </button>
            </div>

            {empKey && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginTop: '14px',
                  padding: '12px 14px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-primary)',
                  borderRadius: 'var(--radius-sm)',
                  flexWrap: 'wrap',
                }}
              >
                <code style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '1px' }}>
                  {empKey.key}
                </code>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  {copiedKey ? <Check size={13} color="var(--accent-success)" /> : <Copy size={13} />}
                  {copiedKey ? 'Copied' : 'Copy'}
                </button>
                <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
                  {formatRemaining(empKey.seconds_remaining)}
                </span>
              </div>
            )}
          </div>

          {/* App Metrics Grid */}
          {overview && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
              {[
                { label: 'Total Users', val: overview.total_users },
                { label: 'Active Accounts', val: overview.active_users },
                { label: 'Students', val: overview.students },
                { label: 'Employees', val: overview.employees },
                { label: 'Topics Mastered', val: overview.mastered_total },
                { label: 'Topics Explored', val: overview.explored_total },
                { label: 'Custom Algos', val: overview.custom_algorithms },
                { label: 'Saved Notes', val: overview.notes_count },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 16px',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>{m.label}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{m.val}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Users Table */}
      {activeTab === 'users' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 700 }}>
              Registered Users ({users.length})
            </h3>
            <button
              type="button"
              onClick={loadUsers}
              style={{ padding: '4px 10px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <RefreshCw size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {users.map((u) => (
              <div
                key={u.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-primary)',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {u.full_name}
                    {u.reg_no && (
                      <span
                        style={{
                          marginLeft: '8px',
                          fontSize: '0.72rem',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--accent-primary)',
                          background: 'var(--bg-tertiary)',
                          padding: '2px 7px',
                          borderRadius: '4px',
                        }}
                      >
                        {u.reg_no}
                      </span>
                    )}
                    {u.is_demo && (
                      <span
                        style={{
                          marginLeft: '6px',
                          fontSize: '0.68rem',
                          color: 'var(--accent-warning)',
                          border: '1px solid var(--accent-warning)',
                          padding: '1px 5px',
                          borderRadius: '4px',
                        }}
                      >
                        DEMO
                      </span>
                    )}
                  </div>
                  <div style={{ color: 'var(--text-tertiary)', fontSize: '0.78rem', marginTop: '2px' }}>
                    Role: {u.role === 'faculty' ? 'Employee' : u.role} · Mastered: {u.mastered_count} · Explored: {u.explored_count}
                    {!u.is_active && ' · DEACTIVATED'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => handleResetUserProgress(u.id, u.reg_no ?? u.full_name)}
                    title="Reset Progress & Scores"
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <RefreshCw size={12} /> Reset Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u.id, !u.is_active)}
                    title={u.is_active ? 'Deactivate' : 'Activate'}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-primary)',
                      color: u.is_active ? 'var(--text-primary)' : 'var(--accent-success)',
                      cursor: 'pointer',
                    }}
                  >
                    {u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetPassword({ userId: u.id, value: '' })}
                    title="Reset password"
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-primary)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                    }}
                  >
                    <KeyRound size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {resetPassword && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.6)',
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
                  border: '1px solid var(--border-secondary)',
                }}
              >
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '12px' }}>Reset Password</h3>
                <input
                  type="password"
                  value={resetPassword.value}
                  onChange={(e) => setResetPassword({ ...resetPassword, value: e.target.value })}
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
                  }}
                />
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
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
                    type="button"
                    onClick={handleResetPassword}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--accent-primary)',
                      color: '#ffffff',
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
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
              <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 600 }}>{c.key}</span>
              <span style={{ color: 'var(--text-primary)', fontSize: '0.82rem' }}>{c.value}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'model' && <ModelHub />}

      {activeTab === 'system' && systemInfo && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          {[
            { label: 'OS', value: systemInfo.os },
            { label: 'Architecture', value: systemInfo.arch },
            { label: 'CPU Threads', value: String(systemInfo.cpu_threads) },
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
              <span style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', display: 'block' }}>{item.label}</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.95rem' }}>{item.value}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'database' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '340px' }}>
          <button
            type="button"
            onClick={async () => {
              try {
                const { save } = await import('@tauri-apps/plugin-dialog');
                const path = await save({
                  filters: [{ name: 'SQLite', extensions: ['db'] }],
                  defaultPath: 'omniviz_backup.db',
                });
                if (path && sessionToken) {
                  await invoke('backup_database', { sessionToken, destinationPath: path });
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
              color: '#ffffff',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Download size={16} /> Backup Database
          </button>

          <button
            type="button"
            onClick={() => currentUser && handleResetUserProgress(currentUser.id, currentUser.full_name)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-secondary)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={16} /> Reset My Admin Progress
          </button>

          <button
            type="button"
            onClick={handleFactoryReset}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--accent-primary)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <AlertTriangle size={16} /> Factory Reset
          </button>
        </div>
      )}
    </div>
  );
}
