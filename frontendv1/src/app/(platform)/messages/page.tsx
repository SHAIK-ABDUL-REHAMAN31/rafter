"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchIcon, SendIcon, XIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useToast } from "@/components/ui/toast";
import { useS3Upload } from "@/hooks/data/use-s3-upload";
import {
  useRealtimeConversation,
  useRealtimePresence,
  type RealtimeMessagePayload,
} from "@/hooks/data/use-realtime";
import {
  rafterApi,
  type ConnectionDto,
  type ConversationDto,
  type MessageDto,
} from "@/lib/api";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatTimeLabel(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDayLabel(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const now = new Date();
  if (dt.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dt.toDateString() === yesterday.toDateString()) return "Yesterday";
  return dt.toLocaleDateString([], { month: "short", day: "numeric" });
}

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlConversationId = searchParams.get("c");
  const { apiStatus, userId, conversations: demoConversations, sendMessage: sendDemoMessage } =
    useRafterDemo();
  const { showToast } = useToast();
  const attachmentUpload = useS3Upload("MESSAGE_ATTACHMENT");

  const [remoteConversations, setRemoteConversations] = useState<ConversationDto[]>([]);
  const [remoteMessages, setRemoteMessages] = useState<MessageDto[]>([]);
  const [connections, setConnections] = useState<ConnectionDto[]>([]);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(
    urlConversationId ?? demoConversations[0]?.id ?? "",
  );
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(Boolean(urlConversationId));
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const usingRemote = apiStatus === "connected" && remoteConversations.length > 0;
  const activeIsRemote = usingRemote && UUID_REGEX.test(selectedId);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    rafterApi.messaging
      .listConversations({ limit: 30 })
      .then((res) => {
        if (!active) return;
        setRemoteConversations(res.data);
        if (!urlConversationId && res.data.length > 0) {
          setSelectedId((prev) =>
            res.data.some((c) => c.id === prev) ? prev : res.data[0].id,
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiStatus, urlConversationId]);

  useEffect(() => {
    if (!activeIsRemote) return;
    let active = true;
    rafterApi.messaging
      .listMessages(selectedId, { limit: 40 })
      .then((res) => {
        if (!active) return;
        setRemoteMessages([...res.data].reverse());
        void rafterApi.messaging.markRead(selectedId).catch(() => {});
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeIsRemote, selectedId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [remoteMessages.length, selectedId]);

  const handleRealtimeInsert = useCallback(
    (row: RealtimeMessagePayload) => {
      if (row.conversation_id !== selectedId || row.deleted_at) return;
      setRemoteMessages((prev) => {
        if (
          prev.some(
            (m) =>
              m.id === row.id ||
              (row.client_message_id && m.clientMessageId === row.client_message_id),
          )
        ) {
          return prev;
        }
        return [
          ...prev,
          {
            id: row.id,
            conversationId: row.conversation_id,
            senderId: row.sender_id,
            sender: {
              id: row.sender_id,
              username: "member",
              displayName: row.sender_id === userId ? "You" : "Member",
              avatarKey: null,
            },
            body: row.body,
            clientMessageId: row.client_message_id,
            attachments: [],
            createdAt: row.created_at,
            editedAt: row.edited_at,
          },
        ];
      });
    },
    [selectedId, userId],
  );

  const { typingUserIds, sendTyping } = useRealtimeConversation(
    activeIsRemote ? selectedId : null,
    userId,
    handleRealtimeInsert,
  );
  const onlineUserIds = useRealtimePresence("rafter-online", userId);
  const onlineSet = new Set(onlineUserIds);

  const sidebarItems = usingRemote
    ? remoteConversations.map((c) => {
        const peer = c.participants.find((p) => p.id !== userId) ?? c.participants[0];
        return {
          id: c.id,
          name: peer?.displayName ?? "Conversation",
          subtitle: peer?.username ? `@${peer.username}` : "Direct message",
          preview: c.lastMessage?.body ?? "No messages yet",
          unread: 0,
          online: Boolean(peer && onlineSet.has(peer.id)),
        };
      })
    : demoConversations.map((c) => ({
        id: c.id,
        name: c.name,
        subtitle: c.role,
        preview: c.messages[c.messages.length - 1]?.text ?? "",
        unread: c.unread,
        online: c.online,
      }));

  const filteredItems = sidebarItems.filter(
    (item) => !query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const activeSidebar =
    sidebarItems.find((item) => item.id === selectedId) ?? filteredItems[0] ?? null;

  const activeDemoConv = !usingRemote
    ? demoConversations.find((c) => c.id === activeSidebar?.id) ?? demoConversations[0]
    : null;

  const displayedMessages = activeIsRemote
    ? remoteMessages.map((m) => ({
        id: m.id,
        isMe: m.senderId === userId,
        body: m.body,
        time: formatTimeLabel(m.createdAt),
        dayLabel: formatDayLabel(m.createdAt),
        edited: Boolean(m.editedAt),
        canEdit: m.senderId === userId && UUID_REGEX.test(m.id),
      }))
    : (activeDemoConv?.messages ?? []).map((m) => ({
        id: m.id,
        isMe: m.sender === "me",
        body: m.text,
        time: m.time,
        dayLabel: "",
        edited: false,
        canEdit: false,
      }));

  async function openNewChatModal() {
    setNewChatOpen(true);
    if (apiStatus === "connected" && connections.length === 0) {
      rafterApi.connections
        .list({ limit: 40 })
        .then((res) => setConnections(res.data))
        .catch(() => {});
    }
  }

  async function startChatWithPeer(peerId: string) {
    try {
      const conv = await rafterApi.messaging.createOrGetConversation([peerId]);
      setRemoteConversations((prev) =>
        prev.some((c) => c.id === conv.data.id) ? prev : [conv.data, ...prev],
      );
      setNewChatOpen(false);
      selectConversation(conv.data.id);
    } catch {
      showToast("Could not open conversation", "error");
    }
  }

  const selectConversation = (id: string) => {
    setSelectedId(id);
    setMobileShowThread(true);
    router.replace(`/messages?c=${encodeURIComponent(id)}`);
  };

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!activeSidebar || !trimmed || sending) return;

    if (!activeIsRemote) {
      sendDemoMessage(activeSidebar.id, trimmed);
      setDraft("");
      return;
    }

    const clientMessageId = crypto.randomUUID();
    const tempId = `temp-${clientMessageId}`;
    setSending(true);
    setDraft("");
    setRemoteMessages((prev) => [
      ...prev,
      {
        id: tempId,
        conversationId: activeSidebar.id,
        senderId: userId ?? "me",
        sender: { id: userId ?? "me", username: "you", displayName: "You", avatarKey: null },
        body: trimmed,
        clientMessageId,
        attachments: [],
        createdAt: new Date().toISOString(),
        editedAt: null,
      },
    ]);

    try {
      const res = await rafterApi.messaging.sendMessage(
        activeSidebar.id,
        trimmed,
        clientMessageId,
      );
      setRemoteMessages((prev) =>
        prev.map((m) => (m.id === tempId ? res.data : m)),
      );
    } catch {
      setRemoteMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft(trimmed);
      showToast("Failed to send message", "error");
    } finally {
      setSending(false);
    }
  }

  async function handleAttachment(file: File | undefined) {
    if (!file || !activeIsRemote || !activeSidebar) return;
    try {
      const uploaded = await attachmentUpload.upload(file);
      const clientMessageId = crypto.randomUUID();
      const res = await rafterApi.messaging.sendMessage(
        activeSidebar.id,
        file.name,
        clientMessageId,
        [
          {
            s3Key: uploaded.s3Key,
            mediaType: uploaded.mimeType,
            sizeBytes: uploaded.sizeBytes,
          },
        ],
      );
      setRemoteMessages((prev) => [...prev, res.data]);
      showToast("Attachment sent", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not upload attachment", "error");
    }
  }

  async function handleSaveEdit(msgId: string) {
    const text = editingBody.trim();
    if (!text) return;
    try {
      const res = await rafterApi.messaging.editMessage(msgId, text);
      setRemoteMessages((prev) => prev.map((m) => (m.id === msgId ? res.data : m)));
      setEditingMsgId(null);
      setEditingBody("");
    } catch {
      showToast("Could not edit message", "error");
    }
  }

  async function handleDeleteMsg(msgId: string) {
    try {
      await rafterApi.messaging.deleteMessage(msgId);
      setRemoteMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch {
      showToast("Could not delete message", "error");
    }
  }

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E9E6] pb-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Messages</h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Direct conversations with peers, teams, and communities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void openNewChatModal()}
          className="h-9 rounded-none bg-[#B7F34A] px-4 text-[13px] font-normal text-[#141715] hover:bg-[#A5E83A]"
        >
          New message
        </button>
      </div>

      <div className="grid overflow-hidden rounded-none border border-[#E5E9E6] bg-white md:grid-cols-12">
        <aside
          className={`border-b border-[#E5E9E6] md:col-span-4 md:block md:border-b-0 md:border-r ${
            mobileShowThread ? "hidden" : "block"
          }`}
        >
          <div className="border-b border-[#E5E9E6] p-3">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chats..."
                aria-label="Search chats"
                className="h-9 w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] pl-9 pr-3 text-[13px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-[#E5E9E6]">
            {filteredItems.map((conv) => {
              const isSelected = activeSidebar?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv.id)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-[background-color] duration-150 ${
                    isSelected ? "bg-[#F0FBD9]" : "hover:bg-[#F7F8F7]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative">
                      <UserAvatar name={conv.name} size="sm" tone="ink" />
                      {conv.online && (
                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[#279A54] ring-2 ring-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#171A18]">
                        {conv.name}
                      </p>
                      <p className="truncate text-[12px] font-normal text-[#747C76]">
                        {conv.preview}
                      </p>
                    </div>
                  </div>
                  {conv.unread > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-none bg-[#B7F34A] px-1.5 text-[12px] font-normal text-[#171A18] tabular-nums">
                      {conv.unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {activeSidebar && (
          <section
            className={`min-h-[480px] flex-col justify-between md:col-span-8 md:flex ${
              mobileShowThread ? "flex" : "hidden"
            }`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E5E9E6] px-5 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="mr-1 rounded-none border border-[#DCE2DE] px-2.5 py-1 text-[12px] text-[#171A18] md:hidden"
                >
                  ← Back
                </button>
                <UserAvatar name={activeSidebar.name} size="sm" tone="ink" />
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-semibold text-[#171A18]">
                    {activeSidebar.name}
                  </h2>
                  <p className="truncate text-[12px] font-normal text-[#279A54]">
                    {typingUserIds.length > 0
                      ? "Typing…"
                      : activeSidebar.online
                        ? "Online"
                        : activeSidebar.subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5 max-h-[520px]">
              {displayedMessages.map((msg, idx) => {
                const prevDay = idx > 0 ? displayedMessages[idx - 1].dayLabel : "";
                const showDay = Boolean(msg.dayLabel) && msg.dayLabel !== prevDay;
                return (
                  <div key={msg.id} className="flex flex-col">
                    {showDay ? (
                      <div className="my-2 flex items-center gap-3">
                        <span className="h-px flex-1 bg-[#E5E9E6]" />
                        <span className="text-[12px] text-[#747C76]">{msg.dayLabel}</span>
                        <span className="h-px flex-1 bg-[#E5E9E6]" />
                      </div>
                    ) : null}
                    <div className={`flex flex-col ${msg.isMe ? "items-end" : "items-start"}`}>
                  {editingMsgId === msg.id ? (
                    <div className="flex w-full max-w-[78%] gap-2">
                      <input
                        type="text"
                        value={editingBody}
                        onChange={(e) => setEditingBody(e.target.value)}
                        className="min-w-0 flex-1 rounded-none border border-[#171A18] px-3 py-1.5 text-[14px]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(msg.id)}
                        className="rounded-none bg-[#171A18] px-3 py-1.5 text-[12px] text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMsgId(null)}
                        className="rounded-none border border-[#DCE2DE] px-2.5 py-1.5 text-[12px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[78%] break-words rounded-none border px-4 py-2.5 text-[14px] font-normal ${
                        msg.isMe
                          ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                          : "border-[#E5E9E6] bg-[#F7F8F7] text-[#171A18]"
                      }`}
                    >
                      {msg.body}
                    </div>
                  )}
                  <div className="mt-1 flex items-center gap-2 text-[12px] font-normal text-[#747C76] tabular-nums">
                    <span>
                      {msg.time}
                      {msg.edited ? " · edited" : ""}
                    </span>
                    {msg.canEdit && editingMsgId !== msg.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditingBody(msg.body);
                          }}
                          className="hover:text-[#171A18]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMsg(msg.id)}
                          className="hover:text-[#D95757]"
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
                </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-[#E5E9E6] p-4"
            >
              {activeIsRemote ? (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={(e) => void handleAttachment(e.target.files?.[0])}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={attachmentUpload.uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-none border border-[#DCE2DE] bg-white px-3 text-[12px] text-[#171A18] hover:bg-[#F7F8F7]"
                  >
                    {attachmentUpload.uploading ? `${attachmentUpload.progress}%` : "Attach"}
                  </button>
                </>
              ) : null}

              <input
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (activeIsRemote) sendTyping();
                }}
                placeholder="Write a message..."
                aria-label="Write a message"
                className="h-10 min-w-0 flex-1 rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-3.5 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#B7F34A] text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A] disabled:opacity-50"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </form>
          </section>
        )}
      </div>

      {newChatOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141715]/50 p-4"
        >
          <div className="w-full max-w-md rounded-none border border-[#DCE2DE] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h2 className="text-[16px] font-semibold text-[#171A18]">New message</h2>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                aria-label="Close new message dialog"
                className="inline-flex h-8 w-8 items-center justify-center text-[#58605A] hover:bg-[#EEF1EF]"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 max-h-72 divide-y divide-[#E5E9E6] overflow-y-auto">
              {connections.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#58605A]">
                  Connect with people on the Connect page to start a direct chat.
                </p>
              ) : (
                connections.map((conn) => (
                  <button
                    key={conn.id}
                    type="button"
                    onClick={() => void startChatWithPeer(conn.peer.id)}
                    className="flex w-full items-center gap-3 px-2 py-2.5 text-left hover:bg-[#F7F8F7]"
                  >
                    <UserAvatar name={conn.peer.displayName} size="sm" tone="ink" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#171A18]">
                        {conn.peer.displayName}
                      </p>
                      <p className="truncate text-[12px] text-[#58605A]">
                        @{conn.peer.username}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-[13px] text-[#58605A]">Loading messages…</div>}>
      <MessagesContent />
    </Suspense>
  );
}
