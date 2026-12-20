import React, { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import FilterBar from '../components/notifications/FilterBar';
import NotificationList from '../components/notifications/NotificationList';
import ErrorBanner from '../components/common/ErrorBanner';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { FILTER_OPTIONS } from '../utils/constants';

export default function NotificationsPage() {
  const {
    notifications,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    pendingIds,
    loadNotifications,
    toggleNotificationRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();

  const [activeFilter, setActiveFilter] = useState('All');
  const [groupBy, setGroupBy] = useState('date');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filterDef = FILTER_OPTIONS.find((f) => f.key === activeFilter);

    return notifications.filter((item) => {
      if (activeFilter === 'Unread' && item.isRead) return false;
      if (activeFilter === 'Read' && !item.isRead) return false;
      if (filterDef?.categories && !filterDef.categories.includes(item.category)) {
        return false;
      }

      if (q) {
        const haystack = [
          item.title,
          item.message,
          item.category,
          item.channel,
          item.vehicleInformation?.make,
          item.vehicleInformation?.model,
          item.vehicleInformation?.registrationNumber,
          item.vehicleInformation?.jobCardId,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, activeFilter, searchQuery]);

  const unreadInView = filtered.filter((n) => !n.isRead).length;
  const filterDef = FILTER_OPTIONS.find((f) => f.key === activeFilter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Notifications</h1>
          <p className="page-subtitle">
            Browse, filter, search, group, and manage every notification delivered to your account.
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => loadNotifications()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : undefined} />
            Sync Now
          </button>
        </div>
      </div>

      {/* Inline search for mobile screens where header search collapses */}
      <div style={{ marginBottom: 14, position: 'relative', maxWidth: 420 }}>
        <Search
          size={15}
          color="var(--color-text-muted)"
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
        />
        <input
          className="form-input"
          style={{ paddingLeft: 36 }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search title, vehicle make, plate number, job card…"
        />
      </div>

      <ErrorBanner message={error} onRetry={() => loadNotifications()} />

      <FilterBar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        onMarkAllRead={() =>
          markAllAsRead(filterDef?.categories ? filterDef.categories.join(',') : null)
        }
        unreadInView={unreadInView}
      />

      {loading && notifications.length === 0 ? (
        <LoadingSpinner label="Loading all notifications…" />
      ) : (
        <NotificationList
          notifications={filtered}
          groupBy={groupBy}
          pendingIds={pendingIds}
          onToggleRead={toggleNotificationRead}
          onDelete={removeNotification}
        />
      )}
    </div>
  );
}
