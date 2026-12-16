import { IS_DEMO_MODE } from '../config/demo';
import {
  demoChangePassword,
  demoFetchSettings,
  demoUpdateSettings,
} from '../demo/demoStore';
import { AvailabilitySlotKey, StudentSettingsData } from '../types';
import { api, setStoredToken } from './api';

export async function fetchSettings(): Promise<StudentSettingsData> {
  if (IS_DEMO_MODE) {
    return demoFetchSettings();
  }
  const response = await api.get<{
    success: boolean;
    data: StudentSettingsData;
  }>('/settings');
  return response.data.data;
}

export async function updateSettings(payload: {
  timezone?: string;
  availabilitySlots?: AvailabilitySlotKey[];
}): Promise<StudentSettingsData> {
  if (IS_DEMO_MODE) {
    return demoUpdateSettings(payload);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: StudentSettingsData;
  }>('/settings', payload);
  return response.data.data;
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ updated: boolean; token: string }> {
  if (IS_DEMO_MODE) {
    return demoChangePassword(payload);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { updated: boolean; token: string };
  }>('/settings/password', payload);
  if (response.data.data?.token) {
    setStoredToken(response.data.data.token);
  }
  return response.data.data;
}
