import { IS_DEMO_MODE } from '../config/demo';
import {
  demoAddMySkill,
  demoBrowseSkills,
  demoDeleteMySkill,
  demoFetchMySkills,
  demoFetchSkillDetails,
  demoUpdateMySkill,
} from '../demo/demoStore';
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
  if (IS_DEMO_MODE) {
    return demoBrowseSkills(params);
  }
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
  if (IS_DEMO_MODE) {
    return demoFetchSkillDetails(skillId);
  }
  const response = await api.get<{ success: boolean; data: { skill: SkillDetails } }>(
    `/skills/${skillId}`
  );
  return response.data.data.skill;
}

export async function fetchMySkills(): Promise<MySkillsData> {
  if (IS_DEMO_MODE) {
    return demoFetchMySkills();
  }
  const response = await api.get<{ success: boolean; data: MySkillsData }>('/skills/me');
  return response.data.data;
}

export async function addMySkill(payload: AddUserSkillPayload): Promise<UserSkillEntry> {
  if (IS_DEMO_MODE) {
    return demoAddMySkill(payload);
  }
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
  if (IS_DEMO_MODE) {
    return demoUpdateMySkill(userSkillId, payload);
  }
  const response = await api.patch<{
    success: boolean;
    message?: string;
    data: { userSkill: UserSkillEntry };
  }>(`/skills/me/${userSkillId}`, payload);
  return response.data.data.userSkill;
}

export async function deleteMySkill(userSkillId: string): Promise<void> {
  if (IS_DEMO_MODE) {
    demoDeleteMySkill(userSkillId);
    return;
  }
  await api.delete(`/skills/me/${userSkillId}`);
}
