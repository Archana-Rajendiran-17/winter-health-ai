const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getWeather: (location, coords = null) => {
    const params = new URLSearchParams({ location });
    if (coords?.lat != null && coords?.lon != null) {
      params.set('lat', coords.lat);
      params.set('lon', coords.lon);
    }
    return request(`/api/weather?${params.toString()}`);
  },
  assessHealth: (payload) =>
    request('/api/assess', { method: 'POST', body: JSON.stringify(payload) }),
  predictRisk: (payload) =>
    request('/api/predict-risk', { method: 'POST', body: JSON.stringify(payload) }),
  buildDigitalTwin: (payload) =>
    request('/api/digital-twin', { method: 'POST', body: JSON.stringify(payload) }),
  generateMealPlan: (payload) =>
    request('/api/meal-plan', { method: 'POST', body: JSON.stringify(payload) }),
  getAnalytics: () => request('/api/analytics'),
  getGuardianHistory: () => request('/api/guardian/history'),
  runGuardianCheck: (payload) =>
    request('/api/guardian/run', { method: 'POST', body: JSON.stringify(payload) }),
  sendChat: (payload) =>
    request('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
  getSymptomsInfo: () => request('/api/symptoms-info'),
  getReminders: () => request('/api/reminders'),
  createReminder: (payload) =>
    request('/api/reminders', { method: 'POST', body: JSON.stringify(payload) }),
  toggleReminder: (id) =>
    request(`/api/reminders/${id}/toggle`, { method: 'PATCH' }),
  deleteReminder: (id) =>
    request(`/api/reminders/${id}`, { method: 'DELETE' }),
};
