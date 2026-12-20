import api from './api';

export async function fetchNotifications(params = {}) {
  const { data } = await api.get('/notifications', { params });
  return {
    notifications: data.data,
    meta: data.meta,
  };
}

export async function fetchNotificationStats() {
  const { data } = await api.get('/notifications/stats');
  return data.data;
}

export async function fetchNotificationById(id) {
  const { data } = await api.get(`/notifications/${id}`);
  return data.data;
}

export async function createNotification(payload) {
  const { data } = await api.post('/notifications', payload);
  return {
    notification: data.data,
    meta: data.meta,
    message: data.message,
  };
}

export async function markNotificationRead(id, isRead = true) {
  const { data } = await api.patch(`/notifications/${id}/read`, { isRead });
  return {
    notification: data.data,
    meta: data.meta,
  };
}

export async function markAllNotificationsRead(category = null) {
  const payload = category && category !== 'All' ? { category } : {};
  const { data } = await api.patch('/notifications/mark-all-read', payload);
  return {
    result: data.data,
    meta: data.meta,
  };
}

export async function deleteNotification(id) {
  const { data } = await api.delete(`/notifications/${id}`);
  return {
    result: data.data,
    meta: data.meta,
  };
}
