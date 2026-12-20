import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Search,
  X,
  Plus,
  Car,
  SlidersHorizontal,
  LogOut,
  FlaskConical,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import ConnectionBadge from '../common/ConnectionBadge';
import NotificationBellDropdown from './NotificationBellDropdown';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function Header({
  onMenuClick,
  onOpenCreateModal,
  simFailureArmed,
  onToggleSimFailure,
}) {
  const { user, logout } = useAuth();
  const { searchQuery, setSearchQuery, connectionStatus, activeSessions } = useNotifications();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="top-header">
      <button
        type="button"
        className="mobile-menu-btn"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>

      <div className="header-brand-mobile">
        <Car size={20} color="var(--color-primary)" />
        <span>AutoCare</span>
      </div>

      <div className="header-search">
        <Search size={16} className="header-search-icon" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search notifications, vehicle, job card…"
          aria-label="Search notifications"
        />
        {searchQuery && (
          <button
            type="button"
            className="header-search-clear"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className="header-actions">
        <ConnectionBadge status={connectionStatus} activeSessions={activeSessions} />

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onOpenCreateModal}
          title="Create & dispatch a new notification"
        >
          <Plus size={15} />
          <span className="btn-send-label">Send Notification</span>
        </button>

        <NotificationBellDropdown />

        <div className="profile-wrapper" ref={profileRef}>
          <button
            type="button"
            className="profile-btn"
            onClick={() => setProfileOpen((o) => !o)}
            aria-label="Account menu"
          >
            <div className="avatar">{getInitials(user?.name || 'AC')}</div>
            <div className="profile-meta">
              <span className="profile-name">{user?.name || 'User'}</span>
              <span className="profile-role">{user?.role || 'customer'}</span>
            </div>
          </button>

          {profileOpen && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-header">
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{user?.name}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{user?.email}</div>
                <span
                  className="chip chip-vehicle"
                  style={{ marginTop: 6, textTransform: 'capitalize' }}
                >
                  {user?.role} account
                </span>
              </div>

              <button
                type="button"
                className="profile-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/preferences');
                }}
              >
                <SlidersHorizontal size={15} />
                Notification Preferences
              </button>

              <button
                type="button"
                className="profile-dropdown-item"
                onClick={() => {
                  onToggleSimFailure();
                  setProfileOpen(false);
                }}
              >
                <FlaskConical size={15} color={simFailureArmed ? '#d97706' : undefined} />
                {simFailureArmed ? 'Disarm Error Simulation' : 'Simulate Next API Error'}
              </button>

              <button
                type="button"
                className="profile-dropdown-item danger"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  navigate('/login');
                }}
              >
                <LogOut size={15} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
