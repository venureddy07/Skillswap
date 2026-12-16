import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Calendar,
  Check,
  CheckCircle2,
  Inbox,
  Send,
  X,
} from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiErrorMessage } from '../../services/api';
import {
  acceptExchangeRequest,
  cancelExchangeRequest,
  fetchReceivedRequests,
  fetchSentRequests,
  rejectExchangeRequest,
} from '../../services/exchange.service';
import { ExchangeRequestDto, RequestStatus } from '../../types';
import { formatAcademicYear } from '../../utils/constants';

type RequestsTab = 'RECEIVED' | 'SENT';

function getRequestStatusBadge(status: RequestStatus) {
  switch (status) {
    case 'PENDING':
      return <Badge variant="amber">Pending</Badge>;
    case 'ACCEPTED':
      return <Badge variant="emerald">Accepted</Badge>;
    case 'COMPLETED':
      return <Badge variant="indigo">Completed</Badge>;
    case 'REJECTED':
      return <Badge variant="rose">Rejected</Badge>;
    case 'CANCELLED':
      return <Badge variant="slate">Cancelled</Badge>;
  }
}

export const ExchangeRequestsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<RequestsTab>('RECEIVED');
  const [receivedRequests, setReceivedRequests] = useState<ExchangeRequestDto[]>([]);
  const [sentRequests, setSentRequests] = useState<ExchangeRequestDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [received, sent] = await Promise.all([
        fetchReceivedRequests(),
        fetchSentRequests(),
      ]);
      setReceivedRequests(received);
      setSentRequests(sent);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load exchange requests.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleAccept = async (requestId: string) => {
    setProcessingId(requestId);
    setError(null);
    setStatusBanner(null);
    try {
      await acceptExchangeRequest(requestId);
      setStatusBanner('Exchange request accepted! An active exchange has been created.');
      await loadRequests();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to accept request.'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (requestId: string) => {
    setProcessingId(requestId);
    setError(null);
    setStatusBanner(null);
    try {
      await rejectExchangeRequest(requestId);
      setStatusBanner('Exchange request rejected.');
      await loadRequests();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to reject request.'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancel = async (requestId: string) => {
    setProcessingId(requestId);
    setError(null);
    setStatusBanner(null);
    try {
      await cancelExchangeRequest(requestId);
      setStatusBanner('Exchange request cancelled.');
      await loadRequests();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to cancel request.'));
    } finally {
      setProcessingId(null);
    }
  };

  const receivedPendingCount = receivedRequests.filter((r) => r.status === 'PENDING').length;
  const sentPendingCount = sentRequests.filter((r) => r.status === 'PENDING').length;
  const displayedRequests = activeTab === 'RECEIVED' ? receivedRequests : sentRequests;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="indigo">Peer Proposals</Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Exchange Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review incoming skill swap proposals and track requests you have sent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/matches">
            <Button variant="outline" size="sm">
              Find Matches
            </Button>
          </Link>
          <Link to="/exchanges">
            <Button variant="secondary" size="sm">
              My Exchanges
            </Button>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('RECEIVED')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'RECEIVED'
              ? 'border-brand-600 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
          }`}
        >
          <Inbox className="h-4 w-4" />
          <span>Received Requests</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              activeTab === 'RECEIVED'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {receivedRequests.length}
            {receivedPendingCount > 0 ? ` (${receivedPendingCount} pending)` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('SENT')}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'SENT'
              ? 'border-brand-600 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-navy-700 hover:bg-slate-50'
          }`}
        >
          <Send className="h-4 w-4" />
          <span>Sent Requests</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              activeTab === 'SENT'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {sentRequests.length}
            {sentPendingCount > 0 ? ` (${sentPendingCount} pending)` : ''}
          </span>
        </button>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusBanner}</span>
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
          <Button variant="outline" size="sm" onClick={() => void loadRequests()}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : displayedRequests.length === 0 ? (
        <EmptyState
          icon={activeTab === 'RECEIVED' ? <Inbox className="h-6 w-6" /> : <Send className="h-6 w-6" />}
          title={
            activeTab === 'RECEIVED'
              ? 'No received exchange requests yet'
              : 'No sent exchange requests yet'
          }
          description={
            activeTab === 'RECEIVED'
              ? 'When other students invite you to trade skills, their proposals will appear here.'
              : 'Browse recommended matches or student profiles to propose a skill exchange.'
          }
          action={
            <Link to="/matches">
              <Button size="sm">Browse Recommended Matches</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {displayedRequests.map((req) => {
            const peer = activeTab === 'RECEIVED' ? req.sender : req.receiver;
            const peerProfile = peer.profile;
            const peerName = peerProfile?.fullName ?? 'Student';
            const isProcessing = processingId === req.id;

            // From logged-in user's perspective:
            // On RECEIVED tab: sender teaches skillOffered -> I learn skillOffered; I teach skillRequested
            // On SENT tab: I teach skillOffered -> I learn skillRequested
            const youTeach = activeTab === 'SENT' ? req.skillOffered.name : req.skillRequested.name;
            const youLearn = activeTab === 'SENT' ? req.skillRequested.name : req.skillOffered.name;

            return (
              <Card key={req.id} className="space-y-4">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3.5">
                    <Avatar name={peerName} src={peerProfile?.avatarUrl} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/students/${peer.id}`}
                          className="text-base font-bold text-navy-900 hover:text-brand-600"
                        >
                          {peerName}
                        </Link>
                        {getRequestStatusBadge(req.status)}
                      </div>
                      {peerProfile && (
                        <p className="mt-0.5 text-xs text-slate-600">
                          {peerProfile.college} · {peerProfile.course} ·{' '}
                          {formatAcademicYear(peerProfile.yearOfStudy)}
                        </p>
                      )}
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <Calendar className="h-3.5 w-3.5" />
                        Requested{' '}
                        {new Date(req.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">You teach: {youTeach}</Badge>
                    <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
                    <Badge variant="blue">You learn: {youLearn}</Badge>
                  </div>
                </div>

                {req.message && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm text-navy-800">
                    {req.message}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <Link
                    to={`/students/${peer.id}`}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    View Student Profile
                  </Link>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeTab === 'RECEIVED' && req.status === 'PENDING' && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          disabled={isProcessing}
                          onClick={() => void handleReject(req.id)}
                          leftIcon={<X className="h-4 w-4" />}
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          isLoading={isProcessing}
                          onClick={() => void handleAccept(req.id)}
                          leftIcon={<Check className="h-4 w-4" />}
                        >
                          Accept
                        </Button>
                      </>
                    )}

                    {activeTab === 'SENT' && req.status === 'PENDING' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        isLoading={isProcessing}
                        onClick={() => void handleCancel(req.id)}
                        leftIcon={<X className="h-4 w-4" />}
                      >
                        Cancel Request
                      </Button>
                    )}

                    {req.exchange && (
                      <Link to={`/exchanges/${req.exchange.id}`}>
                        <Button variant="secondary" size="sm">
                          View Exchange
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
