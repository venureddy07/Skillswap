import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { assertConversationParticipant, sendMessage } from '../services/message.service';
import { verifyAuthToken } from '../utils/jwt';
import { sendMessageSchema } from '../validators/message.validator';
import { setSocketServer } from './emitter';

const uuidSchema = z.string().uuid();

interface SocketAck {
  ok: boolean;
  message?: string;
  data?: unknown;
}

// Per-user in-memory sliding window for socket message rate limiting (60 msgs / min)
const socketMessageTimestamps = new Map<string, number[]>();

function isRateLimitedForSocketMessage(userId: string): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;

  // Prune expired buckets opportunistically to keep memory bounded
  if (socketMessageTimestamps.size > 200) {
    for (const [key, timestamps] of socketMessageTimestamps.entries()) {
      const valid = timestamps.filter((ts) => ts > windowStart);
      if (valid.length === 0) {
        socketMessageTimestamps.delete(key);
      } else {
        socketMessageTimestamps.set(key, valid);
      }
    }
  }

  const recent = (socketMessageTimestamps.get(userId) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= 60) {
    socketMessageTimestamps.set(userId, recent);
    return true;
  }
  recent.push(now);
  socketMessageTimestamps.set(userId, recent);
  return false;
}

function extractTokenFromSocket(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim().length > 0) {
    return authToken.startsWith('Bearer ') ? authToken.slice(7).trim() : authToken.trim();
  }

  const headerAuth = socket.handshake.headers?.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    const token = headerAuth.slice(7).trim();
    return token.length > 0 ? token : null;
  }

  return null;
}

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_ORIGINS.length === 1 ? env.CLIENT_ORIGINS[0] : env.CLIENT_ORIGINS,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = extractTokenFromSocket(socket);
      if (!token) {
        return next(new Error('Authentication token is required.'));
      }

      const payload = verifyAuthToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, role: true, isActive: true, tokenVersion: true },
      });

      if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
        return next(new Error('Session has expired or is unauthorized.'));
      }

      socket.data.user = {
        id: user.id,
        email: user.email,
        role: user.role,
      };

      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token.'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { id: string; email: string; role: string };

    // Join only the authenticated user's own notification room
    void socket.join(`user:${user.id}`);

    socket.on(
      'conversation:join',
      async (
        payload: { conversationId?: unknown },
        ack?: (response: SocketAck) => void
      ) => {
        const parsedId = uuidSchema.safeParse(payload?.conversationId);
        if (!parsedId.success) {
          ack?.({ ok: false, message: 'Invalid conversation ID.' });
          return;
        }

        try {
          await assertConversationParticipant(parsedId.data, user.id);
          await socket.join(`conversation:${parsedId.data}`);
          ack?.({ ok: true, data: { conversationId: parsedId.data } });
        } catch (err) {
          ack?.({
            ok: false,
            message: err instanceof Error ? err.message : 'Unauthorized conversation access.',
          });
        }
      }
    );

    socket.on('conversation:leave', (payload: { conversationId?: unknown }) => {
      const parsedId = uuidSchema.safeParse(payload?.conversationId);
      if (parsedId.success) {
        void socket.leave(`conversation:${parsedId.data}`);
      }
    });

    socket.on(
      'message:send',
      async (
        payload: { conversationId?: unknown; content?: unknown },
        ack?: (response: SocketAck) => void
      ) => {
        const parsedId = uuidSchema.safeParse(payload?.conversationId);
        if (!parsedId.success) {
          ack?.({ ok: false, message: 'Invalid conversation ID.' });
          return;
        }

        const parsedBody = sendMessageSchema.safeParse({ content: payload?.content });
        if (!parsedBody.success) {
          const msg =
            parsedBody.error.flatten().fieldErrors.content?.[0] ?? 'Invalid message content.';
          ack?.({ ok: false, message: msg });
          return;
        }

        if (isRateLimitedForSocketMessage(user.id)) {
          ack?.({ ok: false, message: 'You are sending messages too quickly.' });
          return;
        }

        try {
          const message = await sendMessage(user.id, parsedId.data, parsedBody.data);
          ack?.({ ok: true, data: { message } });
        } catch (err) {
          ack?.({
            ok: false,
            message: err instanceof Error ? err.message : 'Unable to send message.',
          });
        }
      }
    );

    socket.on('disconnect', () => {
      const windowStart = Date.now() - 60_000;
      const remaining = (socketMessageTimestamps.get(user.id) ?? []).filter(
        (ts) => ts > windowStart
      );
      if (remaining.length === 0) {
        socketMessageTimestamps.delete(user.id);
      } else {
        socketMessageTimestamps.set(user.id, remaining);
      }
    });
  });

  setSocketServer(io);
  return io;
}
