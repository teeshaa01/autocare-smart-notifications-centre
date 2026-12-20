import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Mail,
  Smartphone,
  Wrench,
  CalendarCheck,
  CreditCard,
  ShieldAlert,
  Megaphone,
  Power,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import ToggleSwitch from '../components/common/ToggleSwitch';
import ErrorBanner from '../components/common/ErrorBanner';
import LoadingSpinner from '../components/common/LoadingSpinner';
import {
  getPushSystemStatus,
  isPushSupported,
  subscribeBrowserPush,
  unsubscribeBrowserPush,
} from '../services/pushClient';

export default function PreferencesPage() {
  const { preferences, loading, saving, error, loadPreferences, updatePreferences } =
    usePreferences();
  const { addToast } = useToast();

  const [systemStatus, setSystemStatus] = useState(null);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    getPushSystemStatus()
      .then((data) => setSystemStatus(data))
      .catch(() => {});
  }, []);

  const handleToggle = (key, value, label) => {
    updatePreferences({ [key]: value }, label).catch(() => {
      // Rollback & error toast are handled inside PreferencesContext
    });
  };

  const handleBrowserPushSetup = async () => {
    setPushBusy(true);
    try {
      const result = await subscribeBrowserPush();
      addToast({
        type: result.status === 'subscribed' ? 'success' : 'info',
        title: result.status === 'subscribed' ? 'Push Enabled' : 'Push Simulated Mode',
        message: result.message,
        duration: 5000,
      });
      const updated = await getPushSystemStatus();
      setSystemStatus(updated);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Push Setup Failed',
        message: err.message,
      });
    } finally {
      setPushBusy(false);
    }
  };

  const handleBrowserPushRemove = async () => {
    setPushBusy(true);
    try {
      await unsubscribeBrowserPush();
      const updated = await getPushSystemStatus();
      setSystemStatus(updated);
      addToast({
        type: 'info',
        title: 'Unsubscribed',
        message: 'Browser push subscription removed.',
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Error', message: err.message });
    } finally {
      setPushBusy(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your notification preferences…" />;
  }

  const masterOn = Boolean(preferences.masterEnabled);

  const channelRows = [
    {
      key: 'inAppEnabled',
      label: 'In-App Notifications',
      description: 'Real-time Socket.IO alerts in your dashboard and notification bell.',
      icon: BellRing,
      badge: 'Live (Socket.IO)',
      badgeClass: 'chip-status-delivered',
    },
    {
      key: 'emailEnabled',
      label: 'Email Notifications',
      description: 'Service summaries, booking receipts, and invoice emails via Nodemailer.',
      icon: Mail,
      badge: systemStatus?.smtpConfigured ? 'SMTP Live' : 'Simulated Adapter',
      badgeClass: systemStatus?.smtpConfigured ? 'chip-status-delivered' : 'chip-status-simulated',
    },
    {
      key: 'pushEnabled',
      label: 'Push Notifications',
      description: 'Browser Web Push alerts delivered through Service Worker architecture.',
      icon: Smartphone,
      badge: systemStatus?.vapidConfigured ? 'VAPID Live' : 'Simulated Adapter',
      badgeClass: systemStatus?.vapidConfigured ? 'chip-status-delivered' : 'chip-status-simulated',
    },
  ];

  const categoryRows = [
    {
      key: 'serviceUpdates',
      label: 'Service Updates',
      description: 'Diagnostic progress, bay changes, estimate approvals, and service completion.',
      icon: Wrench,
    },
    {
      key: 'bookingUpdates',
      label: 'Booking Updates',
      description: 'Appointment confirmations, slot reschedules, and pickup reminders.',
      icon: CalendarCheck,
    },
    {
      key: 'paymentUpdates',
      label: 'Payment Updates',
      description: 'Invoice generation, UPI/card payment confirmations, and refund updates.',
      icon: CreditCard,
    },
    {
      key: 'maintenanceReminders',
      label: 'Maintenance Reminders',
      description: 'Periodic oil change, battery health, tire rotation, and odometer alerts.',
      icon: ShieldAlert,
    },
    {
      key: 'promotionalAnnouncements',
      label: 'Promotional Announcements',
      description: 'Seasonal care camps, monsoon offers, and general service centre news.',
      icon: Megaphone,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notification Preferences</h1>
          <p className="page-subtitle">
            Control which channels and categories can reach you. Saved instantly to MongoDB with
            optimistic rollback.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--color-text-muted)' }}>
          {saving ? (
            <span>Saving changes…</span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--color-success)', fontWeight: 600 }}>
              <CheckCircle2 size={15} />
              Synced with server
            </span>
          )}
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadPreferences} />

      <div className="prefs-grid">
        {/* Master Toggle */}
        <div className={`master-card ${!masterOn ? 'paused' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: masterOn ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255,255,255,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Power size={22} color={masterOn ? '#34d399' : '#cbd5e1'} />
            </div>
            <div>
              <h2>Master Notification Toggle</h2>
              <p>
                {masterOn
                  ? 'Notifications are active. Disabled channels or categories below are still respected server-side.'
                  : 'All notification delivery is paused across in-app, email, and push channels.'}
              </p>
            </div>
          </div>

          <ToggleSwitch
            variant="master"
            checked={masterOn}
            label="Master enable or disable all notifications"
            onChange={(val) => handleToggle('masterEnabled', val, 'Master notification toggle')}
          />
        </div>

        {/* Channel Preferences */}
        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Delivery Channels</h3>
              <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginTop: 2 }}>
                Disabled channels are strictly skipped by the backend fan-out service.
              </p>
            </div>
          </div>

          {channelRows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.key} className="pref-row" style={{ opacity: masterOn ? 1 : 0.55 }}>
                <div className="pref-info">
                  <div className="pref-icon">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="pref-title">{row.label}</span>
                      <span className={`chip ${row.badgeClass}`}>{row.badge}</span>
                    </div>
                    <div className="pref-desc">{row.description}</div>
                  </div>
                </div>

                <ToggleSwitch
                  checked={Boolean(preferences[row.key])}
                  disabled={!masterOn}
                  label={row.label}
                  onChange={(val) => handleToggle(row.key, val, row.label)}
                />
              </div>
            );
          })}

          {isPushSupported() && (
            <div
              style={{
                marginTop: 14,
                padding: '12px 14px',
                borderRadius: 10,
                background: 'var(--color-surface-subtle)',
                border: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: 12.5, color: 'var(--color-text-secondary)' }}>
                <strong>Browser Push Subscription:</strong>{' '}
                {systemStatus?.subscriptionCount
                  ? `${systemStatus.subscriptionCount} active device(s)`
                  : 'Not registered'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pushBusy}
                  onClick={handleBrowserPushSetup}
                >
                  Enable on this browser
                </button>
                {systemStatus?.subscriptionCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    disabled={pushBusy}
                    onClick={handleBrowserPushRemove}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Category Preferences */}
        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Notification Categories</h3>
              <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginTop: 2 }}>
                Choose which automotive service events trigger notifications.
              </p>
            </div>
          </div>

          {categoryRows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.key} className="pref-row" style={{ opacity: masterOn ? 1 : 0.55 }}>
                <div className="pref-info">
                  <div className="pref-icon">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="pref-title">{row.label}</div>
                    <div className="pref-desc">{row.description}</div>
                  </div>
                </div>

                <ToggleSwitch
                  checked={Boolean(preferences[row.key])}
                  disabled={!masterOn}
                  label={row.label}
                  onChange={(val) => handleToggle(row.key, val, row.label)}
                />
              </div>
            );
          })}
        </section>

        {/* Info Banner */}
        <div
          className="panel-card"
          style={{
            gridColumn: '1 / -1',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            background: '#f8fafc',
          }}
        >
          <Info size={18} color="var(--color-info)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
            <strong>Honest Delivery Reporting:</strong> When SMTP credentials (
            <code>SMTP_HOST</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code>) or Web Push
            VAPID keys are not configured in <code>backend/.env</code>, AutoCare uses development-safe
            adapters and explicitly records status as <strong>Simulated</strong> instead of falsely
            reporting delivery. To test optimistic rollback, open your profile menu in the header and
            click <em>Simulate Next API Error</em> before flipping any switch above.
          </div>
        </div>
      </div>
    </div>
  );
}
