import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import FilterBar from '../components/notifications/FilterBar';
import NotificationList from '../components/notifications/NotificationList';
import ErrorBanner from '../components/common/ErrorBanner';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function CategoryNotificationsPage({ title, subtitle, categories }) {
  const {
    notifications,
    loading,
    error,
    searchQuery,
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
    return notifications.filter((item) => {
      if (!categories.includes(item.category)) return false;
      if (activeFilter === 'Unread' && item.isRead) return false;
      if (activeFilter === 'Read' && !item.isRead) return false;
      if (q) {
        const haystack = [
          item.title,
          item.message,
          item.vehicleInformation?.make,
          item.vehicleInformation?.model,
          item.vehicleInformation?.registrationNumber,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, categories, activeFilter, searchQuery]);

  const unreadInView = filtered.filter((n) => !n.isRead).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => loadNotifications()}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? 'spin' : undefined} />
          Refresh
        </button>
      </div>

      <ErrorBanner message={error} onRetry={() => loadNotifications()} />

      <FilterBar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        showCategoryFilters={false}
        onMarkAllRead={() => markAllAsRead(categories.join(','))}
        unreadInView={unreadInView}
      />

      {loading && notifications.length === 0 ? (
        <LoadingSpinner label={`Loading ${title.toLowerCase()}…`} />
      ) : (
        <NotificationList
          notifications={filtered}
          groupBy={groupBy}
          pendingIds={pendingIds}
          onToggleRead={toggleNotificationRead}
          onDelete={removeNotification}
          emptyTitle={`No ${title.toLowerCase()} yet`}
          emptyDescription="Updates in this category will appear here automatically in real time."
        />
      )}
    </div>
  );
}
