import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading…', fullPage = false }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: fullPage ? '120px 20px' : '48px 20px',
        color: 'var(--color-text-muted)',
      }}
    >
      <Loader2 size={26} className="spin" color="var(--color-primary)" />
      <span style={{ fontSize: 13.5, fontWeight: 500 }}>{label}</span>
    </div>
  );
}
