import {
  MyProfileData,
  ProfileResponse,
  PublicStudentProfile,
  UpdateProfilePayload,
} from '../types';
import { api } from './api';

export async function fetchMyProfile(): Promise<MyProfileData> {
  const response = await api.get<ProfileResponse<MyProfileData>>('/profiles/me');
  return response.data.data.profile;
}

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<MyProfileData> {
  const response = await api.patch<ProfileResponse<MyProfileData>>('/profiles/me', payload);
  return response.data.data.profile;
}

export async function fetchPublicProfile(userId: string): Promise<PublicStudentProfile> {
  const response = await api.get<ProfileResponse<PublicStudentProfile>>(`/profiles/${userId}`);
  return response.data.data.profile;
}
