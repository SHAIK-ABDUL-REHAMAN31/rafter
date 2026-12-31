"use client";

import { useEffect, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface RealtimeMessagePayload {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  client_message_id: string | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
}

/**
 * Subscribes to Supabase Realtime postgres_changes for a user's notifications.
 * Safely degrades to a no-op if Realtime publication is not yet enabled on the DB.
 */
export function useRealtimeNotifications(
  userId: string | null | undefined,
  onInsert: (row: Record<string, unknown>) => void,
) {
  const callbackRef = useRef(onInsert);
  useEffect(() => {
    callbackRef.current = onInsert;
  }, [onInsert]);

  useEffect(() => {
    if (!userId) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          callbackRef.current(payload.new as Record<string, unknown>);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);
}

/**
 * Subscribes to live chat inserts + typing broadcast for an active conversation.
 */
export function useRealtimeConversation(
  conversationId: string | null | undefined,
  currentUserId: string | null | undefined,
  onMessageInsert: (row: RealtimeMessagePayload) => void,
) {
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const callbackRef = useRef(onMessageInsert);
  useEffect(() => {
    callbackRef.current = onMessageInsert;
  }, [onMessageInsert]);
  const channelRef = useRef<ReturnType<NonNullable<ReturnType<typeof createSupabaseBrowserClient>>["channel"]> | null>(null);
  const lastTypingSentRef = useRef(0);

  useEffect(() => {
    if (!conversationId) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const typingTimeouts = new Map<string, number>();

    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          callbackRef.current(payload.new as RealtimeMessagePayload);
        },
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const senderId = typeof payload?.userId === "string" ? payload.userId : null;
        if (!senderId || senderId === currentUserId) return;

        setTypingUserIds((prev) =>
          prev.includes(senderId) ? prev : [...prev, senderId],
        );

        const existing = typingTimeouts.get(senderId);
        if (existing) window.clearTimeout(existing);
        typingTimeouts.set(
          senderId,
          window.setTimeout(() => {
            setTypingUserIds((prev) => prev.filter((id) => id !== senderId));
          }, 3000),
        );
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      for (const timer of typingTimeouts.values()) window.clearTimeout(timer);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [conversationId, currentUserId]);

  const sendTyping = () => {
    if (!channelRef.current || !currentUserId) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 2000) return;
    lastTypingSentRef.current = now;
    void channelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: currentUserId },
    });
  };

  return { typingUserIds, sendTyping };
}

/**
 * Tracks online user IDs via Supabase Realtime Presence (zero database writes).
 * Safely degrades to an empty list if Realtime is unavailable.
 */
export function useRealtimePresence(
  channelName: string,
  userId: string | null | undefined,
): string[] {
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);

  useEffect(() => {
    if (!userId) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase.channel(channelName, {
      config: { presence: { key: userId } },
    });

    const syncOnlineUsers = () => {
      const state = channel.presenceState();
      setOnlineUserIds(Object.keys(state));
    };

    channel
      .on("presence", { event: "sync" }, syncOnlineUsers)
      .on("presence", { event: "join" }, syncOnlineUsers)
      .on("presence", { event: "leave" }, syncOnlineUsers)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ userId, onlineAt: new Date().toISOString() });
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [channelName, userId]);

  return onlineUserIds;
}
