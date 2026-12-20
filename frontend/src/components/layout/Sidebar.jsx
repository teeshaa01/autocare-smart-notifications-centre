import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Bell,
  Wrench,
  CalendarCheck,
  ShieldAlert,
  CreditCard,
  SlidersHorizontal,
  Car,
  X,
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { unreadCount, notifications } = useNotifications();
  const { user } = useAuth();

  const countUnread = (categories) =>
    notifications.filter((n) => !n.isRead && categories.includes(n.category)).length;

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    {
      to: '/notifications',
      label: 'All Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
      urgent: true,
    },
    {
      to: '/service-updates',
      label: 'Service Updates',
      icon: Wrench,
      badge: countUnread(['Vehicle Service Updates', 'Service Completion']) || null,
    },
    {
      to: '/bookings',
      label: 'Bookings',
      icon: CalendarCheck,
      badge: countUnread(['Appointment Confirmations']) || null,
    },
    {
      to: '/maintenance',
      label: 'Maintenance Reminders',
      icon: ShieldAlert,
      badge: countUnread(['Maintenance Reminders']) || null,
    },
    {
      to: '/payments',
      label: 'Payments',
      icon: CreditCard,
      badge: countUnread(['Payment Notifications']) || null,
    },
    {
      to: '/preferences',
      label: 'Notification Preferences',
      icon: SlidersHorizontal,
    },
  ];

  const primaryVehicle = user?.vehicles?.[0];

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Car size={22} />
          </div>
          <div className="brand-text">
            <span className="brand-title">AutoCare</span>
            <span className="brand-subtitle">Smart Notifications</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span className="nav-item-label">{item.label}</span>
                {item.badge ? (
                  <span className={`nav-badge ${item.urgent ? '' : 'subtle'}`}>
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-vehicle-card">
            <div className="sidebar-vehicle-icon">
              <Car size={16} />
            </div>
            <div className="sidebar-vehicle-info">
              <div className="sidebar-vehicle-title">
                {primaryVehicle
                  ? `${primaryVehicle.make} ${primaryVehicle.model}`
                  : user?.role === 'admin'
                    ? 'Service Centre Admin'
                    : 'AutoCare Garage'}
              </div>
              <div className="sidebar-vehicle-sub">
                {primaryVehicle
                  ? primaryVehicle.registrationNumber
                  : user?.role === 'admin'
                    ? 'All Bays & Broadcasts'
                    : 'Multi-Brand Service Hub'}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
