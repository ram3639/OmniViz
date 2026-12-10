/**
 * src/components/layout/Header.tsx
 * ────────────────────────────────
 * Translucent blurred top bar (`backdrop-filter: blur(12px)`) blending cleanly
 * with scrolled screen content:
 *   - Left : OmniViz SVG Logo -> Dashboard
 *   - Right: Smooth pill Toggle (Dark / Projector, not buttons) + Update + Profile Circle
 *   - Clicking Profile first-letter circle opens full Profile Info + Change Password
 *     (with Current, New, and Confirm New Password + eye visibility toggles)
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { invoke } from '@tauri-apps/api/core';
import {
  ArrowUpCircle,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Moon,
  Presentation,
  Shield,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useSettingsStore } from '../../stores/settingsStore';
import type { SubjectKey } from '../../lib/moduleRegistry';

interface HeaderProps {
  activeSubject?: SubjectKey;
  onSubjectChange?: (subject: SubjectKey) => void;
}

interface UpdateCheckResult {
  current_version: string;
  latest_version: string;
  update_available: boolean;
  release_notes: string;
  download_url: string | null;
}

export default function Header(_props: HeaderProps) {
  const { user, isAdmin, changePassword } = useAuthStore();
  const { theme, setTheme } = useSettingsStore();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  const [updateOpen, setUpdateOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const firstLetter = (user?.full_name?.trim()[0] ?? 'U').toUpperCase();

  const handleCheckUpdate = async () => {
    setUpdateOpen(true);
    setCheckingUpdate(true);
    setUpdateError(null);
    try {
      const res = await invoke<UpdateCheckResult>('check_for_update');
      setUpdateInfo(res);
    } catch (err) {
      setUpdateError(String(err));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateInfo?.download_url) return;
    setInstallingUpdate(true);
    setUpdateError(null);
    try {
      await invoke('download_and_launch_update', { downloadUrl: updateInfo.download_url });
    } catch (err) {
      setUpdateError(String(err));
    } finally {
      setInstallingUpdate(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw !== confirmNewPw) {
      setPwMsg({ type: 'err', text: 'New password and Confirm password do not match.' });
      return;
    }
    setPwLoading(true);
    try {
      await changePassword(curPw, newPw);
      setPwMsg({ type: 'ok', text: 'Password updated successfully.' });
      setCurPw('');
      setNewPw('');
      setConfirmNewPw('');
    } catch (err) {
      setPwMsg({ type: 'err', text: String(err) });
    } finally {
      setPwLoading(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <>
      <header className={`app-header ${isDark ? 'glass-dark' : 'glass-proj'}`}>
        <div className="header-logo" onClick={() => navigate('/dashboard')}>
          <div className="logo-mark">
            <Cpu size={17} />
          </div>
          <span className="logo-text">OmniViz</span>
        </div>

        <div className="header-actions">
          {/* Sleek Single Toggle Switch (not separate buttons) */}
          <label className="theme-switch-label" title={isDark ? 'Switch to Projector Mode' : 'Switch to Dark Mode'}>
            <Moon size={13} />
            <input
              type="checkbox"
              checked={!isDark}
              onChange={(e) => setTheme(e.target.checked ? 'projector' : 'dark')}
              className="theme-switch-input"
            />
            <span className="theme-switch-track">
              <span className="theme-switch-thumb" />
            </span>
            <Presentation size={13} />
          </label>

          <button
            type="button"
            className="header-action-btn"
            onClick={handleCheckUpdate}
            title="Check for Updates"
          >
            <ArrowUpCircle size={14} />
            <span>Update</span>
          </button>

          {isAdmin() && (
            <button
              type="button"
              className="header-action-btn"
              onClick={() => navigate('/admin')}
              title="Admin Console"
            >
              <Shield size={14} />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            className="profile-avatar-btn"
            onClick={() => setProfileOpen(true)}
            title="Open Profile & Change Password"
          >
            {firstLetter}
          </button>
        </div>
      </header>

      {/* Software Update Modal */}
      {updateOpen && (
        <div className="pw-backdrop">
          <div className="pw-modal">
            <div className="pw-modal-head">
              <h3><ArrowUpCircle size={16} /> Software Update</h3>
              <button type="button" className="pw-close" onClick={() => setUpdateOpen(false)}>
                <X size={16} />
              </button>
            </div>
            {checkingUpdate ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 0', fontSize: '0.88rem' }}>
                <Loader2 size={16} /> Checking...
              </div>
            ) : updateError ? (
              <div className="pw-msg err">{updateError}</div>
            ) : updateInfo && !updateInfo.update_available ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 600 }}>
                  <CheckCircle2 size={18} color="var(--accent-success)" />
                  <span>Your app is up to date (v{updateInfo.current_version}).</span>
                </div>
                <div className="pw-actions">
                  <button type="button" className="pw-btn cancel" onClick={() => setUpdateOpen(false)}>
                    Close
                  </button>
                </div>
              </div>
            ) : updateInfo ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
                <div>
                  New version available: <strong>v{updateInfo.latest_version}</strong> (installed v{updateInfo.current_version})
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                  {updateInfo.release_notes}
                </p>
                <div className="pw-actions">
                  <button type="button" className="pw-btn cancel" onClick={() => setUpdateOpen(false)}>Later</button>
                  {updateInfo.download_url && (
                    <button type="button" className="pw-btn save" onClick={handleInstallUpdate} disabled={installingUpdate}>
                      <Download size={14} /> {installingUpdate ? 'Downloading...' : 'Install Update'}
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Full Profile + Change Password Modal */}
      {profileOpen && (
        <div className="pw-backdrop">
          <div className="pw-modal">
            <div className="pw-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="pd-circle">{firstLetter}</div>
                <div>
                  <h3 style={{ margin: 0 }}>{user?.full_name}</h3>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
                    ID: {user?.reg_no ?? 'N/A'}
                  </span>
                </div>
              </div>
              <button type="button" className="pw-close" onClick={() => setProfileOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {/* User Details Summary */}
            <div className="prof-details">
              <div><span>Full Name</span><strong>{user?.full_name}</strong></div>
              <div><span>Reg / Employee ID</span><strong style={{ fontFamily: 'var(--font-mono)' }}>{user?.reg_no ?? user?.email}</strong></div>
              <div><span>Role</span><strong>{user?.role === 'faculty' ? 'Employee' : user?.role?.toUpperCase()}</strong></div>
              <div><span>Status</span><strong>{user?.is_active ? 'Active' : 'Inactive'}</strong></div>
            </div>

            <div className="pd-divider" />

            <form onSubmit={handleChangePassword} className="pw-form">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.86rem', fontWeight: 700 }}>
                <KeyRound size={15} /> Change Password
              </div>
              <label>Current Password</label>
              <input
                type="password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                required
              />
              <label>New Password (min 6 characters)</label>
              <div className="pw-eye-wrap">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  minLength={6}
                  required
                />
                <button type="button" className="pw-eye-btn" onClick={() => setShowNewPw((v) => !v)}>
                  {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <label>Confirm New Password</label>
              <div className="pw-eye-wrap">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmNewPw}
                  onChange={(e) => setConfirmNewPw(e.target.value)}
                  minLength={6}
                  required
                />
                <button type="button" className="pw-eye-btn" onClick={() => setShowConfirmPw((v) => !v)}>
                  {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {pwMsg && <div className={`pw-msg ${pwMsg.type}`}>{pwMsg.text}</div>}

              <div className="pw-actions">
                <button type="button" className="pw-btn cancel" onClick={() => setProfileOpen(false)}>Close</button>
                <button type="submit" className="pw-btn save" disabled={pwLoading}>
                  {pwLoading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .app-header {
          position: sticky;
          top: 0;
          height: var(--header-height);
          border-bottom: 1px solid var(--border-primary);
          display: flex;
          align-items: center;
          padding: 0 18px;
          gap: 12px;
          flex-shrink: 0;
          z-index: 45;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }
        .glass-dark { background: rgba(8, 8, 8, 0.72); }
        .glass-proj { background: rgba(255, 255, 255, 0.8); }
        .header-logo {
          display: flex; align-items: center; gap: 8px;
          cursor: pointer; user-select: none;
        }
        .logo-mark {
          width: 30px; height: 30px; border-radius: var(--radius-sm);
          background: var(--accent-primary); color: #ffffff;
          display: flex; align-items: center; justify-content: center;
        }
        .logo-text { font-size: 1.04rem; font-weight: 800; letter-spacing: -0.4px; color: var(--text-primary); }
        .header-actions {
          display: flex; align-items: center; gap: 12px; margin-left: auto;
        }
        .theme-switch-label {
          display: inline-flex; align-items: center; gap: 6px;
          cursor: pointer; color: var(--text-secondary);
        }
        .theme-switch-input { display: none; }
        .theme-switch-track {
          position: relative; width: 38px; height: 20px; border-radius: 999px;
          background: var(--bg-tertiary); border: 1px solid var(--border-secondary);
          transition: background 0.2s;
        }
        .theme-switch-thumb {
          position: absolute; top: 2px; left: 2px; width: 14px; height: 14px;
          border-radius: 50%; background: var(--accent-primary);
          transition: transform 0.2s;
        }
        .theme-switch-input:checked + .theme-switch-track .theme-switch-thumb {
          transform: translateX(18px);
        }
        .header-action-btn {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 11px; border-radius: var(--radius-sm);
          background: var(--bg-tertiary); border: 1px solid var(--border-primary);
          color: var(--text-primary); font-size: 0.76rem; font-weight: 600;
          cursor: pointer; font-family: var(--font-sans);
        }
        .header-action-btn:hover { border-color: var(--accent-primary); }
        .profile-avatar-btn {
          width: 33px; height: 33px; border-radius: 50%;
          background: var(--accent-primary); color: #ffffff;
          border: 2px solid var(--border-secondary); font-weight: 800;
          font-size: 0.88rem; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .pd-circle {
          width: 36px; height: 36px; border-radius: 50%;
          background: var(--accent-primary); color: #ffffff;
          font-weight: 800; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .pd-divider { height: 1px; background: var(--border-primary); margin: 12px 0; }
        .prof-details {
          display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
          background: var(--bg-tertiary); padding: 10px 12px; border-radius: var(--radius-sm);
          border: 1px solid var(--border-primary);
        }
        .prof-details div { display: flex; flex-direction: column; gap: 2px; }
        .prof-details span { font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; }
        .prof-details strong { font-size: 0.82rem; color: var(--text-primary); }
        .pw-backdrop {
          position: fixed; inset: 0; background: rgba(0, 0, 0, 0.68);
          display: flex; align-items: center; justify-content: center; z-index: 500;
        }
        .pw-modal {
          width: 420px; max-width: 92vw; background: var(--bg-secondary);
          border: 1px solid var(--border-secondary); border-radius: var(--radius-md);
          padding: 20px; box-shadow: var(--shadow-lg); color: var(--text-primary);
        }
        .pw-modal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
        .pw-modal-head h3 { display: flex; align-items: center; gap: 8px; font-size: 1rem; color: var(--text-primary); }
        .pw-close { background: none; border: none; color: var(--text-tertiary); cursor: pointer; }
        .pw-form { display: flex; flex-direction: column; gap: 8px; }
        .pw-form label { font-size: 0.76rem; font-weight: 600; color: var(--text-secondary); }
        .pw-form input {
          width: 100%; padding: 9px 12px; background: var(--bg-tertiary);
          border: 1px solid var(--border-primary); border-radius: var(--radius-sm);
          color: var(--text-primary); outline: none; font-size: 0.86rem;
        }
        .pw-eye-wrap { position: relative; display: flex; align-items: center; }
        .pw-eye-wrap input { padding-right: 36px; }
        .pw-eye-btn {
          position: absolute; right: 8px; background: none; border: none;
          color: var(--text-secondary); cursor: pointer; padding: 4px;
        }
        .pw-msg {
          font-size: 0.8rem; padding: 8px 10px; border-radius: var(--radius-sm);
          border: 1px solid var(--border-primary); color: var(--text-primary);
        }
        .pw-msg.ok { border-color: var(--accent-success); }
        .pw-msg.err { border-color: var(--accent-primary); }
        .pw-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
        .pw-btn {
          display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px;
          border-radius: var(--radius-sm); font-size: 0.82rem; font-weight: 600;
          cursor: pointer; border: 1px solid var(--border-primary);
        }
        .pw-btn.cancel { background: var(--bg-tertiary); color: var(--text-primary); }
        .pw-btn.save { background: var(--accent-primary); color: #ffffff; border-color: var(--accent-primary); }
      `}</style>
    </>
  );
}
