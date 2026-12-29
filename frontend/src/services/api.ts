import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_KEY = 'kuunga_auth_token';
export const USER_KEY = 'kuunga_auth_user';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err?.response?.data?.message ||
      err?.message ||
      'Unable to reach server. Please try again.';
    return Promise.reject(Object.assign(err, { friendlyMessage: message }));
  }
);

export function getApiError(err: unknown, fallback = 'Something went wrong.'): string {
  if (err && typeof err === 'object') {
    const e = err as { friendlyMessage?: string; response?: { data?: { message?: string } }; message?: string };
    return e.response?.data?.message || e.friendlyMessage || e.message || fallback;
  }
  return fallback;
}

export const AuthAPI = {
  login: (email: string, password: string, portal?: 'customer' | 'guard' | 'admin') =>
    api.post('/auth/login', { email, password, portal }).then((r) => r.data),
  register: (payload: { name: string; email: string; phone?: string; password: string }) =>
    api.post('/auth/register', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const EventsAPI = {
  listPublic: (params?: { search?: string; category?: string; city?: string; availability?: string }) =>
    api.get('/events', { params }).then((r) => r.data),
  listAdmin: () => api.get('/events/admin/all').then((r) => r.data),
  getById: (id: string) => api.get(`/events/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>) => api.post('/events', payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    api.put(`/events/${id}`, payload).then((r) => r.data),
  setFeatured: (id: string) => api.patch(`/events/${id}/featured`).then((r) => r.data),
  remove: (id: string) => api.delete(`/events/${id}`).then((r) => r.data),
  uploadPoster: (file: File) => {
    const fd = new FormData();
    fd.append('poster', file);
    return api
      .post('/events/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
};

export const TicketTypesAPI = {
  create: (payload: Record<string, unknown>) =>
    api.post('/ticket-types', payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    api.put(`/ticket-types/${id}`, payload).then((r) => r.data),
};

export const PromotionsAPI = {
  list: () => api.get('/promotions').then((r) => r.data),
  validate: (payload: { code: string; eventId: string; subtotal: number; email?: string }) =>
    api.post('/promotions/validate', payload).then((r) => r.data),
  create: (payload: Record<string, unknown>) => api.post('/promotions', payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) =>
    api.put(`/promotions/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete(`/promotions/${id}`).then((r) => r.data),
};

export const OrdersAPI = {
  checkout: (payload: {
    eventId: string;
    customerName: string;
    email: string;
    phone: string;
    paymentMethod: 'card' | 'apple' | 'bank';
    promoCode?: string;
    idempotencyKey?: string;
    items: { ticketTypeId: string; quantity: number }[];
  }) => api.post('/orders/checkout', payload).then((r) => r.data),
  confirmSandboxPayment: (payload: {
    orderRef: string;
    transactionReference?: string;
    outcome: 'succeeded' | 'failed' | 'cancelled';
    failureReason?: string;
  }) => api.post('/payments/sandbox/confirm', payload).then((r) => r.data),
  listAdmin: (params?: { search?: string; eventId?: string; page?: number; limit?: number }) =>
    api.get('/orders/admin/all', { params }).then((r) => r.data),
  resendEmail: (orderRef: string) =>
    api.post(`/orders/${orderRef}/resend-email`).then((r) => r.data),
};

export const TicketsAPI = {
  lookupByCode: (code: string) =>
    api.get(`/tickets/code/${encodeURIComponent(code)}`).then((r) => r.data),
  requestOtp: (phone: string, email: string) =>
    api.post('/tickets/lookup/request-otp', { phone, email }).then((r) => r.data),
  verifyOtp: (phone: string, email: string, otp: string) =>
    api.post('/tickets/lookup/verify-otp', { phone, email, otp }).then((r) => r.data),
};

export const RefundsAPI = {
  request: (payload: { ticketCode: string; reason: string; email?: string; phone?: string }) =>
    api.post('/refunds/request', payload).then((r) => r.data),
  listAdmin: (status?: string) =>
    api.get('/refunds/admin/all', { params: { status } }).then((r) => r.data),
  updateStatus: (id: string, status: string, adminNotes?: string) =>
    api.patch(`/refunds/${id}`, { status, adminNotes }).then((r) => r.data),
};

export const ScannerAPI = {
  dashboard: (eventId?: string) =>
    api.get('/scanner/dashboard', { params: { eventId } }).then((r) => r.data),
  validate: (payload: {
    code: string;
    eventId?: string;
    gateName?: string;
    method: 'QR Scan' | 'Manual Code';
    clientScanId?: string;
  }) => api.post('/scanner/validate', payload).then((r) => r.data),
  syncOffline: (scans: { clientScanId: string; code: string; eventId?: string; gateName?: string; method: 'QR Scan' | 'Manual Code' }[]) =>
    api.post('/scanner/sync', { scans }).then((r) => r.data),
};

export const AdminAPI = {
  analytics: (eventId?: string) =>
    api.get('/analytics/overview', { params: { eventId } }).then((r) => r.data),
  customers: (params?: { search?: string; tier?: string; sort?: string }) =>
    api.get('/admin/customers', { params }).then((r) => r.data),
  checkIns: (params?: { eventId?: string; result?: string; limit?: number }) =>
    api.get('/check-ins', { params }).then((r) => r.data),
  exportCheckInsUrl: (eventId?: string) =>
    `${API_BASE}/check-ins/export${eventId && eventId !== 'all' ? `?eventId=${eventId}` : ''}`,
  staff: () => api.get('/staff').then((r) => r.data),
  createStaff: (payload: Record<string, unknown>) => api.post('/staff', payload).then((r) => r.data),
  updateStaff: (id: string, payload: Record<string, unknown>) =>
    api.put(`/staff/${id}`, payload).then((r) => r.data),
  deleteStaff: (id: string) => api.delete(`/staff/${id}`).then((r) => r.data),
  sendEventUpdate: (payload: { eventId: string; title: string; message: string }) =>
    api.post('/notifications/event-update', payload).then((r) => r.data),
  emailLogs: () => api.get('/notifications/logs').then((r) => r.data),
  subscribeNewsletter: (email: string) =>
    api.post('/newsletter', { email }).then((r) => r.data),
};
