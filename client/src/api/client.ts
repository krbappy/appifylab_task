import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
});

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const token = readCookie('csrf');
    if (token) config.headers.set('X-CSRF-Token', token);
  }
  return config;
});

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void): void {
  onUnauthorized = fn;
}

let refreshing: Promise<unknown> | null = null;
const NO_RETRY = ['/auth/login', '/auth/register', '/auth/refresh'];

type RetryConfig = InternalAxiosRequestConfig & { __retried?: boolean };

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const response = error.response;
    if (!response || response.status !== 401 || !config || config.__retried) throw error;
    if (NO_RETRY.some((p) => (config.url || '').startsWith(p))) throw error;

    try {
      refreshing = refreshing || api.post('/auth/refresh');
      await refreshing;
      refreshing = null;
      config.__retried = true;
      return await api(config);
    } catch (refreshErr) {
      refreshing = null;
      onUnauthorized();
      throw refreshErr;
    }
  },
);

export default api;
