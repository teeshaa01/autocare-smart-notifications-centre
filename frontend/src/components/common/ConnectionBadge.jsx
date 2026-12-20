import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

export default function ConnectionBadge({ status, activeSessions = 1 }) {
  const config = {
    connected: {
      label: activeSessions > 1 ? `Live (${activeSessions} tabs)` : 'Live',
      icon: Wifi,
      title: `Socket.IO connected • ${activeSessions} active session(s) for this account`,
    },
    reconnecting: {
      label: 'Reconnecting…',
      icon: RefreshCw,
      title: 'Connection dropped — attempting automatic reconnection',
    },
    disconnected: {
      label: 'Offline',
      icon: WifiOff,
      title: 'Real-time updates disconnected',
    },
  }[status] || {
    label: 'Offline',
    icon: WifiOff,
    title: 'Disconnected',
  };

  const Icon = config.icon;

  return (
    <div className={`connection-badge ${status}`} title={config.title}>
      <span className="connection-dot" />
      <Icon size={13} className={status === 'reconnecting' ? 'spin' : undefined} />
      <span>{config.label}</span>
    </div>
  );
}
