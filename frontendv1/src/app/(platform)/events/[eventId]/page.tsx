"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { rafterApi, type EventDto } from "@/lib/api";
import { DEMO_EVENTS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { useToast } from "@/components/ui/toast";
import { StatePanel } from "@/components/ui/state-panel";
import { ListSkeletonRows } from "@/components/ui/skeleton";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { registeredEventIds, toggleRegisterEvent } = useRafterDemo();
  const { showToast } = useToast();

  const [remoteEvent, setRemoteEvent] = useState<EventDto | null>(null);
  const [loading, setLoading] = useState(UUID_REGEX.test(eventId));
  const [busy, setBusy] = useState(false);

  const mockEvent = DEMO_EVENTS.find((item) => item.id === eventId) ?? null;

  useEffect(() => {
    if (!UUID_REGEX.test(eventId)) return;
    let active = true;
    rafterApi.events
      .getById(eventId)
      .then((res) => {
        if (active) setRemoteEvent(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <ListSkeletonRows count={3} />
      </div>
    );
  }

  const event = remoteEvent
    ? {
        id: remoteEvent.id,
        title: remoteEvent.title,
        description: remoteEvent.description,
        location: remoteEvent.location ?? "Online",
        date: new Date(remoteEvent.startsAt).toLocaleString(),
        capacity: remoteEvent.capacity,
        registeredCount: remoteEvent.registeredCount ?? 0,
        isRemoteApi: true,
        isRegistered: remoteEvent.viewerRegistrationStatus === "REGISTERED",
      }
    : mockEvent
      ? {
          id: mockEvent.id,
          title: mockEvent.title,
          description: mockEvent.description,
          location: mockEvent.location,
          date: mockEvent.dateLabel,
          capacity: null,
          registeredCount: 0,
          isRemoteApi: false,
          isRegistered: registeredEventIds.includes(mockEvent.id),
        }
      : null;

  if (!event) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Event not found"
          description="This event may have ended or been removed."
          actionLabel="Back to Events"
          actionHref="/events"
        />
      </div>
    );
  }

  const handleToggleRsvp = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (event.isRemoteApi) {
        if (event.isRegistered) {
          await rafterApi.events.unregister(event.id);
          setRemoteEvent((prev) =>
            prev
              ? {
                  ...prev,
                  viewerRegistrationStatus: "CANCELLED",
                  registeredCount: Math.max(0, (prev.registeredCount ?? 1) - 1),
                }
              : prev,
          );
          showToast("RSVP cancelled");
        } else {
          await rafterApi.events.register(event.id);
          setRemoteEvent((prev) =>
            prev
              ? {
                  ...prev,
                  viewerRegistrationStatus: "REGISTERED",
                  registeredCount: (prev.registeredCount ?? 0) + 1,
                }
              : prev,
          );
          showToast("You're registered for this event", "success");
        }
      } else {
        toggleRegisterEvent(event.id);
        showToast(event.isRegistered ? "RSVP cancelled" : "Registered", "success");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update RSVP", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Link
        href="/events"
        className="text-[13px] text-[#58605A] underline-offset-2 hover:text-[#171A18] hover:underline"
      >
        ← Back to Events
      </Link>

      <article className="mt-4 rounded-none border border-[#E5E9E6] bg-white">
        <div className="border-b border-[#E5E9E6] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] text-[#58605A]">{event.date}</p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#171A18]">
                {event.title}
              </h1>
              <p className="mt-1 text-[13px] text-[#58605A]">{event.location}</p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggleRsvp()}
              className={`rounded-none px-5 py-2 text-[13px] transition-colors duration-150 ${
                event.isRegistered
                  ? "border border-[#DCE2DE] bg-[#F0FBD9] text-[#171A18] hover:bg-[#DCEFB4]"
                  : "bg-[#B7F34A] text-[#141715] hover:bg-[#A5E83A]"
              }`}
            >
              {busy
                ? "Updating…"
                : event.isRegistered
                  ? "Registered (Cancel)"
                  : "Register now"}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-[12px] text-[#58605A] tabular-nums">
            <span>{event.registeredCount} attending</span>
            {event.capacity ? <span>Capacity: {event.capacity}</span> : null}
          </div>
        </div>
        <div className="p-5">
          <h2 className="text-[14px] font-semibold text-[#171A18]">Details</h2>
          <p className="mt-2 whitespace-pre-line break-words text-[14px] leading-relaxed text-[#171A18]">
            {event.description}
          </p>
        </div>
      </article>
    </div>
  );
}
