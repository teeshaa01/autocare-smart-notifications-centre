import React from 'react';

export default function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  variant = 'default',
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      className={`toggle-switch ${checked ? 'on' : ''} ${variant}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  );
}
