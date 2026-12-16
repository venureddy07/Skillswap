import axios, { AxiosError } from 'axios';
import { DemoServiceError, IS_DEMO_MODE } from '../config/demo';
import { ApiErrorResponse, ApiHealthResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';
const TOKEN_STORAGE_KEY = 'skillswap_token';

type UnauthorizedCallback = () => void;
let onUnauthorizedCallback: UnauthorizedCallback | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedCallback | null): void {
  onUnauthorizedCallback = handler;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage failures in restricted browser contexts
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const isAuthCredentialEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthCredentialEndpoint) {
      clearStoredToken();
      onUnauthorizedCallback?.();
    }

    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (error instanceof DemoServiceError) {
    return error.message;
  }
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;
    if (data?.details) {
      const firstFieldErrors = Object.values(data.details).find(
        (messages) => Array.isArray(messages) && messages.length > 0
      );
      if (firstFieldErrors && firstFieldErrors[0]) {
        return firstFieldErrors[0];
      }
    }
    if (data?.message) {
      return data.message;
    }
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Please check your connection and try again.';
    }
    if (!error.response) {
      return 'Unable to reach the server. Please verify the backend API is running.';
    }
  }
  return fallback;
}

export async function checkApiHealth(): Promise<ApiHealthResponse> {
  if (IS_DEMO_MODE) {
    return {
      success: true,
      data: {
        service: 'skillswap-demo',
        version: 'v1-demo',
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
    };
  }
  const response = await api.get<ApiHealthResponse>('/health');
  return response.data;
}
