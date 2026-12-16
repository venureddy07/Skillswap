import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { io, Socket } from 'socket.io-client';
import { IS_DEMO_MODE } from '../config/demo';
import { demoSendMessage, subscribeDemoRealtime } from '../demo/demoStore';
import { useAuth } from '../hooks/useAuth';
import { getStoredToken } from '../services/api';
import { fetchNotifications } from '../services/notification.service';
import { MessageDto, NotificationDto } from '../types';

export type SocketConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface NotificationNewEvent {
  notification: NotificationDto;
  unreadCount: number;
}

export interface ConversationReadEvent {
  conversationId: string;
  readerId: string;
  readAt: string;
}

export interface ConversationActivityEvent {
  conversationId: string;
  latestMessage: MessageDto;
}

export interface RealtimeContextValue {
  connectionStatus: SocketConnectionStatus;
  unreadNotificationsCount: number;
  setUnreadNotificationsCount: React.Dispatch<React.SetStateAction<number>>;
  refreshUnreadCount: () => Promise<void>;
  joinConversation: (conversationId: string) => Promise<boolean>;
  leaveConversation: (conversationId: string) => void;
  sendSocketMessage: (conversationId: string, content: string) => Promise<MessageDto>;
  subscribeMessageNew: (handler: (payload: { message: MessageDto }) => void) => () => void;
  subscribeConversationRead: (handler: (payload: ConversationReadEvent) => void) => () => void;
  subscribeConversationActivity: (
    handler: (payload: ConversationActivityEvent) => void
  ) => () => void;
  subscribeNotificationNew: (handler: (payload: NotificationNewEvent) => void) => () => void;
  subscribeReconnect: (handler: () => void) => () => void;
}

export const RealtimeContext = createContext<RealtimeContextValue | undefined>(undefined);

function resolveSocketUrl(): string | undefined {
  const explicit = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (explicit) return explicit;

  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    return apiUrl.replace(/\/api\/v1\/?$/, '');
  }

  // Same-origin (uses Vite /socket.io proxy in development)
  return undefined;
}

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user, sessionRevision } = useAuth();
  const [connectionStatus, setConnectionStatus] =
    useState<SocketConnectionStatus>('disconnected');
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  const socketRef = useRef<Socket | null>(null);
  const messageListeners = useRef(new Set<(payload: { message: MessageDto }) => void>());
  const readListeners = useRef(new Set<(payload: ConversationReadEvent) => void>());
  const activityListeners = useRef(new Set<(payload: ConversationActivityEvent) => void>());
  const notificationListeners = useRef(new Set<(payload: NotificationNewEvent) => void>());
  const reconnectListeners = useRef(new Set<() => void>());
  const hasConnectedOnce = useRef(false);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadNotificationsCount(0);
      return;
    }

    try {
      const data = await fetchNotifications({ page: 1, limit: 1 });
      setUnreadNotificationsCount(data.unreadCount);
    } catch {
      // Keep previous count if request fails temporarily
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      hasConnectedOnce.current = false;
      setConnectionStatus('disconnected');
      setUnreadNotificationsCount(0);
      return;
    }

    void refreshUnreadCount();

    if (IS_DEMO_MODE) {
      setConnectionStatus('connected');
      const unsubscribe = subscribeDemoRealtime((event) => {
        if (event.type === 'message:new') {
          messageListeners.current.forEach((cb) => cb(event.payload));
        } else if (event.type === 'conversation:activity') {
          activityListeners.current.forEach((cb) => cb(event.payload));
        } else if (event.type === 'notification:new') {
          setUnreadNotificationsCount(event.payload.unreadCount);
          notificationListeners.current.forEach((cb) => cb(event.payload));
        } else if (event.type === 'notification:updated') {
          setUnreadNotificationsCount(event.payload.unreadCount);
        }
      });
      return () => {
        unsubscribe();
      };
    }

    const token = getStoredToken();
    if (!token) {
      setConnectionStatus('disconnected');
      return;
    }

    setConnectionStatus('connecting');
    const socketUrl = resolveSocketUrl();
    const socket = io(socketUrl, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnectionStatus('connected');
      if (hasConnectedOnce.current) {
        void refreshUnreadCount();
        reconnectListeners.current.forEach((cb) => cb());
      } else {
        hasConnectedOnce.current = true;
      }
    });

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    socket.on('connect_error', () => {
      setConnectionStatus('error');
    });

    socket.on('message:new', (payload: { message: MessageDto }) => {
      messageListeners.current.forEach((cb) => cb(payload));
    });

    socket.on('conversation:read', (payload: ConversationReadEvent) => {
      readListeners.current.forEach((cb) => cb(payload));
    });

    socket.on('conversation:activity', (payload: ConversationActivityEvent) => {
      activityListeners.current.forEach((cb) => cb(payload));
    });

    socket.on('notification:new', (payload: NotificationNewEvent) => {
      if (typeof payload.unreadCount === 'number') {
        setUnreadNotificationsCount(payload.unreadCount);
      } else {
        setUnreadNotificationsCount((prev) => prev + 1);
      }
      notificationListeners.current.forEach((cb) => cb(payload));
    });

    socket.on('notification:updated', (payload: { unreadCount?: number }) => {
      if (typeof payload.unreadCount === 'number') {
        setUnreadNotificationsCount(payload.unreadCount);
      }
    });

    return () => {
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, user?.id, sessionRevision, refreshUnreadCount]);

  const joinConversation = useCallback(async (conversationId: string): Promise<boolean> => {
    if (IS_DEMO_MODE) return true;
    const socket = socketRef.current;
    if (!socket || !socket.connected) return false;

    return new Promise((resolve) => {
      socket.emit(
        'conversation:join',
        { conversationId },
        (ack?: { ok?: boolean }) => {
          resolve(Boolean(ack?.ok));
        }
      );
    });
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    if (IS_DEMO_MODE) return;
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    socket.emit('conversation:leave', { conversationId });
  }, []);

  const sendSocketMessage = useCallback(
    (conversationId: string, content: string): Promise<MessageDto> => {
      if (IS_DEMO_MODE) {
        try {
          return Promise.resolve(demoSendMessage(conversationId, content));
        } catch (err) {
          return Promise.reject(err);
        }
      }
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        return Promise.reject(new Error('Socket is not connected.'));
      }

      return new Promise((resolve, reject) => {
        socket.emit(
          'message:send',
          { conversationId, content },
          (ack?: { ok?: boolean; message?: string; data?: { message?: MessageDto } }) => {
            if (ack?.ok && ack.data?.message) {
              resolve(ack.data.message);
            } else {
              reject(new Error(ack?.message || 'Unable to send real-time message.'));
            }
          }
        );
      });
    },
    []
  );

  const subscribeMessageNew = useCallback(
    (handler: (payload: { message: MessageDto }) => void) => {
      messageListeners.current.add(handler);
      return () => {
        messageListeners.current.delete(handler);
      };
    },
    []
  );

  const subscribeConversationRead = useCallback(
    (handler: (payload: ConversationReadEvent) => void) => {
      readListeners.current.add(handler);
      return () => {
        readListeners.current.delete(handler);
      };
    },
    []
  );

  const subscribeConversationActivity = useCallback(
    (handler: (payload: ConversationActivityEvent) => void) => {
      activityListeners.current.add(handler);
      return () => {
        activityListeners.current.delete(handler);
      };
    },
    []
  );

  const subscribeNotificationNew = useCallback(
    (handler: (payload: NotificationNewEvent) => void) => {
      notificationListeners.current.add(handler);
      return () => {
        notificationListeners.current.delete(handler);
      };
    },
    []
  );

  const subscribeReconnect = useCallback((handler: () => void) => {
    reconnectListeners.current.add(handler);
    return () => {
      reconnectListeners.current.delete(handler);
    };
  }, []);

  const value = useMemo<RealtimeContextValue>(
    () => ({
      connectionStatus,
      unreadNotificationsCount,
      setUnreadNotificationsCount,
      refreshUnreadCount,
      joinConversation,
      leaveConversation,
      sendSocketMessage,
      subscribeMessageNew,
      subscribeConversationRead,
      subscribeConversationActivity,
      subscribeNotificationNew,
      subscribeReconnect,
    }),
    [
      connectionStatus,
      unreadNotificationsCount,
      refreshUnreadCount,
      joinConversation,
      leaveConversation,
      sendSocketMessage,
      subscribeMessageNew,
      subscribeConversationRead,
      subscribeConversationActivity,
      subscribeNotificationNew,
      subscribeReconnect,
    ]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
};
