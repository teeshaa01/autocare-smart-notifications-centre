import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Optional one-shot client flag to test optimistic UI rollback without weakening server security
let simulateNextFailure = false;

export function setSimulateNextFailure(enabled) {
  simulateNextFailure = Boolean(enabled);
}

export function isSimulateNextFailureEnabled() {
  return simulateNextFailure;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('autocare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Trigger simulated failure only on mutating requests when explicitly armed by user
  const method = (config.method || 'get').toLowerCase();
  if (simulateNextFailure && ['patch', 'put', 'delete', 'post'].includes(method)) {
    simulateNextFailure = false;
    window.dispatchEvent(new CustomEvent('autocare:sim-consumed'));
    const error = new Error('Simulated server error (503 Service Unavailable) — testing optimistic rollback.');
    error.isSimulated = true;
    error.response = {
      status: 503,
      data: {
        success: false,
        message: 'Simulated server error (503) — optimistic changes were rolled back.',
      },
    };
    return Promise.reject(error);
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('autocare_token')) {
      const isAuthEndpoint = error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/register');
      if (!isAuthEndpoint) {
        localStorage.removeItem('autocare_token');
        localStorage.removeItem('autocare_user');
        window.dispatchEvent(new CustomEvent('autocare:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.message === 'Network Error') return 'Unable to reach AutoCare server. Check your connection.';
  return error?.message || fallback;
}

export default api;
