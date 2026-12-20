import React from 'react';
import { CheckCheck, Layers } from 'lucide-react';
import { FILTER_OPTIONS } from '../../utils/constants';

export default function FilterBar({
  activeFilter,
  onFilterChange,
  groupBy,
  onGroupByChange,
  showCategoryFilters = true,
  onMarkAllRead,
  unreadInView = 0,
}) {
  const options = showCategoryFilters
    ? FILTER_OPTIONS
    : FILTER_OPTIONS.filter((opt) => ['All', 'Unread', 'Read'].includes(opt.key));

  return (
    <div className="filter-bar">
      <div className="filter-pills" role="tablist" aria-label="Filter notifications">
        {options.map((opt) => (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={activeFilter === opt.key}
            className={`filter-pill ${activeFilter === opt.key ? 'active' : ''}`}
            onClick={() => onFilterChange(opt.key)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="filter-controls">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Layers size={14} color="var(--color-text-muted)" />
          <select
            className="group-select"
            value={groupBy}
            onChange={(e) => onGroupByChange(e.target.value)}
            aria-label="Group notifications"
          >
            <option value="date">Group by Date</option>
            <option value="category">Group by Category</option>
            <option value="none">Flat List</option>
          </select>
        </div>

        {onMarkAllRead && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onMarkAllRead}
            disabled={unreadInView === 0}
          >
            <CheckCheck size={14} />
            Mark all read{unreadInView > 0 ? ` (${unreadInView})` : ''}
          </button>
        )}
      </div>
    </div>
  );
}
