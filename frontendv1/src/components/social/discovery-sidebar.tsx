"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { rafterApi, type PublicProfileDto, type CommunityDto, type EventDto } from "@/lib/api";
import {
  DEMO_COMMUNITIES,
  DEMO_CONNECTIONS,
  DEMO_EVENTS,
} from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

function parseEventDateParts(dateLabel: string): { month: string; day: string } {
  const match = dateLabel.match(/^([A-Za-z]{3})\s+(\d{1,2})/);
  if (!match) return { month: "EVT", day: "•" };
  return { month: match[1].toUpperCase(), day: match[2] };
}

function PanelHeader({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2.5">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-[#B7F34A]" />
        <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[#171A18]">{title}</h2>
      </div>
      <Link
        href={href}
        className="text-[12px] font-normal text-[#58605A] transition-[color] duration-150 hover:text-[#171A18]"
      >
        {linkLabel}
      </Link>
    </div>
  );
}

export function SuggestedUsers() {
  const { apiStatus, connectedIds, toggleConnect } = useRafterDemo();
  const [remotePeople, setRemotePeople] = useState<PublicProfileDto[]>([]);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    rafterApi.profiles
      .suggestions(3)
      .then((res) => {
        if (active && res.data.length > 0) setRemotePeople(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiStatus]);

  const people =
    remotePeople.length > 0
      ? remotePeople.map((p) => ({
          id: p.id,
          name: p.displayName,
          role: p.headline || `@${p.username}`,
          href: `/profile/${p.username}`,
          isRemote: true,
        }))
      : DEMO_CONNECTIONS.slice(0, 3).map((p) => ({
          id: p.id,
          name: p.name,
          role: p.role,
          href: "/connect",
          isRemote: false,
        }));

  return (
    <section
      aria-label="People to follow"
      className="border border-[#E5E9E6] bg-white"
    >
      <PanelHeader title="People to follow" href="/connect" linkLabel="See all" />

      <ul className="divide-y divide-[#E5E9E6]">
        {people.map((person) => {
          const connected = connectedIds.includes(person.id);
          return (
            <li
              key={person.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
            >
              <Link href={person.href} className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  name={person.name}
                  size="sm"
                  tone={connected ? "ink" : "soft"}
                  className="h-9 w-9 text-[13px]"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold leading-snug text-[#171A18]">
                    {person.name}
                  </span>
                  <span className="block truncate text-[12px] font-normal leading-snug text-[#747C76]">
                    {person.role}
                  </span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  toggleConnect(person.id);
                  if (person.isRemote && !connected) {
                    void rafterApi.connections.sendRequest(person.id).catch(() => {});
                  }
                }}
                className={`h-8 shrink-0 rounded-none border px-3 text-[12px] font-normal transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
                  connected
                    ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                    : "border-[#171A18] bg-[#171A18] text-white hover:bg-[#252A27]"
                }`}
              >
                {connected ? "Pending" : "Connect"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CommunityWidget() {
  const { apiStatus, joinedCommunityIds, toggleJoinCommunity } = useRafterDemo();
  const [remoteCommunities, setRemoteCommunities] = useState<CommunityDto[]>([]);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    rafterApi.communities
      .list({ limit: 3 })
      .then((res) => {
        if (active && res.data.length > 0) setRemoteCommunities(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiStatus]);

  const items =
    remoteCommunities.length > 0
      ? remoteCommunities.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          category: c.category,
          meta: `${c.memberCount.toLocaleString()} members`,
          isJoined: c.isJoined || joinedCommunityIds.includes(c.id),
          isRemote: true,
        }))
      : DEMO_COMMUNITIES.slice(0, 3).map((c) => ({
          id: c.id,
          slug: c.id,
          name: c.name,
          category: c.category,
          meta: `${c.membersLabel} · ${c.newPostsCount} new`,
          isJoined: joinedCommunityIds.includes(c.id),
          isRemote: false,
        }));

  return (
    <section
      aria-label="Communities"
      className="border border-[#E5E9E6] bg-white"
    >
      <PanelHeader title="Communities" href="/communities" linkLabel="Explore" />

      <ul className="divide-y divide-[#E5E9E6]">
        {items.map((community) => {
          const joined = community.isJoined;
          const avatarTone =
            community.category === "Design"
              ? "purple"
              : community.category === "Founders"
                ? "lime"
                : "blue";

          return (
            <li
              key={community.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
            >
              <Link
                href={`/communities/${community.slug}`}
                className="flex min-w-0 items-center gap-3"
              >
                <UserAvatar
                  name={community.name}
                  size="sm"
                  tone={avatarTone}
                  className="h-9 w-9 text-[13px]"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold leading-snug text-[#171A18]">
                    {community.name}
                  </span>
                  <span className="block truncate text-[12px] font-normal leading-snug text-[#747C76] tabular-nums">
                    {community.meta}
                  </span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  toggleJoinCommunity(community.id);
                  if (community.isRemote) {
                    const req = joined
                      ? rafterApi.communities.leave(community.slug)
                      : rafterApi.communities.join(community.slug);
                    void req.catch(() => {});
                  }
                }}
                className={`h-8 shrink-0 rounded-none border px-3 text-[12px] font-normal transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
                  joined
                    ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                    : "border-[#DCE2DE] bg-white text-[#171A18] hover:border-[#171A18] hover:bg-[#EEF1EF]"
                }`}
              >
                {joined ? "Joined" : "Join"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function EventWidget() {
  const { apiStatus, registeredEventIds, toggleRegisterEvent } = useRafterDemo();
  const [remoteEvents, setRemoteEvents] = useState<EventDto[]>([]);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    rafterApi.events
      .list({ limit: 2 })
      .then((res) => {
        if (active && res.data.length > 0) setRemoteEvents(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiStatus]);

  const items =
    remoteEvents.length > 0
      ? remoteEvents.map((e) => {
          const dt = new Date(e.startsAt);
          return {
            id: e.id,
            title: e.title,
            meta: e.location ?? "Online",
            date: {
              month: dt.toLocaleString("en-US", { month: "short" }).toUpperCase(),
              day: String(dt.getDate()),
            },
            registered:
              e.viewerRegistrationStatus === "REGISTERED" ||
              registeredEventIds.includes(e.id),
            isRemote: true,
          };
        })
      : DEMO_EVENTS.slice(0, 2).map((e) => ({
          id: e.id,
          title: e.title,
          meta: `${e.format} · ${e.organizer}`,
          date: parseEventDateParts(e.dateLabel),
          registered: registeredEventIds.includes(e.id),
          isRemote: false,
        }));

  return (
    <section
      aria-label="Upcoming events"
      className="border border-[#E5E9E6] bg-white"
    >
      <PanelHeader title="Upcoming events" href="/events" linkLabel="All events" />

      <ul className="divide-y divide-[#E5E9E6]">
        {items.map((event, index) => {
          const isFeatured = index === 0;
          return (
            <li
              key={event.id}
              className="flex items-center justify-between gap-3 px-4 py-3 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
            >
              <Link href={`/events/${event.id}`} className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center border ${
                    isFeatured
                      ? "border-[#141715] bg-[#141715] text-white"
                      : "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                  }`}
                >
                  <span
                    className={`text-[12px] font-normal leading-none ${
                      isFeatured ? "text-[#C5CEC8]" : "text-[#58605A]"
                    }`}
                  >
                    {event.date.month}
                  </span>
                  <span
                    className={`mt-0.5 text-[14px] font-semibold leading-none tabular-nums ${
                      isFeatured ? "text-[#B7F34A]" : "text-[#171A18]"
                    }`}
                  >
                    {event.date.day}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold leading-snug text-[#171A18]">
                    {event.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] font-normal leading-snug text-[#747C76]">
                    {event.meta}
                  </span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  toggleRegisterEvent(event.id);
                  if (event.isRemote) {
                    const req = event.registered
                      ? rafterApi.events.unregister(event.id)
                      : rafterApi.events.register(event.id);
                    void req.catch(() => {});
                  }
                }}
                className={`h-8 shrink-0 rounded-none border px-3 text-[12px] font-normal transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
                  event.registered
                    ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                    : isFeatured
                      ? "border-[#A5E83A] bg-[#B7F34A] text-[#171A18] hover:bg-[#A5E83A]"
                      : "border-[#DCE2DE] bg-white text-[#171A18] hover:border-[#171A18] hover:bg-[#EEF1EF]"
                }`}
              >
                {event.registered ? "Going" : "RSVP"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function DiscoverySidebar() {
  return (
    <aside
      aria-label="Discovery"
      className="sticky top-[60px] hidden h-fit max-h-[calc(100vh-60px)] w-full min-w-0 flex-col gap-4 overflow-hidden bg-white px-5 py-4 lg:flex xl:px-6"
    >
      <SuggestedUsers />
      <CommunityWidget />
      <EventWidget />
    </aside>
  );
}
