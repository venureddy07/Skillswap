import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  Check,
  CheckCheck,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { useRealtime } from '../../hooks/useRealtime';
import { extractApiErrorMessage } from '../../services/api';
import { fetchMyExchanges } from '../../services/exchange.service';
import {
  createOrGetConversation,
  fetchConversationMessages,
  fetchConversations,
  markConversationRead,
  sendMessageRest,
} from '../../services/message.service';
import { ConversationDto, ExchangeDto, MessageDto } from '../../types';
import { formatAcademicYear } from '../../utils/constants';

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatConversationDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const {
    connectionStatus,
    joinConversation,
    leaveConversation,
    sendSocketMessage,
    subscribeMessageNew,
    subscribeConversationRead,
    subscribeConversationActivity,
    subscribeReconnect,
  } = useRealtime();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialConversationParam = searchParams.get('conversationId');

  const [conversations, setConversations] = useState<ConversationDto[]>([]);
  const [eligibleExchanges, setEligibleExchanges] = useState<ExchangeDto[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversationParam
  );
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(initialConversationParam));

  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [messagePage, setMessagePage] = useState(1);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [startingPartnerId, setStartingPartnerId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef<string | null>(activeConversationId);
  activeIdRef.current = activeConversationId;

  const loadConversationsAndExchanges = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const [convList, myExchanges] = await Promise.all([
        fetchConversations(),
        fetchMyExchanges(),
      ]);
      setConversations(convList);
      setEligibleExchanges(
        myExchanges.filter((e) => e.status === 'ACTIVE' || e.status === 'COMPLETED')
      );

      setActiveConversationId((prev) => {
        if (prev && convList.some((c) => c.id === prev)) return prev;
        if (initialConversationParam && convList.some((c) => c.id === initialConversationParam)) {
          return initialConversationParam;
        }
        return convList[0]?.id ?? null;
      });
    } catch (err) {
      setListError(extractApiErrorMessage(err, 'Unable to load your conversations.'));
    } finally {
      setLoadingList(false);
    }
  }, [initialConversationParam]);

  useEffect(() => {
    void loadConversationsAndExchanges();
  }, [loadConversationsAndExchanges]);

  const markAsReadSafe = useCallback(async (conversationId: string) => {
    try {
      await markConversationRead(conversationId);
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
    } catch {
      // Ignore transient read errors
    }
  }, []);

  const loadActiveMessages = useCallback(
    async (conversationId: string) => {
      setLoadingMessages(true);
      setChatError(null);
      try {
        const res = await fetchConversationMessages(conversationId, { page: 1, limit: 30 });
        setMessages(res.messages);
        setMessagePage(1);
        setHasMoreOlder(res.pagination.hasMoreOlder);
        await markAsReadSafe(conversationId);
      } catch (err) {
        setChatError(extractApiErrorMessage(err, 'Unable to load messages for this conversation.'));
      } finally {
        setLoadingMessages(false);
      }
    },
    [markAsReadSafe]
  );

  // Load message history when active conversation changes
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }

    void loadActiveMessages(activeConversationId);
  }, [activeConversationId, loadActiveMessages]);

  // Join/leave Socket.IO room when socket connection or active conversation changes
  useEffect(() => {
    if (!activeConversationId || connectionStatus !== 'connected') {
      return;
    }

    void joinConversation(activeConversationId);

    return () => {
      leaveConversation(activeConversationId);
    };
  }, [activeConversationId, connectionStatus, joinConversation, leaveConversation]);

  // Auto-scroll when message count increases on page 1
  useEffect(() => {
    if (messagePage === 1 && messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, messagePage]);

  // Real-time incoming messages
  useEffect(() => {
    const unsubMsg = subscribeMessageNew(({ message }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === message.conversationId);
        if (!exists) return prev;
        const updated = prev.map((c) => {
          if (c.id !== message.conversationId) return c;
          const isIncoming = message.senderId !== user?.id;
          const isCurrentlyOpen = activeIdRef.current === message.conversationId;
          return {
            ...c,
            latestMessage: message,
            lastMessageAt: message.createdAt,
            unreadCount: isIncoming && !isCurrentlyOpen ? c.unreadCount + 1 : 0,
          };
        });
        return updated.sort((a, b) => {
          const tA = new Date(a.lastMessageAt ?? a.updatedAt).getTime();
          const tB = new Date(b.lastMessageAt ?? b.updatedAt).getTime();
          return tB - tA;
        });
      });

      if (activeIdRef.current === message.conversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        if (message.senderId !== user?.id) {
          void markAsReadSafe(message.conversationId);
        }
      }
    });

    const unsubActivity = subscribeConversationActivity(({ conversationId, latestMessage }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conversationId);
        if (!exists) {
          void loadConversationsAndExchanges();
          return prev;
        }
        const updated = prev.map((c) => {
          if (c.id !== conversationId) return c;
          const isCurrentlyOpen = activeIdRef.current === conversationId;
          const isIncoming = latestMessage.senderId !== user?.id;
          return {
            ...c,
            latestMessage,
            lastMessageAt: latestMessage.createdAt,
            unreadCount:
              isIncoming && !isCurrentlyOpen && c.latestMessage?.id !== latestMessage.id
                ? c.unreadCount + 1
                : isCurrentlyOpen
                  ? 0
                  : c.unreadCount,
          };
        });
        return updated.sort((a, b) => {
          const tA = new Date(a.lastMessageAt ?? a.updatedAt).getTime();
          const tB = new Date(b.lastMessageAt ?? b.updatedAt).getTime();
          return tB - tA;
        });
      });
    });

    const unsubRead = subscribeConversationRead(({ conversationId, readerId, readAt }) => {
      if (activeIdRef.current === conversationId && readerId !== user?.id) {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId === user?.id && !m.isRead ? { ...m, isRead: true, readAt } : m
          )
        );
      }
    });

    const unsubReconnect = subscribeReconnect(() => {
      void loadConversationsAndExchanges();
      if (activeIdRef.current) {
        void joinConversation(activeIdRef.current);
        void loadActiveMessages(activeIdRef.current);
      }
    });

    return () => {
      unsubMsg();
      unsubActivity();
      unsubRead();
      unsubReconnect();
    };
  }, [
    user?.id,
    subscribeMessageNew,
    subscribeConversationActivity,
    subscribeConversationRead,
    subscribeReconnect,
    markAsReadSafe,
    loadConversationsAndExchanges,
    joinConversation,
    loadActiveMessages,
  ]);

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setMobileShowChat(true);
    setSearchParams({ conversationId });
    setComposerError(null);
  };

  const handleLoadOlder = async () => {
    if (!activeConversationId || loadingOlder || !hasMoreOlder) return;
    setLoadingOlder(true);
    try {
      const nextPage = messagePage + 1;
      const res = await fetchConversationMessages(activeConversationId, {
        page: nextPage,
        limit: 30,
      });
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const olderUnique = res.messages.filter((m) => !existingIds.has(m.id));
        return [...olderUnique, ...prev];
      });
      setMessagePage(nextPage);
      setHasMoreOlder(res.pagination.hasMoreOlder);
    } catch (err) {
      setChatError(extractApiErrorMessage(err, 'Unable to load older messages.'));
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleStartConversation = async (participantId: string, exchangeId: string) => {
    setStartingPartnerId(participantId);
    setListError(null);
    try {
      const res = await createOrGetConversation({ participantId, exchangeId });
      await loadConversationsAndExchanges();
      handleSelectConversation(res.conversation.id);
    } catch (err) {
      setListError(extractApiErrorMessage(err, 'Unable to start conversation.'));
    } finally {
      setStartingPartnerId(null);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversationId || sending) return;

    const trimmed = draft.trim();
    if (!trimmed) {
      setComposerError('Please enter a message before sending.');
      return;
    }
    if (trimmed.length > 2000) {
      setComposerError('Message must be 2000 characters or fewer.');
      return;
    }

    setSending(true);
    setComposerError(null);

    try {
      let sentMsg: MessageDto;
      if (connectionStatus === 'connected') {
        try {
          sentMsg = await sendSocketMessage(activeConversationId, trimmed);
        } catch {
          // Reliable REST fallback if socket transport drops mid-send
          sentMsg = await sendMessageRest(activeConversationId, trimmed);
        }
      } else {
        sentMsg = await sendMessageRest(activeConversationId, trimmed);
      }

      setDraft('');
      setMessages((prev) => (prev.some((m) => m.id === sentMsg.id) ? prev : [...prev, sentMsg]));
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === activeConversationId
              ? { ...c, latestMessage: sentMsg, lastMessageAt: sentMsg.createdAt }
              : c
          )
          .sort((a, b) => {
            const tA = new Date(a.lastMessageAt ?? a.updatedAt).getTime();
            const tB = new Date(b.lastMessageAt ?? b.updatedAt).getTime();
            return tB - tA;
          })
      );
    } catch (err) {
      setComposerError(extractApiErrorMessage(err, 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversations.find((c) => c.id === activeConversationId) ?? null;

  // Exchange partners who do not yet have a conversation
  const existingPartnerIds = new Set(
    conversations.map((c) => c.otherParticipant?.userId).filter(Boolean)
  );
  const partnersWithoutConversation = eligibleExchanges.reduce<
    Array<{
      partnerId: string;
      fullName: string;
      avatarUrl?: string | null;
      exchangeId: string;
      skillsLabel: string;
    }>
  >((acc, ex) => {
    const isA = ex.studentAId === user?.id;
    const partner = isA ? ex.studentB : ex.studentA;
    if (
      !existingPartnerIds.has(partner.id) &&
      !acc.some((item) => item.partnerId === partner.id)
    ) {
      acc.push({
        partnerId: partner.id,
        fullName: partner.profile?.fullName ?? 'Student',
        avatarUrl: partner.profile?.avatarUrl,
        exchangeId: ex.id,
        skillsLabel: `${ex.skillA.name} ↔ ${ex.skillB.name}`,
      });
    }
    return acc;
  }, []);

  const renderConnectionBadge = () => {
    if (connectionStatus === 'connected') {
      return (
        <Badge variant="emerald">
          <Wifi className="h-3 w-3" />
          Live
        </Badge>
      );
    }
    if (connectionStatus === 'connecting') {
      return (
        <Badge variant="amber">
          <RefreshCw className="h-3 w-3 animate-spin" />
          Connecting
        </Badge>
      );
    }
    return (
      <Badge variant="slate">
        <WifiOff className="h-3 w-3" />
        Offline (REST fallback)
      </Badge>
    );
  };

  if (loadingList) {
    return (
      <div className="grid gap-4 md:grid-cols-12">
        <Skeleton className="h-[540px] rounded-2xl md:col-span-4" />
        <Skeleton className="h-[540px] rounded-2xl md:col-span-8" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="indigo">Peer Messaging</Badge>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-navy-900">
            Messages
          </h1>
        </div>
        {renderConnectionBadge()}
      </div>

      {listError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{listError}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadConversationsAndExchanges()}>
            Retry
          </Button>
        </div>
      )}

      {conversations.length === 0 && partnersWithoutConversation.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No conversations yet"
          description="Conversations unlock once an exchange request is accepted. Browse your matches or exchanges to connect with a peer."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/exchanges">
                <Button variant="outline" size="sm">
                  My Exchanges
                </Button>
              </Link>
              <Link to="/matches">
                <Button size="sm">Find Matches</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <Card padding="none" className="grid min-h-[560px] overflow-hidden md:grid-cols-12">
          {/* Conversation Sidebar */}
          <aside
            className={`border-r border-slate-200 bg-slate-50/50 md:col-span-4 md:flex md:flex-col ${
              mobileShowChat ? 'hidden' : 'flex flex-col'
            }`}
          >
            <div className="border-b border-slate-200/80 bg-white px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Conversations ({conversations.length})
              </p>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {conversations.map((conv) => {
                const partner = conv.otherParticipant;
                const name = partner?.fullName ?? 'Student';
                const active = conv.id === activeConversationId;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      active ? 'bg-brand-50/90' : 'hover:bg-white'
                    }`}
                  >
                    <Avatar name={name} src={partner?.avatarUrl} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-navy-900">{name}</p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatConversationDate(conv.latestMessage?.createdAt ?? conv.createdAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-slate-600">
                          {conv.latestMessage
                            ? `${conv.latestMessage.senderId === user?.id ? 'You: ' : ''}${conv.latestMessage.content}`
                            : 'No messages yet — say hello!'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              {partnersWithoutConversation.length > 0 && (
                <div className="bg-white/80 p-3">
                  <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Start Chat With Exchange Partner
                  </p>
                  <div className="space-y-1.5">
                    {partnersWithoutConversation.map((partner) => (
                      <div
                        key={partner.partnerId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-navy-900">
                            {partner.fullName}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {partner.skillsLabel}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          isLoading={startingPartnerId === partner.partnerId}
                          onClick={() =>
                            void handleStartConversation(partner.partnerId, partner.exchangeId)
                          }
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                        >
                          Chat
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Active Chat Panel */}
          <section
            className={`flex h-[560px] flex-col bg-white md:col-span-8 ${
              mobileShowChat ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!activeConversation ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <MessageSquare className="h-10 w-10 text-brand-400" />
                <p className="mt-3 text-base font-bold text-navy-900">
                  Select a conversation
                </p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Pick an existing chat from the sidebar or start one with an active exchange
                  partner.
                </p>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3.5 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
                      aria-label="Back to conversations"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <Avatar
                      name={activeConversation.otherParticipant?.fullName ?? 'Student'}
                      src={activeConversation.otherParticipant?.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      {activeConversation.otherParticipant ? (
                        <Link
                          to={`/students/${activeConversation.otherParticipant.userId}`}
                          className="block truncate text-sm font-bold text-navy-900 hover:text-brand-600"
                        >
                          {activeConversation.otherParticipant.fullName}
                        </Link>
                      ) : (
                        <p className="text-sm font-bold text-navy-900">Student</p>
                      )}
                      {activeConversation.otherParticipant && (
                        <p className="truncate text-xs text-slate-500">
                          {activeConversation.otherParticipant.college} ·{' '}
                          {formatAcademicYear(activeConversation.otherParticipant.yearOfStudy)}
                        </p>
                      )}
                    </div>
                  </div>

                  {activeConversation.exchange && (
                    <Link to={`/exchanges/${activeConversation.exchange.id}`}>
                      <Badge variant="violet" className="hidden sm:inline-flex">
                        <ArrowLeftRight className="h-3 w-3" />
                        {activeConversation.exchange.skillA.name} ↔{' '}
                        {activeConversation.exchange.skillB.name}
                      </Badge>
                    </Link>
                  )}
                </div>

                {/* Messages Feed */}
                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-4 sm:p-6">
                  {hasMoreOlder && (
                    <div className="flex justify-center">
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={loadingOlder}
                        onClick={() => void handleLoadOlder()}
                      >
                        Load older messages
                      </Button>
                    </div>
                  )}

                  {loadingMessages ? (
                    <div className="space-y-3">
                      <Skeleton className="h-14 w-2/3 rounded-2xl" />
                      <Skeleton className="ml-auto h-14 w-2/3 rounded-2xl" />
                    </div>
                  ) : chatError ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                      {chatError}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                      <p className="text-sm font-semibold text-navy-800">No messages yet</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Introduce yourself and plan your first skill swap session!
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === user?.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                              isMine
                                ? 'bg-brand-600 text-white rounded-br-sm'
                                : 'border border-slate-200 bg-white text-navy-900 rounded-bl-sm'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                            <span>{formatMessageTime(msg.createdAt)}</span>
                            {isMine && (
                              <span
                                className={`inline-flex items-center gap-0.5 font-medium ${
                                  msg.isRead ? 'text-brand-600' : 'text-slate-400'
                                }`}
                              >
                                {msg.isRead ? (
                                  <>
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    Read
                                  </>
                                ) : (
                                  <>
                                    <Check className="h-3 w-3" />
                                    Sent
                                  </>
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => void handleSendMessage(e)}
                  className="border-t border-slate-200/80 bg-white p-3.5 sm:px-5"
                >
                  {composerError && (
                    <p role="alert" className="mb-2 text-xs font-medium text-rose-600">
                      {composerError}
                    </p>
                  )}
                  <div className="flex items-end gap-2.5">
                    <textarea
                      aria-label="Message input"
                      rows={1}
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        if (composerError) setComposerError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleSendMessage(e);
                        }
                      }}
                      placeholder="Write a message..."
                      className="max-h-32 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
                    />
                    <Button
                      type="submit"
                      isLoading={sending}
                      leftIcon={<Send className="h-4 w-4" />}
                    >
                      Send
                    </Button>
                  </div>
                </form>
              </>
            )}
          </section>
        </Card>
      )}
    </div>
  );
};
