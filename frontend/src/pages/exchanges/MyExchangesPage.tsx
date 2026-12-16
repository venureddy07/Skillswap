import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Repeat,
} from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { extractApiErrorMessage } from '../../services/api';
import { fetchMyExchanges } from '../../services/exchange.service';
import { ExchangeDto, ExchangeStatus } from '../../types';
import { formatAcademicYear } from '../../utils/constants';

type ExchangeFilter = 'ALL' | ExchangeStatus;

function getExchangeStatusBadge(status: ExchangeStatus) {
  switch (status) {
    case 'ACTIVE':
      return <Badge variant="emerald">Active</Badge>;
    case 'COMPLETED':
      return <Badge variant="indigo">Completed</Badge>;
    case 'CANCELLED':
      return <Badge variant="slate">Cancelled</Badge>;
  }
}

export const MyExchangesPage: React.FC = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState<ExchangeFilter>('ALL');
  const [exchanges, setExchanges] = useState<ExchangeDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadExchanges = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMyExchanges();
      setExchanges(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your exchanges.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExchanges();
  }, [loadExchanges]);

  const counts = {
    ALL: exchanges.length,
    ACTIVE: exchanges.filter((e) => e.status === 'ACTIVE').length,
    COMPLETED: exchanges.filter((e) => e.status === 'COMPLETED').length,
    CANCELLED: exchanges.filter((e) => e.status === 'CANCELLED').length,
  };

  const filteredExchanges =
    filter === 'ALL' ? exchanges : exchanges.filter((e) => e.status === filter);

  const filterTabs: Array<{ value: ExchangeFilter; label: string }> = [
    { value: 'ALL', label: 'All' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="violet">Active &amp; Past Swaps</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            My Exchanges
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your ongoing, completed, and cancelled skill exchanges.
          </p>
        </div>

        <Link to="/exchange-requests">
          <Button variant="outline" size="sm">
            Exchange Requests
          </Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {filterTabs.map((tab) => {
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {counts[tab.value]}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadExchanges()}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : filteredExchanges.length === 0 ? (
        <EmptyState
          icon={<Repeat className="h-6 w-6" />}
          title={filter === 'ALL' ? 'No skill exchanges yet' : `No ${filter.toLowerCase()} exchanges`}
          description="Accept an incoming exchange request or wait for a peer to accept your proposal."
          action={
            <Link to="/exchange-requests">
              <Button size="sm">View Exchange Requests</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredExchanges.map((ex) => {
            const isStudentA = user?.id === ex.studentAId;
            const partner = isStudentA ? ex.studentB : ex.studentA;
            const partnerProfile = partner.profile;
            const partnerName = partnerProfile?.fullName ?? 'Student';
            const youTeach = isStudentA ? ex.skillA.name : ex.skillB.name;
            const youLearn = isStudentA ? ex.skillB.name : ex.skillA.name;

            return (
              <Card key={ex.id} interactive className="flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={partnerName} src={partnerProfile?.avatarUrl} size="md" />
                      <div>
                        <h2 className="text-base font-bold text-navy-900">{partnerName}</h2>
                        {partnerProfile && (
                          <p className="text-xs text-slate-600">
                            {partnerProfile.college} · {partnerProfile.course} ·{' '}
                            {formatAcademicYear(partnerProfile.yearOfStudy)}
                          </p>
                        )}
                      </div>
                    </div>
                    {getExchangeStatusBadge(ex.status)}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <Badge variant="indigo">You teach: {youTeach}</Badge>
                    <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
                    <Badge variant="blue">You learn: {youLearn}</Badge>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Started{' '}
                    {new Date(ex.startedAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {ex.completedAt && (
                      <>
                        {' · '}Completed{' '}
                        {new Date(ex.completedAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <Link
                    to={`/students/${partner.id}`}
                    className="text-xs font-semibold text-slate-600 hover:text-brand-600"
                  >
                    Partner Profile
                  </Link>
                  <Link to={`/exchanges/${ex.id}`}>
                    <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View Details
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
