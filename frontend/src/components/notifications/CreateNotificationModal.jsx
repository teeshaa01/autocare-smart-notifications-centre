import React, { useEffect, useState } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useToast } from '../../context/ToastContext';
import { fetchUsersList } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { CHANNELS, NOTIFICATION_CATEGORIES } from '../../utils/constants';

export default function CreateNotificationModal({ open, onClose }) {
  const { user } = useAuth();
  const { createNotification } = useNotifications();
  const { addToast } = useToast();

  const [users, setUsers] = useState([]);
  const [targetUserId, setTargetUserId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('Vehicle Service Updates');
  const [priority, setPriority] = useState('normal');
  const [channels, setChannels] = useState(['in-app', 'email', 'push']);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [jobCardId, setJobCardId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    const primaryVehicle = user?.vehicles?.[0];
    setMake(primaryVehicle?.make || 'Toyota');
    setModel(primaryVehicle?.model || 'Fortuner');
    setRegistrationNumber(primaryVehicle?.registrationNumber || 'MH 12 AB 4589');
    setTargetUserId(user?._id || '');

    if (user?.role === 'admin') {
      fetchUsersList()
        .then((list) => {
          setUsers(list);
          const firstCustomer = list.find((u) => u.role === 'customer');
          if (firstCustomer) {
            setTargetUserId(firstCustomer._id);
            const v = firstCustomer.vehicles?.[0];
            if (v) {
              setMake(v.make || '');
              setModel(v.model || '');
              setRegistrationNumber(v.registrationNumber || '');
            }
          }
        })
        .catch(() => {});
    }
  }, [open, user]);

  if (!open) return null;

  const toggleChannel = (key) => {
    setChannels((prev) =>
      prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key]
    );
  };

  const applySamplePreset = () => {
    setTitle('Brake Pad Inspection Complete');
    setMessage(
      'Front brake pads are at 35% life remaining. Our advisor recommends scheduling replacement during your next periodic service visit.'
    );
    setCategory('Vehicle Service Updates');
    setPriority('high');
    setJobCardId(`JC-2026-${Math.floor(1000 + Math.random() * 8999)}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 3) {
      setError('Please enter a title (at least 3 characters).');
      return;
    }
    if (message.trim().length < 3) {
      setError('Please enter a message (at least 3 characters).');
      return;
    }
    if (channels.length === 0) {
      setError('Select at least one notification channel.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(user?.role === 'admin' && targetUserId ? { userId: targetUserId } : {}),
        title: title.trim(),
        message: message.trim(),
        category,
        channel: channels[0],
        channels,
        priority,
        vehicleInformation: {
          make: make.trim(),
          model: model.trim(),
          registrationNumber: registrationNumber.trim().toUpperCase(),
          jobCardId: jobCardId.trim(),
        },
      };

      const res = await createNotification(payload);
      const summary = res.meta?.fanOutSummary;
      const inAppSkipped = summary?.skippedChannels?.includes('in-app');

      addToast({
        type: inAppSkipped ? 'warning' : 'success',
        title: inAppSkipped ? 'Dispatched (Some Channels Skipped)' : 'Notification Dispatched',
        message:
          summary?.activeChannels?.length > 0
            ? `Active channels: ${summary.activeChannels.join(', ')}. ${
                summary.skippedChannels?.length
                  ? `Skipped: ${summary.skippedChannels.join(', ')}.`
                  : ''
              }`
            : 'Saved to DB — all channels were skipped due to user preferences.',
        duration: 5000,
      });

      setTitle('');
      setMessage('');
      setJobCardId('');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create notification.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: 17 }}>Send Smart Notification</h3>
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>
              Runs server-side preference check & multi-channel fan-out
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="error-banner" style={{ marginBottom: 0 }}>
                <span>{error}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-link" onClick={applySamplePreset}>
                Fill sample automotive alert
              </button>
            </div>

            {user?.role === 'admin' && users.length > 0 && (
              <div className="form-field">
                <label htmlFor="target-user">Recipient Customer</label>
                <select
                  id="target-user"
                  className="form-select"
                  value={targetUserId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setTargetUserId(nextId);
                    const picked = users.find((u) => u._id === nextId);
                    const v = picked?.vehicles?.[0];
                    if (v) {
                      setMake(v.make || '');
                      setModel(v.model || '');
                      setRegistrationNumber(v.registrationNumber || '');
                    }
                  }}
                >
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.email}) — {u.role}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-field">
              <label htmlFor="notif-title">Notification Title</label>
              <input
                id="notif-title"
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Periodic Service Bay 3 Complete"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="notif-msg">Description / Message</label>
              <textarea
                id="notif-msg"
                className="form-textarea"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a clear automotive service update for the customer…"
                required
              />
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="notif-category">Category</label>
                <select
                  id="notif-category"
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {NOTIFICATION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="notif-priority">Priority</label>
                <select
                  id="notif-priority"
                  className="form-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label>Target Channels (filtered by user preferences on server)</label>
              <div className="channel-checkbox-group">
                {CHANNELS.map((ch) => {
                  const checked = channels.includes(ch.key);
                  return (
                    <label
                      key={ch.key}
                      className={`channel-checkbox ${checked ? 'checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChannel(ch.key)}
                      />
                      {ch.label}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="veh-make">Vehicle Make</label>
                <input
                  id="veh-make"
                  className="form-input"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="Toyota"
                />
              </div>
              <div className="form-field">
                <label htmlFor="veh-model">Vehicle Model</label>
                <input
                  id="veh-model"
                  className="form-input"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Fortuner"
                />
              </div>
              <div className="form-field">
                <label htmlFor="veh-reg">Registration No.</label>
                <input
                  id="veh-reg"
                  className="form-input"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="MH 12 AB 4589"
                />
              </div>
              <div className="form-field">
                <label htmlFor="veh-jc">Job Card / Booking ID</label>
                <input
                  id="veh-jc"
                  className="form-input"
                  value={jobCardId}
                  onChange={(e) => setJobCardId(e.target.value)}
                  placeholder="JC-2026-4812"
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
              {submitting ? 'Dispatching…' : 'Dispatch Notification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
