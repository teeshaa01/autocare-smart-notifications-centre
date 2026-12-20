import api from './api';

export async function fetchPreferences() {
  const { data } = await api.get('/preferences');
  return data.data;
}

export async function savePreferences(updates) {
  const { data } = await api.put('/preferences', updates);
  return {
    preferences: data.data,
    meta: data.meta,
    message: data.message,
  };
}
