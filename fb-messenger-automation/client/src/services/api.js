import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const message = error.response?.data?.error || 'เกิดข้อผิดพลาด';
    
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    } else if (error.response?.status >= 500) {
      toast.error('เกิดข้อผิดพลาดของเซิร์ฟเวอร์');
    } else {
      toast.error(message);
    }
    
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData)
};

export const facebookAPI = {
  getAuthUrl: () => api.get('/facebook/auth-url'),
  connectPage: (pageData) => api.post('/facebook/connect', pageData),
  getPages: () => api.get('/facebook/pages'),
  disconnectPage: (pageId) => api.delete(`/facebook/pages/${pageId}`)
};

export const dashboardAPI = {
  getDashboard: () => api.get('/dashboard'),
  getConversations: (params) => api.get('/dashboard/conversations', { params }),
  getConversation: (conversationId) => api.get(`/dashboard/conversations/${conversationId}`),
  updateConversationStatus: (conversationId, status) => api.put(`/dashboard/conversations/${conversationId}/status`, { status })
};

export const sequencesAPI = {
  getSequences: () => api.get('/sequences'),
  getSequence: (sequenceId) => api.get(`/sequences/${sequenceId}`),
  createSequence: (sequenceData) => api.post('/sequences', sequenceData),
  updateSequence: (sequenceId, sequenceData) => api.put(`/sequences/${sequenceId}`, sequenceData),
  deleteSequence: (sequenceId) => api.delete(`/sequences/${sequenceId}`),
  setDefault: (sequenceId) => api.post(`/sequences/${sequenceId}/set-default`)
};

export const automationAPI = {
  toggleGlobal: (pause) => api.post('/automation/toggle', { pause }),
  getStatus: () => api.get('/automation/status'),
  retryFailed: () => api.post('/automation/retry-failed')
};

export default api;