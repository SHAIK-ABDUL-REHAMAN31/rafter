"use client";

import Link from "next/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_CONNECTIONS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

export default function ConnectPage() {
  const { connectedIds, toggleConnect } = useRafterDemo();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
          Connect
        </h1>
        <p className="mt-1 text-sm text-[#747C76]">
          Meet builders, designers, founders, and mentors across the RAFTER network.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {DEMO_CONNECTIONS.map((person) => {
          const connected = connectedIds.includes(person.id);
          return (
            <article
              key={person.id}
              className="flex flex-col justify-between rounded-[24px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <UserAvatar name={person.name} size="md" tone="ink" />
                    <div>
                      <h2 className="text-[17px] font-semibold leading-tight text-[#171A18]">
                        {person.name}
                      </h2>
                      <p className="mt-0.5 text-xs font-normal text-[#747C76]">{person.handle}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F7F8F7] px-2.5 py-1 text-[11px] font-medium text-[#747C76]">
                    {person.mutualCount} mutual
                  </span>
                </div>

                <p className="mt-3 text-sm font-medium text-[#171A18]">{person.role}</p>
                <p className="text-xs text-[#747C76]">{person.location}</p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {person.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1 text-[11px] font-medium text-[#171A18]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleConnect(person.id)}
                  className={`flex-1 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors ${
                    connected
                      ? "bg-[#F0FBD9] text-[#171A18] border border-[#B7F34A]"
                      : "bg-[#B7F34A] text-[#171A18] hover:bg-[#A5E83A]"
                  }`}
                >
                  {connected ? "Connected ✓" : "Connect"}
                </button>
                <Link
                  href="/messages"
                  className="rounded-full border border-[#E5E9E6] bg-white px-4 py-2.5 text-xs font-semibold text-[#171A18] hover:bg-[#EEF1EF]"
                >
                  Message
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
