import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, BookOpen, GraduationCap, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { extractApiErrorMessage } from '../../services/api';
import { addMySkill, updateMySkill } from '../../services/skill.service';
import { CatalogSkill, ProficiencyLevel, SkillType, UserSkillEntry } from '../../types';
import { formatSkillCategory, PROFICIENCY_LEVELS } from '../../utils/constants';

const skillFormSchema = z.object({
  skillId: z.string().uuid('Please select a skill'),
  type: z.enum(['TEACH', 'LEARN']),
  proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  description: z.string().trim().max(500, 'Description must be 500 characters or fewer'),
});

type SkillFormValues = z.infer<typeof skillFormSchema>;

interface SkillFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
  catalogSkills: CatalogSkill[];
  editingSkill?: UserSkillEntry | null;
  defaultType?: SkillType;
  defaultSkillId?: string;
}

export const SkillFormModal: React.FC<SkillFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  catalogSkills,
  editingSkill = null,
  defaultType = 'TEACH',
  defaultSkillId = '',
}) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = Boolean(editingSkill);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SkillFormValues>({
    resolver: zodResolver(skillFormSchema),
    defaultValues: {
      skillId: '',
      type: defaultType,
      proficiency: 'INTERMEDIATE',
      description: '',
    },
  });

  const selectedType = watch('type');

  useEffect(() => {
    if (!isOpen) return;
    setApiError(null);

    if (editingSkill) {
      reset({
        skillId: editingSkill.skillId,
        type: editingSkill.type,
        proficiency: editingSkill.proficiency,
        description: editingSkill.description ?? '',
      });
    } else {
      reset({
        skillId: defaultSkillId || (catalogSkills[0]?.id ?? ''),
        type: defaultType,
        proficiency: defaultType === 'TEACH' ? 'INTERMEDIATE' : 'BEGINNER',
        description: '',
      });
    }
  }, [isOpen, editingSkill, defaultType, defaultSkillId, catalogSkills, reset]);

  if (!isOpen) return null;

  const skillOptions = catalogSkills.map((skill) => ({
    value: skill.id,
    label: `${skill.name} (${formatSkillCategory(skill.category)})`,
  }));

  const onSubmit = async (values: SkillFormValues) => {
    setApiError(null);
    const cleanedDescription = values.description.trim() ? values.description.trim() : null;

    try {
      if (editingSkill) {
        await updateMySkill(editingSkill.id, {
          type: values.type as SkillType,
          proficiency: values.proficiency as ProficiencyLevel,
          description: cleanedDescription,
        });
        onSuccess(`Updated "${editingSkill.skill.name}" successfully.`);
      } else {
        const created = await addMySkill({
          skillId: values.skillId,
          type: values.type as SkillType,
          proficiency: values.proficiency as ProficiencyLevel,
          description: cleanedDescription,
        });
        onSuccess(`Added "${created.skill.name}" to your profile.`);
      }
      onClose();
    } catch (error) {
      setApiError(extractApiErrorMessage(error, 'Unable to save skill. Please try again.'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="skill-modal-title" className="text-xl font-extrabold text-navy-900">
              {isEditing ? `Edit ${editingSkill?.skill.name}` : 'Add a Skill'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isEditing
                ? 'Update your skill list, proficiency level, or notes.'
                : 'Choose a skill you can teach peers or a skill you want to learn.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-700"
            aria-label="Close skill form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          {/* Skill Selector */}
          <Select
            label="Skill"
            options={skillOptions}
            placeholder="Select a skill"
            disabled={isEditing || skillOptions.length === 0}
            error={errors.skillId?.message}
            {...register('skillId')}
          />

          {/* Skill Type: Offered vs Wanted */}
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-navy-800">Skill Type</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setValue('type', 'TEACH', { shouldValidate: true })}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  selectedType === 'TEACH'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                Offered (Teach)
              </button>

              <button
                type="button"
                onClick={() => setValue('type', 'LEARN', { shouldValidate: true })}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  selectedType === 'LEARN'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-100'
                    : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Wanted (Learn)
              </button>
            </div>
            {errors.type?.message && (
              <p className="text-xs font-medium text-rose-600">{errors.type.message}</p>
            )}
          </div>

          {/* Proficiency Level */}
          <Select
            label="Proficiency Level"
            options={PROFICIENCY_LEVELS}
            error={errors.proficiency?.message}
            {...register('proficiency')}
          />

          {/* Description */}
          <Textarea
            label="Short Description (optional)"
            rows={3}
            placeholder={
              selectedType === 'TEACH'
                ? 'Topics you can cover, projects built, or how you like to mentor.'
                : 'What specific concepts or goals you want to focus on.'
            }
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              {isEditing ? 'Save Changes' : 'Add Skill'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
