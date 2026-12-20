import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { FlaskConical, X } from 'lucide-react';
import Sidebar from './Sidebar';
import Header from './Header';
import CreateNotificationModal from '../notifications/CreateNotificationModal';
import {
  isSimulateNextFailureEnabled,
  setSimulateNextFailure,
} from '../../services/api';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [simFailureArmed, setSimFailureArmed] = useState(() => isSimulateNextFailureEnabled());

  useEffect(() => {
    const handleConsumed = () => setSimFailureArmed(false);
    window.addEventListener('autocare:sim-consumed', handleConsumed);
    return () => window.removeEventListener('autocare:sim-consumed', handleConsumed);
  }, []);

  const toggleSimFailure = () => {
    const next = !simFailureArmed;
    setSimulateNextFailure(next);
    setSimFailureArmed(next);
  };

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-wrapper">
        <Header
          onMenuClick={() => setSidebarOpen(true)}
          onOpenCreateModal={() => setCreateModalOpen(true)}
          simFailureArmed={simFailureArmed}
          onToggleSimFailure={toggleSimFailure}
        />

        <main className="page-content">
          {simFailureArmed && (
            <div className="sim-warning-banner" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FlaskConical size={16} />
                <span>
                  <strong>Rollback Test Armed:</strong> Your next action (Mark Read, Mark All Read,
                  Delete, or Preference Toggle) will simulate a 503 server failure so you can verify
                  optimistic UI rollback.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={toggleSimFailure}
                aria-label="Cancel error simulation"
              >
                <X size={15} />
              </button>
            </div>
          )}
          <Outlet context={{ openCreateModal: () => setCreateModalOpen(true) }} />
        </main>
      </div>

      <CreateNotificationModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </div>
  );
}
