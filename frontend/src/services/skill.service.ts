import {
  AddUserSkillPayload,
  CatalogSkill,
  SkillDetails,
  UpdateUserSkillPayload,
  UserSkillEntry,
} from '../types';
import { api } from './api';

export interface MySkillsData {
  offered: UserSkillEntry[];
  wanted: UserSkillEntry[];
  skills: UserSkillEntry[];
}

export async function browseSkills(params?: {
  search?: string;
  category?: string;
}): Promise<CatalogSkill[]> {
  const query: Record<string, string> = {};
  if (params?.search?.trim()) query.search = params.search.trim();
  if (params?.category && params.category !== 'ALL') query.category = params.category;

  const response = await api.get<{ success: boolean; data: { skills: CatalogSkill[] } }>(
    '/skills',
    { params: query }
  );
  return response.data.data.skills;
}

export async function fetchSkillDetails(skillId: string): Promise<SkillDetails> {
  const response = await api.get<{ success: boolean; data: { skill: SkillDetails } }>(
    `/skills/${skillId}`
  );
  return response.data.data.skill;
}

export async function fetchMySkills(): Promise<MySkillsData> {
  const response = await api.get<{ success: boolean; data: MySkillsData }>('/skills/me');
  return response.data.data;
}

export async function addMySkill(payload: AddUserSkillPayload): Promise<UserSkillEntry> {
  const response = await api.post<{
    success: boolean;
    message?: string;
    data: { userSkill: UserSkillEntry };
  }>('/skills/me', payload);
  return response.data.data.userSkill;
}

export async function updateMySkill(
  userSkillId: string,
  payload: UpdateUserSkillPayload
): Promise<UserSkillEntry> {
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { userSkill: UserSkillEntry };
  }>(`/skills/me/${userSkillId}`, payload);
  return response.data.data.userSkill;
}

export async function deleteMySkill(userSkillId: string): Promise<void> {
  await api.delete(`/skills/me/${userSkillId}`);
}
