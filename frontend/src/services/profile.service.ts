import { IS_DEMO_MODE } from '../config/demo';
import {
  demoFetchMyProfile,
  demoFetchPublicProfile,
  demoUpdateMyProfile,
} from '../demo/demoStore';
import {
  MyProfileData,
  ProfileResponse,
  PublicStudentProfile,
  UpdateProfilePayload,
} from '../types';
import { api } from './api';

export async function fetchMyProfile(): Promise<MyProfileData> {
  if (IS_DEMO_MODE) {
    return demoFetchMyProfile();
  }
  const response = await api.get<ProfileResponse<MyProfileData>>('/profiles/me');
  return response.data.data.profile;
}

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<MyProfileData> {
  if (IS_DEMO_MODE) {
    return demoUpdateMyProfile(payload);
  }
  const response = await api.patch<ProfileResponse<MyProfileData>>('/profiles/me', payload);
  return response.data.data.profile;
}

export async function fetchPublicProfile(userId: string): Promise<PublicStudentProfile> {
  if (IS_DEMO_MODE) {
    return demoFetchPublicProfile(userId);
  }
  const response = await api.get<ProfileResponse<PublicStudentProfile>>(`/profiles/${userId}`);
  return response.data.data.profile;
}
