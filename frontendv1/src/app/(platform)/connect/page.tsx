"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useToast } from "@/components/ui/toast";
import { StatePanel } from "@/components/ui/state-panel";
import { rafterApi, type ConnectionDto, type PublicProfileDto } from "@/lib/api";
import { DEMO_CONNECTIONS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

type ConnectTab = "discover" | "requests" | "connections";

export default function ConnectPage() {
  const router = useRouter();
  const { apiStatus, connectedIds, toggleConnect } = useRafterDemo();
  const { showToast } = useToast();

  const [tab, setTab] = useState<ConnectTab>("discover");
  const [suggestions, setSuggestions] = useState<PublicProfileDto[]>([]);
  const [incoming, setIncoming] = useState<ConnectionDto[]>([]);
  const [outgoing, setOutgoing] = useState<ConnectionDto[]>([]);
  const [connections, setConnections] = useState<ConnectionDto[]>([]);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    Promise.allSettled([
      rafterApi.profiles.suggestions(12),
      rafterApi.connections.listIncoming({ limit: 30 }),
      rafterApi.connections.listOutgoing({ limit: 30 }),
      rafterApi.connections.list({ limit: 50 }),
    ]).then(([sugRes, inRes, outRes, connRes]) => {
      if (!active) return;
      if (sugRes.status === "fulfilled") setSuggestions(sugRes.value.data);
      if (inRes.status === "fulfilled") setIncoming(inRes.value.data);
      if (outRes.status === "fulfilled") setOutgoing(outRes.value.data);
      if (connRes.status === "fulfilled") setConnections(connRes.value.data);
    });
    return () => {
      active = false;
    };
  }, [apiStatus]);

  async function handleStartChat(peerId: string) {
    try {
      const conv = await rafterApi.messaging.createOrGetConversation([peerId]);
      router.push(`/messages?c=${encodeURIComponent(conv.data.id)}`);
    } catch {
      router.push("/messages");
    }
  }

  async function handleSendRequest(recipientId: string, name: string) {
    toggleConnect(recipientId);
    if (apiStatus === "connected") {
      try {
        await rafterApi.connections.sendRequest(recipientId);
        showToast(`Request sent to ${name}`, "success");
      } catch (err) {
        toggleConnect(recipientId);
        showToast(err instanceof Error ? err.message : "Could not send request", "error");
      }
    }
  }

  async function handleRespond(requestId: string, action: "accept" | "reject") {
    try {
      const res =
        action === "accept"
          ? await rafterApi.connections.accept(requestId)
          : await rafterApi.connections.reject(requestId);
      setIncoming((prev) => prev.filter((item) => item.id !== requestId));
      if (action === "accept") {
        setConnections((prev) => [res.data, ...prev]);
        showToast("Connection accepted", "success");
      } else {
        showToast("Request declined");
      }
    } catch {
      showToast("Could not update request", "error");
    }
  }

  async function handleDisconnect(peerId: string) {
    try {
      await rafterApi.connections.disconnect(peerId);
      setConnections((prev) => prev.filter((item) => item.peer.id !== peerId));
      showToast("Connection removed");
    } catch {
      showToast("Could not remove connection", "error");
    }
  }

  const discoverCards =
    apiStatus === "connected" && suggestions.length > 0
      ? suggestions.map((p) => ({
          id: p.id,
          name: p.displayName,
          handle: `@${p.username}`,
          role: p.headline || "RAFTER Member",
          location: p.location || "Remote",
          skills: p.skills ?? [],
          profileHref: `/profile/${p.username}`,
          isRemote: true,
        }))
      : DEMO_CONNECTIONS.map((p) => ({
          id: p.id,
          name: p.name,
          handle: p.handle,
          role: p.role,
          location: p.location,
          skills: p.skills,
          profileHref: "/connect",
          isRemote: false,
        }));

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="border-b border-[#E5E9E6] pb-5">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Connect</h1>
        <p className="mt-1 text-[14px] font-normal text-[#58605A]">
          Builders, designers, founders, and mentors across the RAFTER network.
        </p>

        <div className="mt-4 flex gap-1.5">
          {(
            [
              { id: "discover", label: "Discover" },
              {
                id: "requests",
                label: incoming.length > 0 ? `Requests (${incoming.length})` : "Requests",
              },
              {
                id: "connections",
                label:
                  connections.length > 0
                    ? `Connections (${connections.length})`
                    : "Connections",
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-8 rounded-none border px-3.5 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                tab === item.id
                  ? "border-[#171A18] bg-[#171A18] text-white"
                  : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "discover" && (
        <div className="grid border-l border-t border-[#E5E9E6] bg-white sm:grid-cols-2">
          {discoverCards.map((person) => {
            const connected = connectedIds.includes(person.id);
            return (
              <article
                key={person.id}
                className="flex flex-col justify-between border-b border-r border-[#E5E9E6] p-5"
              >
                <div>
                  <Link href={person.profileHref} className="flex items-center gap-3.5">
                    <UserAvatar name={person.name} size="md" tone="ink" />
                    <div className="min-w-0">
                      <h2 className="truncate text-[16px] font-semibold leading-tight text-[#171A18]">
                        {person.name}
                      </h2>
                      <p className="mt-0.5 truncate text-[12px] font-normal text-[#747C76]">
                        {person.handle}
                      </p>
                    </div>
                  </Link>

                  <p className="mt-3 text-[14px] font-normal text-[#171A18]">{person.role}</p>
                  <p className="text-[13px] font-normal text-[#747C76]">{person.location}</p>

                  {person.skills.length > 0 ? (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {person.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="border border-[#E5E9E6] bg-[#F7F8F7] px-2 py-0.5 text-[12px] font-normal text-[#58605A]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSendRequest(person.id, person.name)}
                    className={`h-9 flex-1 rounded-none border px-4 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                      connected
                        ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                        : "border-[#171A18] bg-[#171A18] text-white hover:bg-[#252A27]"
                    }`}
                  >
                    {connected ? "Pending" : "Connect"}
                  </button>
                  {person.isRemote ? (
                    <button
                      type="button"
                      onClick={() => void handleStartChat(person.id)}
                      className="inline-flex h-9 items-center rounded-none border border-[#DCE2DE] bg-white px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#EEF1EF]"
                    >
                      Message
                    </button>
                  ) : (
                    <Link
                      href="/messages"
                      className="inline-flex h-9 items-center rounded-none border border-[#DCE2DE] bg-white px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#EEF1EF]"
                    >
                      Message
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-[14px] font-semibold text-[#171A18]">
              Incoming requests ({incoming.length})
            </h2>
            {incoming.length === 0 ? (
              <StatePanel title="No incoming connection requests" />
            ) : (
              <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                {incoming.map((req) => (
                  <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <Link href={`/profile/${req.peer.username}`} className="flex items-center gap-3 min-w-0">
                      <UserAvatar name={req.peer.displayName} size="sm" tone="ink" />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#171A18]">
                          {req.peer.displayName}
                        </p>
                        <p className="truncate text-[12px] text-[#58605A]">
                          @{req.peer.username}
                        </p>
                      </div>
                    </Link>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleRespond(req.id, "accept")}
                        className="rounded-none bg-[#B7F34A] px-4 py-1.5 text-[12px] text-[#141715]"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRespond(req.id, "reject")}
                        className="rounded-none border border-[#DCE2DE] px-3 py-1.5 text-[12px] text-[#58605A]"
                      >
                        Ignore
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {outgoing.length > 0 ? (
            <section>
              <h2 className="mb-2 text-[14px] font-semibold text-[#171A18]">
                Sent requests ({outgoing.length})
              </h2>
              <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                {outgoing.map((req) => (
                  <div key={req.id} className="flex items-center justify-between gap-3 p-4">
                    <span className="text-[14px] font-semibold text-[#171A18]">
                      {req.peer.displayName} (@{req.peer.username})
                    </span>
                    <span className="border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1 text-[12px] text-[#58605A]">
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {tab === "connections" && (
        <div>
          {connections.length === 0 ? (
            <StatePanel
              title="No accepted connections yet"
              description="Send requests from the Discover tab to grow your network."
              actionLabel="Browse people"
              onAction={() => setTab("discover")}
            />
          ) : (
            <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
              {connections.map((conn) => (
                <div key={conn.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <Link href={`/profile/${conn.peer.username}`} className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={conn.peer.displayName} size="sm" tone="ink" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#171A18]">
                        {conn.peer.displayName}
                      </p>
                      <p className="truncate text-[12px] text-[#58605A]">
                        @{conn.peer.username}
                        {conn.peer.headline ? ` · ${conn.peer.headline}` : ""}
                      </p>
                    </div>
                  </Link>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleStartChat(conn.peer.id)}
                      className="rounded-none border border-[#171A18] bg-[#171A18] px-3.5 py-1.5 text-[12px] text-white"
                    >
                      Message
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDisconnect(conn.peer.id)}
                      className="rounded-none border border-[#DCE2DE] px-3 py-1.5 text-[12px] text-[#58605A] hover:text-[#D95757]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
