import React, { useMemo, useState } from 'react';
import NotificationCard from './NotificationCard';
import NotificationDetailModal from './NotificationDetailModal';
import EmptyState from '../common/EmptyState';
import { groupNotifications } from '../../utils/groupNotifications';

export default function NotificationList({
  notifications,
  groupBy = 'date',
  pendingIds = {},
  onToggleRead,
  onDelete,
  emptyTitle,
  emptyDescription,
  emptyAction,
}) {
  const [selected, setSelected] = useState(null);

  const groups = useMemo(
    () => groupNotifications(notifications, groupBy),
    [notifications, groupBy]
  );

  if (notifications.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      <div>
        {groups.map((group) => (
          <section key={group.key} className="notification-group">
            {group.label && (
              <div className="group-header">
                <h3 className="group-title">{group.label}</h3>
                <span className="group-count">{group.items.length}</span>
              </div>
            )}

            <div className="notification-list">
              {group.items.map((item) => (
                <NotificationCard
                  key={item._id}
                  notification={item}
                  isPending={Boolean(pendingIds[item._id])}
                  onToggleRead={onToggleRead}
                  onDelete={onDelete}
                  onViewDetails={setSelected}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <NotificationDetailModal
        notification={selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
