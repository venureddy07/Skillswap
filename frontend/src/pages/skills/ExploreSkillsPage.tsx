import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { SkillFormModal } from '../../components/skills/SkillFormModal';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiErrorMessage } from '../../services/api';
import { browseSkills, fetchSkillDetails } from '../../services/skill.service';
import { CatalogSkill, SkillDetails } from '../../types';
import {
  formatAcademicYear,
  formatProficiencyLevel,
  formatSkillCategory,
  SKILL_CATEGORIES,
} from '../../utils/constants';

export const ExploreSkillsPage: React.FC = () => {
  const [skills, setSkills] = useState<CatalogSkill[]>([]);
  const [allCatalogSkills, setAllCatalogSkills] = useState<CatalogSkill[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Skill detail modal state
  const [selectedSkillDetail, setSelectedSkillDetail] = useState<SkillDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Quick-add skill modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [quickAddSkillId, setQuickAddSkillId] = useState<string>('');

  const loadSkills = useCallback(async (search: string, category: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await browseSkills({ search, category });
      setSkills(data);
      if (!search.trim() && category === 'ALL') {
        setAllCatalogSkills(data);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load skills catalog.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSkills(searchInput, selectedCategory);
    }, 200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, selectedCategory, loadSkills]);

  const handleOpenDetails = async (skillId: string) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setSelectedSkillDetail(null);
    try {
      const details = await fetchSkillDetails(skillId);
      setSelectedSkillDetail(details);
    } catch (err) {
      setDetailError(extractApiErrorMessage(err, 'Unable to load skill details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenQuickAdd = (skillId: string) => {
    setQuickAddSkillId(skillId);
    setAddModalOpen(true);
  };

  const handleQuickAddSuccess = (message: string) => {
    setStatusMessage(message);
    void loadSkills(searchInput, selectedCategory);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSelectedCategory('ALL');
  };

  const categoryOptions = [
    { value: 'ALL', label: 'All Categories' },
    ...SKILL_CATEGORIES,
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="violet">Skill Directory</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Explore Skills
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Discover skills offered and wanted across the SkillSwap student community.
          </p>
        </div>

        <Link to="/my-skills">
          <Button size="sm" leftIcon={<BookOpen className="h-4 w-4" />}>
            Manage My Skills
          </Button>
        </Link>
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

      {/* Search and Category Filters */}
      <Card padding="sm">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <Input
              aria-label="Search skills"
              placeholder="Search skills by name (e.g., Python, Figma, Marketing)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              rightElement={
                searchInput ? (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="rounded-lg p-1 text-slate-400 hover:text-navy-700"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <Search className="h-4 w-4 text-slate-400" />
                )
              }
            />
          </div>

          <div className="sm:col-span-5">
            <Select
              aria-label="Filter by category"
              options={categoryOptions}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadSkills(searchInput, selectedCategory)}
          >
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : skills.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="No matching skills found"
          description="Try clearing your search keyword or switching to a different category."
          action={
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <Card key={skill.id} interactive className="flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="slate">{formatSkillCategory(skill.category)}</Badge>
                    <h2 className="mt-2.5 text-lg font-bold text-navy-900">{skill.name}</h2>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="indigo">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {skill.teachersCount} teaching
                  </Badge>
                  <Badge variant="blue">
                    <BookOpen className="h-3.5 w-3.5" />
                    {skill.learnersCount} learning
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleOpenDetails(skill.id)}
                  leftIcon={<Users className="h-4 w-4" />}
                >
                  View Details
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenQuickAdd(skill.id)}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Add
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Skill Details Modal */}
      {detailModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="skill-detail-title"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                {selectedSkillDetail ? (
                  <>
                    <Badge variant="violet">
                      {formatSkillCategory(selectedSkillDetail.category)}
                    </Badge>
                    <h2
                      id="skill-detail-title"
                      className="mt-2 text-2xl font-extrabold text-navy-900"
                    >
                      {selectedSkillDetail.name}
                    </h2>
                  </>
                ) : (
                  <h2 id="skill-detail-title" className="text-xl font-bold text-navy-900">
                    Skill Details
                  </h2>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-700"
                aria-label="Close skill details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="mt-6 space-y-3">
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </div>
            ) : detailError ? (
              <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {detailError}
              </div>
            ) : selectedSkillDetail ? (
              <div className="mt-6 space-y-6">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
                    <GraduationCap className="h-4 w-4 text-brand-600" />
                    Students Offering to Teach ({selectedSkillDetail.teachersCount})
                  </h3>
                  {selectedSkillDetail.teachers.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">
                      No students are currently offering this skill.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {selectedSkillDetail.teachers.map(
                        (item) =>
                          item.student && (
                            <div
                              key={item.userSkillId}
                              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center"
                            >
                              <div className="flex items-start gap-3">
                                <Avatar
                                  name={item.student.fullName}
                                  src={item.student.avatarUrl}
                                  size="sm"
                                />
                                <div>
                                  <Link
                                    to={`/students/${item.student.userId}`}
                                    className="text-sm font-bold text-navy-900 hover:text-brand-600"
                                    onClick={() => setDetailModalOpen(false)}
                                  >
                                    {item.student.fullName}
                                  </Link>
                                  <p className="text-xs text-slate-600">
                                    {item.student.college} · {item.student.course} ·{' '}
                                    {formatAcademicYear(item.student.yearOfStudy)}
                                  </p>
                                  {item.description && (
                                    <p className="mt-1 text-xs text-slate-600">
                                      {item.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="indigo">
                                  {formatProficiencyLevel(item.proficiency)}
                                </Badge>
                                <Link
                                  to={`/students/${item.student.userId}`}
                                  onClick={() => setDetailModalOpen(false)}
                                >
                                  <Button variant="outline" size="sm">
                                    Profile
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          )
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
                    <BookOpen className="h-4 w-4 text-blue-600" />
                    Students Wanting to Learn ({selectedSkillDetail.learnersCount})
                  </h3>
                  {selectedSkillDetail.learners.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">
                      No students are currently listing this skill as a learning goal.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {selectedSkillDetail.learners.map(
                        (item) =>
                          item.student && (
                            <div
                              key={item.userSkillId}
                              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center"
                            >
                              <div className="flex items-start gap-3">
                                <Avatar
                                  name={item.student.fullName}
                                  src={item.student.avatarUrl}
                                  size="sm"
                                />
                                <div>
                                  <Link
                                    to={`/students/${item.student.userId}`}
                                    className="text-sm font-bold text-navy-900 hover:text-brand-600"
                                    onClick={() => setDetailModalOpen(false)}
                                  >
                                    {item.student.fullName}
                                  </Link>
                                  <p className="text-xs text-slate-600">
                                    {item.student.college} · {item.student.course} ·{' '}
                                    {formatAcademicYear(item.student.yearOfStudy)}
                                  </p>
                                  {item.description && (
                                    <p className="mt-1 text-xs text-slate-600">
                                      {item.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="blue">
                                  {formatProficiencyLevel(item.proficiency)}
                                </Badge>
                                <Link
                                  to={`/students/${item.student.userId}`}
                                  onClick={() => setDetailModalOpen(false)}
                                >
                                  <Button variant="outline" size="sm">
                                    Profile
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          )
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <SkillFormModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={handleQuickAddSuccess}
        catalogSkills={allCatalogSkills.length > 0 ? allCatalogSkills : skills}
        defaultSkillId={quickAddSkillId}
      />
    </div>
  );
};
