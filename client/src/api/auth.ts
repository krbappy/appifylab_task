import type { AuthUser, LoginRequest, RegisterRequest } from '@appify/shared';
import api from './client';

export const authApi = {
  register: (data: RegisterRequest) =>
    api.post<{ user: AuthUser }>('/auth/register', data).then((r) => r.data.user),
  login: (data: LoginRequest) =>
    api.post<{ user: AuthUser }>('/auth/login', data).then((r) => r.data.user),
  logout: () => api.post<{ ok: boolean }>('/auth/logout').then((r) => r.data),
  me: () => api.get<{ user: AuthUser }>('/auth/me').then((r) => r.data.user),
};
