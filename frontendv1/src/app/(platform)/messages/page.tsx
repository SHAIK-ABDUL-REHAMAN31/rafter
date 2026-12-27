"use client";

import { useState } from "react";
import { SearchIcon, SendIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

export default function MessagesPage() {
  const { conversations, sendMessage } = useRafterDemo();
  const [selectedId, setSelectedId] = useState(conversations[0]?.id ?? "chat-ananya");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");

  const filteredConvs = conversations.filter(
    (c) => !query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const activeConv =
    conversations.find((c) => c.id === selectedId) ?? filteredConvs[0] ?? conversations[0];

  function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeConv || !draft.trim()) return;
    sendMessage(activeConv.id, draft);
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
          Messages
        </h1>
        <p className="mt-1 text-sm text-[#747C76]">
          Direct conversations with peers, teams, and communities.
        </p>
      </div>

      <div className="grid overflow-hidden rounded-[28px] border border-[#E5E9E6] bg-white shadow-[0_8px_28px_rgba(20,28,22,0.05)] md:grid-cols-12">
        {/* Left Conversation Inbox matching Screen 19 */}
        <aside className="border-b border-[#E5E9E6] p-4 md:col-span-5 md:border-b-0 md:border-r">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chats..."
              aria-label="Search chats"
              className="w-full rounded-full border border-[#E5E9E6] bg-[#F7F8F7] py-2.5 pl-10 pr-4 text-sm focus:border-[#171A18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
            />
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            {filteredConvs.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedId(conv.id)}
                  className={`flex items-center justify-between gap-3 rounded-2xl p-3 text-left transition-colors ${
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
                      <p className="truncate text-[15px] font-semibold text-[#171A18]">{conv.name}</p>
                      <p className="truncate text-xs font-normal text-[#747C76]">{lastMsg?.text}</p>
                    </div>
                  </div>
                  {conv.unread > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B7F34A] px-1.5 text-[11px] font-semibold text-[#171A18]">
                      {conv.unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Chat Conversation matching Screen 20 */}
        {activeConv && (
          <section className="flex min-h-[460px] flex-col justify-between md:col-span-7">
            <div className="flex items-center gap-3 border-b border-[#EEF1EF] px-5 py-4">
              <UserAvatar name={activeConv.name} size="sm" tone="ink" />
              <div>
                <h2 className="text-[15px] font-semibold text-[#171A18]">{activeConv.name}</h2>
                <p className="text-[11px] font-normal text-[#279A54]">
                  {activeConv.online ? "Online" : activeConv.role}
                </p>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
              {activeConv.messages.map((msg) => {
                const isMe = msg.sender === "me";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                        isMe
                          ? "rounded-br-sm bg-[#B7F34A] text-[#171A18]"
                          : "rounded-bl-sm bg-[#EEF1EF] text-[#171A18]"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 text-[10px] text-[#747C76]">{msg.time}</span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2.5 border-t border-[#EEF1EF] p-4"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                aria-label="Type a message"
                className="min-w-0 flex-1 rounded-full border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2.5 text-sm focus:border-[#171A18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#B7F34A] text-[#171A18] hover:bg-[#A5E83A]"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
