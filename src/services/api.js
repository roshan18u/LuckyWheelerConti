const API_BASE = '/api';

function getAuthHeader() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
      ...options.headers
    }
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  // Auth
  login: (username, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  }),
  getMe: () => request('/auth/me'),

  // Campaigns
  getCampaigns: () => request('/campaigns'),
  getCampaign: (id) => request(`/campaigns/${id}`),
  getPublicCampaign: (id, epf = '') => request(`/public/campaigns/${id}${epf ? `?epf=${encodeURIComponent(epf)}` : ''}`),
  createCampaign: (data) => request('/campaigns', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateCampaign: (id, data) => request(`/campaigns/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  startCampaign: (id) => request(`/campaigns/${id}/start`, {
    method: 'POST'
  }),
  deleteCampaign: (id) => request(`/campaigns/${id}`, {
    method: 'DELETE'
  }),
  resetCampaignInventory: (id) => request(`/campaigns/${id}/reset-inventory`, {
    method: 'POST'
  }),
  spin: (campaignId, payload) => request(`/campaigns/${campaignId}/spin`, {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  // Locations
  getLocations: () => request('/locations'),
  createLocation: (data) => request('/locations', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateLocation: (id, data) => request(`/locations/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteLocation: (id) => request(`/locations/${id}`, {
    method: 'DELETE'
  }),
  resetLocation: (id) => request(`/locations/${id}/reset`, {
    method: 'POST'
  }),

  // Users
  getUsers: () => request('/users'),
  createUser: (data) => request('/users', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateUser: (id, data) => request(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteUser: (id) => request(`/users/${id}`, {
    method: 'DELETE'
  }),

  // Theme
  getTheme: () => request('/theme'),
  updateTheme: (data) => request('/theme', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  getCampaignTheme: (campaignId) => request(`/campaigns/${campaignId}/theme`),
  updateCampaignTheme: (campaignId, data) => request(`/campaigns/${campaignId}/theme`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  // File Upload
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  },

  // Audit Logs
  getCampaignWinners: (campaignId, scope = 'today', date = '') => {
    const params = new URLSearchParams();
    params.set('scope', scope);
    if (date) params.set('date', date);
    return request(`/campaigns/${campaignId}/winners?${params.toString()}`);
  },
  getLogs: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const query = new URLSearchParams(cleanParams).toString();
    return request(`/logs${query ? `?${query}` : ''}`);
  }
};
