import { getDateGroupLabel } from './dateUtils';
import { NOTIFICATION_CATEGORIES } from './constants';

const DATE_GROUP_ORDER = ['Today', 'Yesterday', 'Earlier This Week', 'Older'];

export function groupNotifications(notifications, groupBy = 'date') {
  if (!Array.isArray(notifications) || notifications.length === 0) {
    return [];
  }

  if (groupBy === 'none') {
    return [{ key: 'all', label: null, items: notifications }];
  }

  const map = new Map();

  for (const item of notifications) {
    const label = groupBy === 'category' ? item.category : getDateGroupLabel(item.createdAt);
    if (!map.has(label)) {
      map.set(label, []);
    }
    map.get(label).push(item);
  }

  const order = groupBy === 'category' ? NOTIFICATION_CATEGORIES : DATE_GROUP_ORDER;
  const groups = [];

  for (const key of order) {
    if (map.has(key)) {
      groups.push({ key, label: key, items: map.get(key) });
      map.delete(key);
    }
  }

  for (const [key, items] of map.entries()) {
    groups.push({ key, label: key, items });
  }

  return groups;
}
