import {
  AuthResponse,
  AuthUser,
  CurrentUserResponse,
  LoginPayload,
  RegisterPayload,
} from '../types';
import { api, clearStoredToken, getStoredToken, setStoredToken } from './api';

export async function registerUser(payload: RegisterPayload): Promise<AuthUser> {
  const response = await api.post<AuthResponse>('/auth/register', payload);
  setStoredToken(response.data.data.token);
  return response.data.data.user;
}

export async function loginUser(payload: LoginPayload): Promise<AuthUser> {
  const response = await api.post<AuthResponse>('/auth/login', payload);
  setStoredToken(response.data.data.token);
  return response.data.data.user;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const response = await api.get<CurrentUserResponse>('/auth/me');
  return response.data.data.user;
}

export async function logoutUser(): Promise<void> {
  const hasToken = Boolean(getStoredToken());
  try {
    if (hasToken) {
      await api.post('/auth/logout');
    }
  } finally {
    clearStoredToken();
  }
}

export function hasStoredSession(): boolean {
  return Boolean(getStoredToken());
}
