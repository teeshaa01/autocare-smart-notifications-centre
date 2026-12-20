import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { fetchPreferences, savePreferences } from '../services/preferenceService';
import { getErrorMessage } from '../services/api';
import { DEFAULT_PREFERENCES } from '../utils/constants';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const { addToast } = useToast();

  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const seqRef = useRef(0);
  const pendingCountRef = useRef(0);
  const latestCommittedRef = useRef(DEFAULT_PREFERENCES);

  const loadPreferences = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPreferences();
      const merged = { ...DEFAULT_PREFERENCES, ...data };
      latestCommittedRef.current = merged;
      setPreferences(merged);
    } catch (err) {
      const msg = getErrorMessage(err, 'Could not load notification preferences.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && token) {
      loadPreferences();
    } else {
      setPreferences(DEFAULT_PREFERENCES);
      latestCommittedRef.current = DEFAULT_PREFERENCES;
      setError(null);
    }
  }, [isAuthenticated, token, loadPreferences]);

  // Apply real-time preference sync from another browser tab/session
  const applyRemotePreferences = useCallback((remotePrefs) => {
    if (!remotePrefs || pendingCountRef.current > 0) return;
    const merged = { ...DEFAULT_PREFERENCES, ...remotePrefs };
    latestCommittedRef.current = merged;
    setPreferences(merged);
  }, []);

  /**
   * Optimistic preference update with exact rollback on failure
   * and monotonic sequence guard to prevent race conditions.
   */
  const updatePreferences = useCallback(
    async (partialUpdates, label = 'Preferences') => {
      const previousState = { ...preferences };
      const optimisticState = { ...preferences, ...partialUpdates };

      seqRef.current += 1;
      const requestSeq = seqRef.current;
      pendingCountRef.current += 1;

      setSaving(true);
      setError(null);
      setPreferences(optimisticState);

      try {
        const { preferences: serverPrefs } = await savePreferences(partialUpdates);
        const merged = { ...DEFAULT_PREFERENCES, ...serverPrefs };
        latestCommittedRef.current = merged;

        // Only overwrite local UI if no newer optimistic update is already in flight
        if (requestSeq === seqRef.current) {
          setPreferences(merged);
        }

        addToast({
          type: 'success',
          title: 'Saved',
          message: `${label} updated.`,
          duration: 2400,
        });
        return merged;
      } catch (err) {
        const msg = getErrorMessage(err, 'Failed to save preferences. Changes reverted.');
        setError(msg);

        // Roll back to previous state if this was the latest request,
        // otherwise restore only the fields that this failed request tried to change
        if (requestSeq === seqRef.current) {
          setPreferences(previousState);
        } else {
          setPreferences((curr) => {
            const reverted = { ...curr };
            for (const key of Object.keys(partialUpdates)) {
              reverted[key] = latestCommittedRef.current[key];
            }
            return reverted;
          });
        }

        addToast({
          type: 'error',
          title: 'Preference Update Rolled Back',
          message: msg,
          duration: 5000,
        });
        throw err;
      } finally {
        pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
        if (pendingCountRef.current === 0) {
          setSaving(false);
        }
      }
    },
    [preferences, addToast]
  );

  const value = useMemo(
    () => ({
      preferences,
      loading,
      saving,
      error,
      loadPreferences,
      updatePreferences,
      applyRemotePreferences,
    }),
    [
      preferences,
      loading,
      saving,
      error,
      loadPreferences,
      updatePreferences,
      applyRemotePreferences,
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
