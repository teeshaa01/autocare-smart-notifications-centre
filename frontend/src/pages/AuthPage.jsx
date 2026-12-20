import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Car,
  BellRing,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({
          name,
          email,
          password,
          ...(vehicleMake && vehicleModel && vehicleReg
            ? {
                vehicle: {
                  make: vehicleMake,
                  model: vehicleModel,
                  registrationNumber: vehicleReg,
                },
              }
            : {}),
        });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail, demoPassword) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setSubmitting(true);
    try {
      await login({ email: demoEmail, password: demoPassword });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-content">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark">
              <Car size={24} />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800 }}>
                AutoCare
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>Smart Notifications Centre</div>
            </div>
          </div>

          <h1>Real-time service intelligence for every vehicle in your bay.</h1>
          <p className="auth-hero-sub">
            Keep customers and service centre administrators synchronized with live in-app Socket.IO
            alerts, preference-aware email and Web Push fan-out, and instant optimistic UI updates.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <Radio size={18} color="#60a5fa" />
              <span>Multi-browser real-time synchronization via Socket.IO</span>
            </div>
            <div className="auth-feature-item">
              <BellRing size={18} color="#34d399" />
              <span>Server-side channel fan-out: In-App, Email & Web Push</span>
            </div>
            <div className="auth-feature-item">
              <SlidersHorizontal size={18} color="#fbbf24" />
              <span>Granular preference controls with optimistic rollback</span>
            </div>
            <div className="auth-feature-item">
              <ShieldCheck size={18} color="#a78bfa" />
              <span>JWT-authenticated APIs with per-user ownership checks</span>
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1, fontSize: 12, color: '#64748b' }}>
          MaMo TechnoLabs • MERN Stack Development Internship – Stage 3
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>
            {mode === 'login' ? 'Sign in to AutoCare' : 'Create Customer Account'}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
            {mode === 'login'
              ? 'Access your real-time vehicle notification dashboard.'
              : 'Track service updates, bookings, and maintenance reminders.'}
          </p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="error-banner" style={{ marginBottom: 14 }}>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'register' && (
              <div className="form-field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Arjun Mehta"
                  required
                />
              </div>
            )}

            <div className="form-field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@autocare.demo"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="reg-make">Vehicle Make (optional)</label>
                    <input
                      id="reg-make"
                      className="form-input"
                      value={vehicleMake}
                      onChange={(e) => setVehicleMake(e.target.value)}
                      placeholder="Toyota"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="reg-model">Model (optional)</label>
                    <input
                      id="reg-model"
                      className="form-input"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      placeholder="Innova"
                    />
                  </div>
                </div>
                <div className="form-field">
                  <label htmlFor="reg-plate">Registration No. (optional)</label>
                  <input
                    id="reg-plate"
                    className="form-input"
                    value={vehicleReg}
                    onChange={(e) => setVehicleReg(e.target.value)}
                    placeholder="MH 12 AB 4589"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ marginTop: 6, height: 42 }}
              disabled={submitting}
            >
              {submitting && <Loader2 size={16} className="spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="demo-accounts-box">
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
              Quick Demo Access (after seeding DB)
            </div>
            <div className="demo-account-grid">
              <button
                type="button"
                className="demo-btn"
                disabled={submitting}
                onClick={() => quickLogin('arjun@autocare.demo', 'AutoCare@123')}
              >
                <div className="demo-btn-title">Customer Demo</div>
                <div className="demo-btn-email">arjun@autocare.demo</div>
              </button>
              <button
                type="button"
                className="demo-btn"
                disabled={submitting}
                onClick={() => quickLogin('admin@autocare.demo', 'Admin@123')}
              >
                <div className="demo-btn-title">Admin Demo</div>
                <div className="demo-btn-email">admin@autocare.demo</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
