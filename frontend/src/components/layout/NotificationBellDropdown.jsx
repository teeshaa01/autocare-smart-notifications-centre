import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { formatRelativeTime } from '../../utils/dateUtils';
import { CATEGORY_META } from '../../utils/constants';

export default function NotificationBellDropdown() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const navigate = useNavigate();
  const { notifications, unreadCount, toggleNotificationRead, markAllAsRead } = useNotifications();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const preview = notifications.slice(0, 6);

  return (
    <div className="bell-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unreadCount} unread)`}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="bell-count">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="bell-dropdown" role="menu">
          <div className="bell-dropdown-header">
            <div>
              <strong style={{ fontSize: 13.5 }}>Notifications</strong>
              <span style={{ fontSize: 12, color: 'var(--color-text-muted)', marginLeft: 8 }}>
                {unreadCount} unread
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn-link"
                onClick={() => markAllAsRead()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          <div className="bell-dropdown-list">
            {preview.length === 0 ? (
              <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>
                No notifications yet.
              </div>
            ) : (
              preview.map((item) => {
                const meta = CATEGORY_META[item.category] || { color: '#2563eb' };
                return (
                  <div
                    key={item._id}
                    className={`bell-dropdown-item ${!item.isRead ? 'unread' : ''}`}
                    onClick={() => {
                      if (!item.isRead) toggleNotificationRead(item._id, true);
                      setOpen(false);
                      navigate('/notifications');
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        marginTop: 6,
                        flexShrink: 0,
                        background: item.isRead ? '#cbd5e1' : meta.color,
                      }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: item.isRead ? 500 : 700,
                          color: 'var(--color-text)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.title}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--color-text-muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.message}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                        {item.category} • {formatRelativeTime(item.createdAt)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bell-dropdown-footer">
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
            >
              View all notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
