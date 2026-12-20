import React from 'react';
import { X, Car, Clock, Radio } from 'lucide-react';
import { formatExactDateTime } from '../../utils/dateUtils';

export default function NotificationDetailModal({ notification, onClose }) {
  if (!notification) return null;

  const vehicle = notification.vehicleInformation || {};
  const statusRows = [
    { key: 'inApp', label: 'In-App (Socket.IO)', data: notification.deliveryStatus?.inApp },
    { key: 'email', label: 'Email (Nodemailer SMTP)', data: notification.deliveryStatus?.email },
    { key: 'push', label: 'Web Push (VAPID / SW)', data: notification.deliveryStatus?.push },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: 17 }}>Notification Delivery Details</h3>
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
              Event ID: <code>{notification.eventId}</code>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-muted)' }}>
              {notification.category} • Priority: {notification.priority}
            </div>
            <h4 style={{ fontSize: 16, marginTop: 4 }}>{notification.title}</h4>
            <p style={{ fontSize: 13.5, color: 'var(--color-text-secondary)', marginTop: 6 }}>
              {notification.message}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              fontSize: 12.5,
              color: 'var(--color-text-secondary)',
              padding: '10px 12px',
              background: 'var(--color-surface-subtle)',
              borderRadius: 8,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={14} />
              Created: {formatExactDateTime(notification.createdAt)}
            </span>
            {vehicle.registrationNumber && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Car size={14} />
                {[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ')} (
                {vehicle.registrationNumber})
              </span>
            )}
            {vehicle.jobCardId && (
              <span style={{ fontWeight: 600 }}>Job Card: {vehicle.jobCardId}</span>
            )}
          </div>

          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              <Radio size={15} color="var(--color-primary)" />
              Channel Fan-Out Audit
            </div>

            <div className="audit-grid">
              {statusRows.map(({ key, label, data }) => {
                const status = data?.status || 'pending';
                return (
                  <div key={key} className="audit-card">
                    <div className="audit-card-head">
                      <strong style={{ fontSize: 13 }}>{label}</strong>
                      <span className={`chip chip-status-${status}`}>
                        {status.toUpperCase()}
                      </span>
                    </div>
                    <div className="audit-note">{data?.note || 'No delivery log recorded.'}</div>
                    {data?.messageId && (
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 4 }}>
                        Ref: <code>{data.messageId}</code>
                      </div>
                    )}
                    {data?.timestamp && (
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>
                        Logged: {formatExactDateTime(data.timestamp)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
