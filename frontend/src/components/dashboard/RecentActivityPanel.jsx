import React from 'react';
import { Activity, Layers } from 'lucide-react';
import { formatRelativeTime } from '../../utils/dateUtils';
import { CATEGORY_META } from '../../utils/constants';

export default function RecentActivityPanel({ stats }) {
  const recent = stats?.recentActivity || [];
  const breakdown = stats?.byCategory || [];
  const total = Math.max(stats?.total || 0, 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel-card">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={17} color="var(--color-primary)" />
            <h3 className="panel-title">Recent Activity</h3>
          </div>
        </div>

        {recent.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No activity recorded yet.</p>
        ) : (
          <div className="activity-list">
            {recent.map((item) => {
              const meta = CATEGORY_META[item.category] || { color: '#2563eb' };
              return (
                <div key={item._id} className="activity-item">
                  <span
                    className="activity-dot"
                    style={{ background: item.isRead ? '#94a3b8' : meta.color }}
                  />
                  <div className="activity-content">
                    <div className="activity-title" title={item.title}>
                      {item.title}
                    </div>
                    <div className="activity-meta">
                      {meta.shortLabel || item.category} • {item.isRead ? 'Read' : 'Unread'} •{' '}
                      {formatRelativeTime(item.updatedAt || item.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={17} color="var(--color-primary)" />
            <h3 className="panel-title">By Category</h3>
          </div>
        </div>

        {breakdown.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>No category stats yet.</p>
        ) : (
          <div className="breakdown-list">
            {breakdown.map((row) => {
              const meta = CATEGORY_META[row.category] || { color: '#2563eb', shortLabel: row.category };
              const pct = Math.round((row.total / total) * 100);
              return (
                <div key={row.category} className="breakdown-row">
                  <div className="breakdown-labels">
                    <span>{meta.shortLabel || row.category}</span>
                    <span>
                      {row.total}{' '}
                      {row.unread > 0 ? (
                        <span style={{ color: 'var(--color-primary)' }}>({row.unread} new)</span>
                      ) : null}
                    </span>
                  </div>
                  <div className="breakdown-bar-bg">
                    <div
                      className="breakdown-bar-fill"
                      style={{ width: `${pct}%`, background: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
