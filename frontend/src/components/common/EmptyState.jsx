import React from 'react';
import { BellOff } from 'lucide-react';

export default function EmptyState({
  icon: Icon = BellOff,
  title = 'No notifications found',
  description = 'Try clearing your search or selecting a different filter.',
  action = null,
}) {
  return (
    <div className="state-card">
      <div className="state-icon">
        <Icon size={24} />
      </div>
      <h3 style={{ fontSize: 16 }}>{title}</h3>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: 380, fontSize: 13 }}>{description}</p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
