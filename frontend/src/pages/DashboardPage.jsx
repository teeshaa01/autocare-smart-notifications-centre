import React, { useMemo, useState } from 'react';
import { Bell, MailCheck, BellDot, CalendarClock, RefreshCw } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/dashboard/StatCard';
import RecentActivityPanel from '../components/dashboard/RecentActivityPanel';
import FilterBar from '../components/notifications/FilterBar';
import NotificationList from '../components/notifications/NotificationList';
import ErrorBanner from '../components/common/ErrorBanner';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { FILTER_OPTIONS } from '../utils/constants';

export default function DashboardPage() {
  const { user } = useAuth();
  const { openCreateModal } = useOutletContext() || {};
  const {
    notifications,
    stats,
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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Welcome back, {user?.name?.split(' ')[0] || 'Driver'}
          </h1>
          <p className="page-subtitle">
            Real-time overview of your vehicle service alerts, bookings, payments, and reminders.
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
            Refresh
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={() => loadNotifications()} />

      <div className="stats-grid">
        <StatCard
          label="Total Notifications"
          value={stats.total}
          subtext="Across all active channels"
          icon={Bell}
          tone="blue"
        />
        <StatCard
          label="Unread Alerts"
          value={stats.unread}
          subtext={stats.unread > 0 ? 'Needs your attention' : 'All caught up!'}
          icon={BellDot}
          tone="red"
        />
        <StatCard
          label="Read Notifications"
          value={stats.read}
          subtext="Acknowledged updates"
          icon={MailCheck}
          tone="green"
        />
        <StatCard
          label="Today's Notifications"
          value={stats.today}
          subtext="Delivered since midnight"
          icon={CalendarClock}
          tone="amber"
        />
      </div>

      <div className="dashboard-grid">
        <div>
          <FilterBar
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            groupBy={groupBy}
            onGroupByChange={setGroupBy}
            onMarkAllRead={() => markAllAsRead()}
            unreadInView={unreadInView}
          />

          {loading && notifications.length === 0 ? (
            <LoadingSpinner label="Loading notifications…" />
          ) : (
            <NotificationList
              notifications={filtered}
              groupBy={groupBy}
              pendingIds={pendingIds}
              onToggleRead={toggleNotificationRead}
              onDelete={removeNotification}
              emptyTitle="No matching notifications"
              emptyDescription={
                searchQuery
                  ? `No results match "${searchQuery}". Try another keyword.`
                  : 'Create a notification or adjust your filter to see updates here.'
              }
              emptyAction={
                openCreateModal && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                    Send Test Notification
                  </button>
                )
              }
            />
          )}
        </div>

        <RecentActivityPanel stats={stats} />
      </div>
    </div>
  );
}
