import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Repeat,
  Send,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useRealtime } from '../../hooks/useRealtime';
import { extractApiErrorMessage } from '../../services/api';
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notification.service';
import { NotificationDto, NotificationsResponseData, NotificationType } from '../../types';

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'NEW_REQUEST':
      return <Send className="h-4 w-4 text-brand-600" />;
    case 'REQUEST_ACCEPTED':
      return <Check className="h-4 w-4 text-emerald-600" />;
    case 'REQUEST_REJECTED':
      return <XCircle className="h-4 w-4 text-rose-600" />;
    case 'NEW_MESSAGE':
      return <MessageSquare className="h-4 w-4 text-blue-600" />;
    case 'EXCHANGE_COMPLETED':
      return <Repeat className="h-4 w-4 text-brand-violet" />;
    case 'NEW_REVIEW':
      return <Star className="h-4 w-4 text-amber-500" />;
  }
}

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUnreadNotificationsCount, subscribeNotificationNew, subscribeReconnect } =
    useRealtime();

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NotificationsResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadNotifications = useCallback(
    async (currentPage: number, onlyUnread: boolean) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetchNotifications({
          page: currentPage,
          limit: 15,
          unreadOnly: onlyUnread,
        });
        setData(res);
        setUnreadNotificationsCount(res.unreadCount);
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Unable to load notifications.'));
      } finally {
        setIsLoading(false);
      }
    },
    [setUnreadNotificationsCount]
  );

  useEffect(() => {
    void loadNotifications(page, unreadOnly);
  }, [page, unreadOnly, loadNotifications]);

  useEffect(() => {
    const unsub = subscribeNotificationNew(({ notification, unreadCount }) => {
      setUnreadNotificationsCount(unreadCount);
      setData((prev) => {
        if (!prev) return prev;
        if (prev.pagination.page !== 1) return { ...prev, unreadCount };
        const alreadyPresent = prev.notifications.some((n) => n.id === notification.id);
        return {
          ...prev,
          unreadCount,
          notifications: alreadyPresent
            ? prev.notifications
            : [notification, ...prev.notifications],
        };
      });
    });

    const unsubReconnect = subscribeReconnect(() => {
      void loadNotifications(page, unreadOnly);
    });

    return () => {
      unsub();
      unsubReconnect();
    };
  }, [
    page,
    unreadOnly,
    subscribeNotificationNew,
    subscribeReconnect,
    setUnreadNotificationsCount,
    loadNotifications,
  ]);

  const handleMarkRead = async (item: NotificationDto, redirectUrl?: string | null) => {
    if (!item.isRead) {
      setBusyId(item.id);
      try {
        const res = await markNotificationRead(item.id);
        setUnreadNotificationsCount(res.unreadCount);
        setData((prev) =>
          prev
            ? {
                ...prev,
                unreadCount: res.unreadCount,
                notifications: unreadOnly
                  ? prev.notifications.filter((n) => n.id !== item.id)
                  : prev.notifications.map((n) => (n.id === item.id ? res.notification : n)),
              }
            : prev
        );
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Unable to mark notification as read.'));
      } finally {
        setBusyId(null);
      }
    }

    if (redirectUrl) {
      navigate(redirectUrl);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    setError(null);
    try {
      await markAllNotificationsRead();
      setUnreadNotificationsCount(0);
      await loadNotifications(1, unreadOnly);
      setPage(1);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to mark all notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId: string) => {
    setBusyId(notificationId);
    setError(null);
    try {
      const res = await deleteNotification(notificationId);
      setUnreadNotificationsCount(res.unreadCount);
      setData((prev) =>
        prev
          ? {
              ...prev,
              unreadCount: res.unreadCount,
              notifications: prev.notifications.filter((n) => n.id !== notificationId),
            }
          : prev
      );
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to delete notification.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Badge variant="indigo">Activity Centre</Badge>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              Notifications
            </h1>
            {data && data.unreadCount > 0 && (
              <Badge variant="violet">{data.unreadCount} unread</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Stay updated on exchange proposals, status changes, and new peer messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant={unreadOnly ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => {
              setUnreadOnly((prev) => !prev);
              setPage(1);
            }}
          >
            {unreadOnly ? 'Showing Unread Only' : 'Filter: Unread'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!data || data.unreadCount === 0}
            isLoading={markingAll}
            onClick={() => void handleMarkAllRead()}
            leftIcon={<CheckCheck className="h-4 w-4" />}
          >
            Mark all as read
          </Button>
        </div>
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadNotifications(page, unreadOnly)}
          >
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : !data || data.notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={unreadOnly ? 'No unread notifications' : 'You are all caught up'}
          description={
            unreadOnly
              ? 'Switch back to all notifications to view your earlier updates.'
              : 'Notifications will appear here when you receive exchange requests, updates, or new messages.'
          }
          action={
            unreadOnly ? (
              <Button variant="outline" size="sm" onClick={() => setUnreadOnly(false)}>
                Show All Notifications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {data.notifications.map((item) => (
              <Card
                key={item.id}
                padding="sm"
                className={`flex flex-col justify-between gap-3 transition-colors sm:flex-row sm:items-center ${
                  item.isRead
                    ? 'bg-white'
                    : 'border-brand-200 bg-brand-50/40'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleMarkRead(item, item.linkUrl)}
                  className="flex flex-1 items-start gap-3.5 text-left"
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs ring-1 ring-slate-200/80">
                    {getNotificationIcon(item.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!item.isRead && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-brand-600"
                          aria-label="Unread"
                        />
                      )}
                      <p className="text-sm font-bold text-navy-900">{item.title}</p>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{item.body}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  {!item.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => void handleMarkRead(item)}
                      leftIcon={<Check className="h-3.5 w-3.5" />}
                    >
                      Mark read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-slate-400 hover:text-rose-600"
                    disabled={busyId === item.id}
                    onClick={() => void handleDelete(item.id)}
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <p className="text-sm text-slate-600">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
