import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createNotification as createNotificationApi,
  deleteNotification as deleteNotificationApi,
  fetchNotifications,
  fetchNotificationStats,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';
import { connectSocket, disconnectSocket } from '../services/socket';
import { getErrorMessage } from '../services/api';
import { useAuth } from './AuthContext';
import { usePreferences } from './PreferencesContext';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);

const EMPTY_STATS = {
  total: 0,
  unread: 0,
  read: 0,
  today: 0,
  byCategory: [],
  recentActivity: [],
};

const MAX_SEEN_EVENTS = 500;

export function NotificationProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const { applyRemotePreferences } = usePreferences();
  const { addToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // connected | reconnecting | disconnected
  const [activeSessions, setActiveSessions] = useState(1);
  const [pendingIds, setPendingIds] = useState({});

  const seenEventIdsRef = useRef(new Set());
  const itemSeqRef = useRef({});
  const inFlightIdsRef = useRef(new Set());
  const lastSyncRef = useRef(null);
  const hasConnectedOnceRef = useRef(false);
  const notificationsRef = useRef([]);
  const unreadRef = useRef(0);
  const statsRef = useRef(EMPTY_STATS);

  notificationsRef.current = notifications;
  unreadRef.current = unreadCount;
  statsRef.current = stats;

  const markEventSeen = useCallback((eventId) => {
    if (!eventId) return false;
    if (seenEventIdsRef.current.has(eventId)) return true; // duplicate!
    seenEventIdsRef.current.add(eventId);
    if (seenEventIdsRef.current.size > MAX_SEEN_EVENTS) {
      const firstKey = seenEventIdsRef.current.values().next().value;
      seenEventIdsRef.current.delete(firstKey);
    }
    return false;
  }, []);

  const setPendingFlag = useCallback((id, isPending) => {
    if (isPending) {
      inFlightIdsRef.current.add(id);
    } else {
      inFlightIdsRef.current.delete(id);
    }
    setPendingIds((prev) => {
      if (isPending) return { ...prev, [id]: true };
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const refreshStats = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const nextStats = await fetchNotificationStats();
      setStats(nextStats);
      setUnreadCount(nextStats.unread);
    } catch {
      // Keep previous stats silently on transient background stats refresh
    }
  }, [isAuthenticated]);

  const loadNotifications = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const [{ notifications: list, meta }, nextStats] = await Promise.all([
          fetchNotifications({ limit: 100 }),
          fetchNotificationStats(),
        ]);

        // Preserve any items currently undergoing optimistic mutation
        setNotifications((curr) => {
          if (inFlightIdsRef.current.size === 0) return list;
          const localMap = new Map(curr.map((item) => [item._id, item]));
          return list.map((serverItem) =>
            inFlightIdsRef.current.has(serverItem._id) && localMap.has(serverItem._id)
              ? localMap.get(serverItem._id)
              : serverItem
          );
        });

        setStats(nextStats);
        setUnreadCount(meta.unreadCount);
        lastSyncRef.current = meta.serverTime || new Date().toISOString();
      } catch (err) {
        const msg = getErrorMessage(err, 'Failed to load notifications from server.');
        setError(msg);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isAuthenticated]
  );

  // Re-fetch missed updates after Socket.IO reconnects
  const syncMissedNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const since = lastSyncRef.current;
      if (!since) {
        await loadNotifications({ silent: true });
        return;
      }

      const [{ notifications: missed, meta }, nextStats] = await Promise.all([
        fetchNotifications({ since, limit: 100 }),
        fetchNotificationStats(),
      ]);

      if (missed.length > 0) {
        setNotifications((curr) => {
          const map = new Map(curr.map((item) => [item._id, item]));
          for (const incoming of missed) {
            // Do not overwrite an active optimistic mutation
            if (inFlightIdsRef.current.has(incoming._id)) continue;
            map.set(incoming._id, incoming);
          }
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
        });
      }

      setStats(nextStats);
      setUnreadCount(meta.unreadCount);
      lastSyncRef.current = meta.serverTime || new Date().toISOString();
    } catch {
      // Next reconnect or manual refresh will retry
    }
  }, [isAuthenticated, loadNotifications]);

  // Initial load on auth
  useEffect(() => {
    if (isAuthenticated && token) {
      loadNotifications();
    } else {
      setNotifications([]);
      setStats(EMPTY_STATS);
      setUnreadCount(0);
      setConnectionStatus('disconnected');
      seenEventIdsRef.current.clear();
      hasConnectedOnceRef.current = false;
      lastSyncRef.current = null;
    }
  }, [isAuthenticated, token, loadNotifications]);

  // Socket.IO Real-Time Subscription & Cleanup
  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      return undefined;
    }

    const socket = connectSocket(token);
    if (!socket) return undefined;

    const handleConnect = () => {
      setConnectionStatus('connected');
      if (hasConnectedOnceRef.current) {
        addToast({
          type: 'success',
          title: 'Reconnected',
          message: 'Live notifications restored. Syncing missed updates…',
          duration: 3000,
        });
        syncMissedNotifications();
      } else {
        hasConnectedOnceRef.current = true;
      }
    };

    const handleDisconnect = (reason) => {
      setConnectionStatus(reason === 'io client disconnect' ? 'disconnected' : 'reconnecting');
    };

    const handleConnectError = () => {
      setConnectionStatus('reconnecting');
    };

    const handleReconnectAttempt = () => {
      setConnectionStatus('reconnecting');
    };

    const handleConnectionReady = (payload) => {
      setConnectionStatus('connected');
      if (typeof payload?.activeSessions === 'number') {
        setActiveSessions(payload.activeSessions);
      }
      if (payload?.serverTime) {
        lastSyncRef.current = payload.serverTime;
      }
    };

    const handlePresence = (payload) => {
      if (typeof payload?.activeSessions === 'number') {
        setActiveSessions(payload.activeSessions);
      }
    };

    const handleNewNotification = (payload) => {
      if (!payload?.notification) return;
      if (markEventSeen(payload.eventId || payload.notification.eventId)) return;

      const incoming = payload.notification;
      setNotifications((curr) => {
        if (curr.some((item) => item._id === incoming._id)) return curr;
        return [incoming, ...curr];
      });

      if (typeof payload.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      } else if (!incoming.isRead) {
        setUnreadCount((c) => c + 1);
      }

      if (payload.serverTimestamp) {
        lastSyncRef.current = payload.serverTimestamp;
      }

      addToast({
        type: 'info',
        title: incoming.category,
        message: incoming.title,
        duration: 4500,
      });

      refreshStats();
    };

    const handleNotificationRead = (payload) => {
      if (!payload?.notificationId) return;
      if (markEventSeen(payload.eventId)) return;

      // Ignore remote echo if an optimistic toggle is currently in flight for this item
      if (inFlightIdsRef.current.has(payload.notificationId)) return;

      setNotifications((curr) =>
        curr.map((item) =>
          item._id === payload.notificationId
            ? {
                ...item,
                isRead: payload.isRead,
                readAt: payload.readAt,
                updatedAt: payload.updatedAt || item.updatedAt,
              }
            : item
        )
      );

      if (typeof payload.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      }
      if (payload.serverTimestamp) {
        lastSyncRef.current = payload.serverTimestamp;
      }
      refreshStats();
    };

    const handleAllRead = (payload) => {
      if (markEventSeen(payload?.eventId)) return;
      const targetCategories = payload?.category
        ? String(payload.category)
            .split(',')
            .map((c) => c.trim())
        : null;

      setNotifications((curr) =>
        curr.map((item) => {
          if (!targetCategories || targetCategories.includes(item.category)) {
            return { ...item, isRead: true, readAt: payload?.serverTimestamp || new Date().toISOString() };
          }
          return item;
        })
      );

      if (typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      }
      if (payload?.serverTimestamp) {
        lastSyncRef.current = payload.serverTimestamp;
      }
      refreshStats();
    };

    const handleNotificationDeleted = (payload) => {
      if (!payload?.notificationId) return;
      if (markEventSeen(payload.eventId)) return;

      setNotifications((curr) => curr.filter((item) => item._id !== payload.notificationId));
      if (typeof payload.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      }
      refreshStats();
    };

    const handlePreferencesUpdated = (payload) => {
      if (markEventSeen(payload?.eventId)) return;
      if (payload?.preferences) {
        applyRemotePreferences(payload.preferences);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.io.on('reconnect_attempt', handleReconnectAttempt);
    socket.on('connection:ready', handleConnectionReady);
    socket.on('session:presence', handlePresence);
    socket.on('notification:new', handleNewNotification);
    socket.on('notification:read', handleNotificationRead);
    socket.on('notification:all-read', handleAllRead);
    socket.on('notification:deleted', handleNotificationDeleted);
    socket.on('preferences:updated', handlePreferencesUpdated);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.io.off('reconnect_attempt', handleReconnectAttempt);
      socket.off('connection:ready', handleConnectionReady);
      socket.off('session:presence', handlePresence);
      socket.off('notification:new', handleNewNotification);
      socket.off('notification:read', handleNotificationRead);
      socket.off('notification:all-read', handleAllRead);
      socket.off('notification:deleted', handleNotificationDeleted);
      socket.off('preferences:updated', handlePreferencesUpdated);
    };
  }, [
    isAuthenticated,
    token,
    markEventSeen,
    syncMissedNotifications,
    refreshStats,
    applyRemotePreferences,
    addToast,
  ]);

  /**
   * Optimistic Mark Read / Unread with Rollback & Race-Condition Guard
   */
  const toggleNotificationRead = useCallback(
    async (id, desiredReadState) => {
      const target = notificationsRef.current.find((item) => item._id === id);
      if (!target) return;

      const nextRead = typeof desiredReadState === 'boolean' ? desiredReadState : !target.isRead;
      if (target.isRead === nextRead) return;

      // Capture snapshots for exact rollback
      const prevIsRead = target.isRead;
      const prevReadAt = target.readAt;
      const delta = nextRead ? -1 : 1;

      const nextSeq = (itemSeqRef.current[id] || 0) + 1;
      itemSeqRef.current[id] = nextSeq;
      setPendingFlag(id, true);

      // 1. Apply optimistic UI update immediately
      setNotifications((curr) =>
        curr.map((item) =>
          item._id === id
            ? { ...item, isRead: nextRead, readAt: nextRead ? new Date().toISOString() : null }
            : item
        )
      );
      setUnreadCount((c) => Math.max(0, c + delta));
      setStats((s) => ({
        ...s,
        unread: Math.max(0, s.unread + delta),
        read: Math.max(0, s.read - delta),
      }));

      try {
        // 2. Persist on server
        const { notification: updated, meta } = await markNotificationRead(id, nextRead);

        if (meta?.eventId) markEventSeen(meta.eventId);

        // Only apply server response if no newer click superseded this request
        if (itemSeqRef.current[id] === nextSeq) {
          setNotifications((curr) =>
            curr.map((item) => (item._id === id ? { ...item, ...updated } : item))
          );
          if (typeof meta?.unreadCount === 'number') {
            setUnreadCount(meta.unreadCount);
            setStats((s) => ({
              ...s,
              unread: meta.unreadCount,
              read: Math.max(0, s.total - meta.unreadCount),
            }));
          }
        }
      } catch (err) {
        const msg = getErrorMessage(err, 'Could not update notification status.');
        // 3. Roll back ONLY if this request wasn't superseded by a newer mutation
        if (itemSeqRef.current[id] === nextSeq) {
          setNotifications((curr) =>
            curr.map((item) =>
              item._id === id ? { ...item, isRead: prevIsRead, readAt: prevReadAt } : item
            )
          );
          setUnreadCount((c) => Math.max(0, c - delta));
          setStats((s) => ({
            ...s,
            unread: Math.max(0, s.unread - delta),
            read: Math.max(0, s.read + delta),
          }));
        }
        addToast({
          type: 'error',
          title: 'Update Rolled Back',
          message: msg,
          duration: 5000,
        });
      } finally {
        if (itemSeqRef.current[id] === nextSeq) {
          setPendingFlag(id, false);
        }
      }
    },
    [markEventSeen, setPendingFlag, addToast]
  );

  /**
   * Optimistic Mark All Read with Full Snapshot Rollback
   */
  const markAllAsRead = useCallback(
    async (category = null) => {
      const targetCategories =
        category && category !== 'All'
          ? String(category)
              .split(',')
              .map((c) => c.trim())
          : null;

      const prevNotifications = notificationsRef.current;
      const prevUnread = unreadRef.current;
      const prevStats = statsRef.current;

      const affectedUnread = prevNotifications.filter(
        (n) => !n.isRead && (!targetCategories || targetCategories.includes(n.category))
      ).length;

      if (affectedUnread === 0) return;

      const nowIso = new Date().toISOString();
      setNotifications((curr) =>
        curr.map((n) =>
          !n.isRead && (!targetCategories || targetCategories.includes(n.category))
            ? { ...n, isRead: true, readAt: nowIso }
            : n
        )
      );
      setUnreadCount((c) => Math.max(0, c - affectedUnread));
      setStats((s) => ({
        ...s,
        unread: Math.max(0, s.unread - affectedUnread),
        read: s.read + affectedUnread,
      }));

      try {
        const { result, meta } = await markAllNotificationsRead(category);
        if (meta?.eventId) markEventSeen(meta.eventId);

        if (typeof result?.unreadCount === 'number') {
          setUnreadCount(result.unreadCount);
          setStats((s) => ({
            ...s,
            unread: result.unreadCount,
            read: Math.max(0, s.total - result.unreadCount),
          }));
        }

        addToast({
          type: 'success',
          title: 'All Caught Up',
          message: `Marked ${result.modifiedCount} notification(s) as read.`,
          duration: 3000,
        });
      } catch (err) {
        // Restore exact previous state on server failure
        setNotifications(prevNotifications);
        setUnreadCount(prevUnread);
        setStats(prevStats);
        addToast({
          type: 'error',
          title: 'Mark All Read Rolled Back',
          message: getErrorMessage(err, 'Server error — previous unread state restored.'),
          duration: 5000,
        });
      }
    },
    [markEventSeen, addToast]
  );

  /**
   * Optimistic Delete Notification with Positional Rollback
   */
  const removeNotification = useCallback(
    async (id) => {
      const prevNotifications = notificationsRef.current;
      const index = prevNotifications.findIndex((item) => item._id === id);
      if (index === -1) return;

      const removedItem = prevNotifications[index];
      const prevUnread = unreadRef.current;
      const prevStats = statsRef.current;

      setPendingFlag(id, true);
      setNotifications((curr) => curr.filter((item) => item._id !== id));
      if (!removedItem.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setStats((s) => ({
        ...s,
        total: Math.max(0, s.total - 1),
        unread: removedItem.isRead ? s.unread : Math.max(0, s.unread - 1),
        read: removedItem.isRead ? Math.max(0, s.read - 1) : s.read,
      }));

      try {
        const { result, meta } = await deleteNotificationApi(id);
        if (meta?.eventId) markEventSeen(meta.eventId);

        if (typeof result?.unreadCount === 'number') {
          setUnreadCount(result.unreadCount);
        }
        refreshStats();

        addToast({
          type: 'success',
          title: 'Deleted',
          message: 'Notification removed.',
          duration: 2500,
        });
      } catch (err) {
        // Restore notification at its original position
        setNotifications((curr) => {
          if (curr.some((item) => item._id === id)) return curr;
          const next = [...curr];
          next.splice(Math.min(index, next.length), 0, removedItem);
          return next;
        });
        setUnreadCount(prevUnread);
        setStats(prevStats);

        addToast({
          type: 'error',
          title: 'Delete Rolled Back',
          message: getErrorMessage(err, 'Could not delete notification — restored.'),
          duration: 5000,
        });
      } finally {
        setPendingFlag(id, false);
      }
    },
    [markEventSeen, refreshStats, setPendingFlag, addToast]
  );

  const createNotification = useCallback(
    async (payload) => {
      const response = await createNotificationApi(payload);
      const { notification, meta } = response;

      // Refresh only if the notification targets the current user and was in-app visible
      if (notification.inAppVisible && !markEventSeen(notification.eventId)) {
        setNotifications((curr) => {
          if (curr.some((item) => item._id === notification._id)) return curr;
          return [notification, ...curr];
        });
        if (typeof meta?.unreadCount === 'number') {
          setUnreadCount(meta.unreadCount);
        }
        refreshStats();
      }

      return response;
    },
    [markEventSeen, refreshStats]
  );

  const value = useMemo(
    () => ({
      notifications,
      stats,
      unreadCount,
      loading,
      error,
      searchQuery,
      setSearchQuery,
      connectionStatus,
      activeSessions,
      pendingIds,
      loadNotifications,
      refreshStats,
      toggleNotificationRead,
      markAllAsRead,
      removeNotification,
      createNotification,
    }),
    [
      notifications,
      stats,
      unreadCount,
      loading,
      error,
      searchQuery,
      connectionStatus,
      activeSessions,
      pendingIds,
      loadNotifications,
      refreshStats,
      toggleNotificationRead,
      markAllAsRead,
      removeNotification,
      createNotification,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
