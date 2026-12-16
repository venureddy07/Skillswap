import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { SkillFormModal } from '../../components/skills/SkillFormModal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiErrorMessage } from '../../services/api';
import {
  browseSkills,
  deleteMySkill,
  fetchMySkills,
  MySkillsData,
} from '../../services/skill.service';
import { CatalogSkill, SkillType, UserSkillEntry } from '../../types';
import { formatProficiencyLevel, formatSkillCategory } from '../../utils/constants';

export const MySkillsPage: React.FC = () => {
  const [mySkills, setMySkills] = useState<MySkillsData>({
    offered: [],
    wanted: [],
    skills: [],
  });
  const [catalogSkills, setCatalogSkills] = useState<CatalogSkill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<UserSkillEntry | null>(null);
  const [defaultType, setDefaultType] = useState<SkillType>('TEACH');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [skillsData, catalog] = await Promise.all([fetchMySkills(), browseSkills()]);
      setMySkills(skillsData);
      setCatalogSkills(catalog);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your skills.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openAddModal = (type: SkillType) => {
    setEditingSkill(null);
    setDefaultType(type);
    setModalOpen(true);
  };

  const openEditModal = (entry: UserSkillEntry) => {
    setEditingSkill(entry);
    setDefaultType(entry.type);
    setModalOpen(true);
  };

  const handleDelete = async (entry: UserSkillEntry) => {
    setDeletingId(entry.id);
    setError(null);
    setStatusMessage(null);
    try {
      await deleteMySkill(entry.id);
      setStatusMessage(`Removed "${entry.skill.name}" from your skills.`);
      const refreshed = await fetchMySkills();
      setMySkills(refreshed);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to remove skill.'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleModalSuccess = (message: string) => {
    setStatusMessage(message);
    void fetchMySkills()
      .then((refreshed) => setMySkills(refreshed))
      .catch((err) => setError(extractApiErrorMessage(err, 'Unable to refresh skills.')));
  };

  const renderSkillSection = (
    title: string,
    subtitle: string,
    items: UserSkillEntry[],
    type: SkillType,
    badgeVariant: 'indigo' | 'blue'
  ) => {
    const Icon = type === 'TEACH' ? GraduationCap : BookOpen;

    return (
      <section aria-label={title} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                type === 'TEACH'
                  ? 'bg-brand-50 text-brand-600'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-navy-900">{title}</h2>
                <Badge variant={badgeVariant}>{items.length}</Badge>
              </div>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => openAddModal(type)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add {type === 'TEACH' ? 'Teaching' : 'Learning'} Skill
          </Button>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<Icon className="h-6 w-6" />}
            title={
              type === 'TEACH'
                ? 'No teaching skills added yet'
                : 'No learning goals added yet'
            }
            description={
              type === 'TEACH'
                ? 'Share skills you feel comfortable mentoring others in.'
                : 'List skills you would like to learn from fellow students.'
            }
            action={
              <Button size="sm" onClick={() => openAddModal(type)} leftIcon={<Plus className="h-4 w-4" />}>
                Add {type === 'TEACH' ? 'Skill I Can Teach' : 'Skill I Want to Learn'}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((entry) => (
              <Card key={entry.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-navy-900">{entry.skill.name}</h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Badge variant="slate">{formatSkillCategory(entry.skill.category)}</Badge>
                        <Badge variant={badgeVariant}>
                          {formatProficiencyLevel(entry.proficiency)}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {entry.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {entry.description}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs italic text-slate-400">No description provided.</p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditModal(entry)}
                    disabled={deletingId === entry.id}
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => void handleDelete(entry)}
                    isLoading={deletingId === entry.id}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Remove
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-64" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="indigo">Skill Portfolio</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            My Skills
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage what you can teach peers and what you want to learn next.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/explore">
            <Button variant="outline" size="sm" leftIcon={<Compass className="h-4 w-4" />}>
              Explore Skills
            </Button>
          </Link>
          <Button size="sm" onClick={() => openAddModal('TEACH')} leftIcon={<Plus className="h-4 w-4" />}>
            Add Skill
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadData()}>
            Retry
          </Button>
        </div>
      )}

      {renderSkillSection(
        'Skills I Can Teach',
        'Skills you are ready to mentor other students in.',
        mySkills.offered,
        'TEACH',
        'indigo'
      )}

      {renderSkillSection(
        'Skills I Want to Learn',
        'Skills you are looking to pick up through peer exchanges.',
        mySkills.wanted,
        'LEARN',
        'blue'
      )}

      <SkillFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleModalSuccess}
        catalogSkills={catalogSkills}
        editingSkill={editingSkill}
        defaultType={defaultType}
      />
    </div>
  );
};
