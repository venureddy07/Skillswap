import { Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addMySkill,
  browseSkills,
  deleteMySkill,
  getMySkills,
  getSkillById,
  updateMySkill,
} from '../services/skill.service';
import {
  AddUserSkillInput,
  BrowseSkillsQuery,
  UpdateUserSkillInput,
} from '../validators/skill.validator';

export const listSkills = asyncHandler(async (req: Request, res: Response) => {
  const skills = await browseSkills(req.query as BrowseSkillsQuery);

  res.status(200).json({
    success: true,
    data: { skills },
  });
});

export const getSkillDetails = asyncHandler(async (req: Request, res: Response) => {
  const skill = await getSkillById(String(req.params.skillId));

  res.status(200).json({
    success: true,
    data: { skill },
  });
});

export const listMySkills = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const result = await getMySkills(req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const createMySkill = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const userSkill = await addMySkill(req.user.id, req.body as AddUserSkillInput);

  res.status(201).json({
    success: true,
    message: 'Skill added to your profile.',
    data: { userSkill },
  });
});

export const patchMySkill = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  const userSkill = await updateMySkill(
    req.user.id,
    String(req.params.userSkillId),
    req.body as UpdateUserSkillInput
  );

  res.status(200).json({
    success: true,
    message: 'Skill updated successfully.',
    data: { userSkill },
  });
});

export const removeMySkill = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401);
  }

  await deleteMySkill(req.user.id, String(req.params.userSkillId));

  res.status(200).json({
    success: true,
    message: 'Skill removed from your profile.',
  });
});
