import { IS_DEMO_MODE } from '../config/demo';
import {
  demoFetchCurrentUser,
  demoHasSession,
  demoLogin,
  demoLoginAsPreset,
  demoLogout,
  demoRegister,
} from '../demo/demoStore';
import {
  AuthResponse,
  AuthUser,
  CurrentUserResponse,
  LoginPayload,
  RegisterPayload,
} from '../types';
import { api, clearStoredToken, getStoredToken, setStoredToken } from './api';

export async function registerUser(payload: RegisterPayload): Promise<AuthUser> {
  if (IS_DEMO_MODE) {
    return demoRegister(payload);
  }
  const response = await api.post<AuthResponse>('/auth/register', payload);
  setStoredToken(response.data.data.token);
  return response.data.data.user;
}

export async function loginUser(payload: LoginPayload): Promise<AuthUser> {
  if (IS_DEMO_MODE) {
    return demoLogin(payload);
  }
  const response = await api.post<AuthResponse>('/auth/login', payload);
  setStoredToken(response.data.data.token);
  return response.data.data.user;
}

export async function loginDemoPersona(userId: string): Promise<AuthUser> {
  return demoLoginAsPreset(userId);
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  if (IS_DEMO_MODE) {
    return demoFetchCurrentUser();
  }
  const response = await api.get<CurrentUserResponse>('/auth/me');
  return response.data.data.user;
}

export async function logoutUser(): Promise<void> {
  if (IS_DEMO_MODE) {
    demoLogout();
    return;
  }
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
  if (IS_DEMO_MODE) {
    return demoHasSession();
  }
  return Boolean(getStoredToken());
}
