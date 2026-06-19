import axios from 'axios';

const BASE_URL = '/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
          const newToken = data.data.accessToken;
          localStorage.setItem('access_token', newToken);
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
  me: () => api.get('/auth/me'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (data: any) => api.post('/auth/change-password', data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: any) => api.post('/auth/reset-password', data),
};

export const businessApi = {
  list: (params?: any) => api.get('/businesses', { params }),
  get: (slug: string) => api.get(`/businesses/${slug}`),
  create: (data: any) => api.post('/businesses', data),
  update: (id: string, data: any) => api.put(`/businesses/${id}`, data),
  approve: (id: string) => api.post(`/businesses/${id}/approve`),
  reject: (id: string, reason: string) => api.post(`/businesses/${id}/reject`, { reason }),
  follow: (id: string) => api.post(`/businesses/${id}/follow`),
  save: (id: string) => api.post(`/businesses/${id}/save`),
  myBusiness: () => api.get('/businesses/my/business'),
};

export const categoryApi = {
  list: () => api.get('/categories'),
};

export const searchApi = {
  search: (params: any) => api.get('/search', { params }),
  suggestions: (q: string) => api.get('/search/suggestions', { params: { q } }),
};

export const reviewApi = {
  list: (businessId: string, params?: any) => api.get('/reviews', { params: { businessId, ...params } }),
  create: (data: any) => api.post('/reviews', data),
  reply: (id: string, reply: string) => api.post(`/reviews/${id}/reply`, { reply }),
  myReviews: () => api.get('/reviews/my'),
  delete: (id: string) => api.delete(`/reviews/${id}`),
};

export const serviceApi = {
  create: (data: any) => api.post('/services', data),
  update: (id: string, data: any) => api.put(`/services/${id}`, data),
  delete: (id: string) => api.delete(`/services/${id}`),
};

export const productApi = {
  create: (data: any) => api.post('/products', data),
  update: (id: string, data: any) => api.put(`/products/${id}`, data),
  delete: (id: string) => api.delete(`/products/${id}`),
};

export const portfolioApi = {
  create: (data: any) => api.post('/portfolio', data),
  delete: (id: string) => api.delete(`/portfolio/${id}`),
};

export const chatApi = {
  start: (businessId: string) => api.post('/chat/start', { businessId }),
  sessions: () => api.get('/chat/sessions'),
  messages: (sessionId: string) => api.get(`/chat/messages/${sessionId}`),
  end: (sessionId: string) => api.post('/chat/end', { sessionId }),
};

export const paymentApi = {
  initializeRegistration: (businessId: string) => api.post('/payments/initialize-registration', { businessId }),
  initializeSubscription: (data: any) => api.post('/payments/initialize-subscription', data),
  verify: (reference: string) => api.get(`/payments/verify/${reference}`),
  history: () => api.get('/payments/history'),
};

export const subscriptionApi = {
  status: () => api.get('/subscription/status'),
  plans: () => api.get('/subscription/plans'),
  cancel: () => api.post('/subscription/cancel'),
};

export const notificationApi = {
  list: () => api.get('/notifications'),
  markRead: (id: string) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};

export const analyticsApi = {
  vendor: () => api.get('/analytics/vendor'),
};

export const savedApi = {
  list: () => api.get('/saved'),
};

export const followingApi = {
  list: () => api.get('/following'),
};

export const uploadApi = {
  getSignature: () => api.get('/upload/signature'),
};

export const settingsApi = {
  public: () => api.get('/settings/public'),
  update: (data: any) => api.put('/settings', data),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  approvals: () => api.get('/admin/approvals'),
  businesses: (params?: any) => api.get('/admin/businesses', { params }),
  users: (params?: any) => api.get('/admin/users', { params }),
  payments: (params?: any) => api.get('/admin/payments', { params }),
  updateUserRole: (id: string, role: string) => api.put(`/admin/users/${id}/role`, { role }),
  featureBusiness: (id: string) => api.post(`/admin/feature/${id}`),
  unfeatureBusiness: (id: string) => api.delete(`/admin/feature/${id}`),
};
