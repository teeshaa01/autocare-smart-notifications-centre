import React from 'react';
import {
  Wrench,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  Megaphone,
  Car,
  Mail,
  BellRing,
  Smartphone,
  Check,
  RotateCcw,
  Trash2,
  Eye,
} from 'lucide-react';
import { CATEGORY_META } from '../../utils/constants';
import { formatExactDateTime, formatRelativeTime } from '../../utils/dateUtils';

const CATEGORY_ICONS = {
  'Vehicle Service Updates': Wrench,
  'Appointment Confirmations': CalendarCheck,
  'Service Completion': CheckCircle2,
  'Payment Notifications': CreditCard,
  'Maintenance Reminders': ShieldAlert,
  'General Announcements': Megaphone,
};

const CHANNEL_ICONS = {
  'in-app': BellRing,
  email: Mail,
  push: Smartphone,
};

function renderDeliveryStatusChip(label, entry) {
  if (!entry || !entry.status || entry.status === 'pending') return null;
  const statusLabels = {
    delivered: 'Delivered',
    simulated: 'Simulated',
    skipped: 'Skipped',
    failed: 'Failed',
  };
  return (
    <span
      className={`chip chip-status-${entry.status}`}
      title={entry.note || `${label}: ${entry.status}`}
    >
      {label}: {statusLabels[entry.status] || entry.status}
    </span>
  );
}

export default function NotificationCard({
  notification,
  isPending = false,
  onToggleRead,
  onDelete,
  onViewDetails,
}) {
  const meta = CATEGORY_META[notification.category] || {
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
  };
  const CategoryIcon = CATEGORY_ICONS[notification.category] || BellRing;
  const ChannelIcon = CHANNEL_ICONS[notification.channel] || BellRing;

  const vehicle = notification.vehicleInformation;
  const hasVehicle = vehicle && (vehicle.make || vehicle.model || vehicle.registrationNumber);

  return (
    <article
      className={`notif-card ${!notification.isRead ? 'unread' : ''} ${isPending ? 'pending' : ''}`}
      data-testid="notification-card"
    >
      <div
        className="notif-icon-box"
        style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}
      >
        <CategoryIcon size={20} />
      </div>

      <div className="notif-body">
        <div className="notif-top-row">
          <div className="notif-title-wrap">
            {!notification.isRead && <span className="unread-dot" title="Unread" />}
            <h4 className="notif-title">{notification.title}</h4>
          </div>
          <span className="notif-time" title={formatExactDateTime(notification.createdAt)}>
            {formatRelativeTime(notification.createdAt)}
          </span>
        </div>

        <p className="notif-message">{notification.message}</p>

        <div className="notif-meta-row">
          <span
            className="chip"
            style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}
          >
            {notification.category}
          </span>

          <span className="chip chip-channel">
            <ChannelIcon size={12} />
            {notification.channel}
          </span>

          {notification.priority === 'urgent' && (
            <span className="chip chip-priority-urgent">Urgent</span>
          )}
          {notification.priority === 'high' && (
            <span className="chip chip-priority-high">High Priority</span>
          )}

          {hasVehicle && (
            <span className="chip chip-vehicle">
              <Car size={12} />
              {[vehicle.make, vehicle.model].filter(Boolean).join(' ')}
              {vehicle.registrationNumber ? ` • ${vehicle.registrationNumber}` : ''}
            </span>
          )}
        </div>

        <div className="notif-footer-row">
          <div className="delivery-pills">
            {renderDeliveryStatusChip('In-App', notification.deliveryStatus?.inApp)}
            {renderDeliveryStatusChip('Email', notification.deliveryStatus?.email)}
            {renderDeliveryStatusChip('Push', notification.deliveryStatus?.push)}
          </div>

          <div className="notif-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onViewDetails(notification)}
              title="Inspect channel delivery details"
            >
              <Eye size={14} />
              Details
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onToggleRead(notification._id, !notification.isRead)}
              aria-label={notification.isRead ? 'Mark as unread' : 'Mark as read'}
            >
              {notification.isRead ? (
                <>
                  <RotateCcw size={13} />
                  Unread
                </>
              ) : (
                <>
                  <Check size={14} />
                  Mark read
                </>
              )}
            </button>

            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => onDelete(notification._id)}
              aria-label="Delete notification"
              title="Delete notification"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
