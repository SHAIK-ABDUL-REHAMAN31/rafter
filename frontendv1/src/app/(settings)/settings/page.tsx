"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ONBOARDED_COOKIE } from "@/lib/supabase/config";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const SETTINGS_ROWS = [
  { label: "Edit Profile", desc: "Update your name, avatar initial, bio, and skills", href: "/settings/profile" },
  { label: "Account", desc: "Email address, handle, and connected accounts", href: "/settings/account" },
  { label: "Privacy & Security", desc: "Password, session activity, and visibility", href: "/settings/security" },
  { label: "Notifications", desc: "Manage alerts across jobs, communities, and events", href: "/settings/notifications" },
  { label: "Appearance & Language", desc: "Theme tokens and regional preferences", href: "/settings/preferences" },
  { label: "Billing & Go Premium", desc: "Subscription status and exclusive perks", href: "/premium" },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useRafterDemo();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/auth/signout", { method: "POST" }).catch(() => null);
    document.cookie = `${ONBOARDED_COOKIE}=; path=/; max-age=0; samesite=lax`;
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut({ scope: "local" });
    }
    router.push("/signin");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#747C76]">
          Manage your RAFTER account, preferences, and subscription.
        </p>
      </div>

      {/* User card matching Screen 22 */}
      <div className="flex items-center justify-between gap-4 rounded-[24px] border border-[#E5E9E6] bg-white p-5">
        <div className="flex items-center gap-3.5">
          <UserAvatar name={user.name} size="md" tone="ink" />
          <div>
            <p className="text-base font-semibold text-[#171A18]">{user.name}</p>
            <p className="text-xs text-[#747C76]">{user.handle}</p>
          </div>
        </div>
        <Link
          href="/settings/profile"
          className="rounded-full bg-[#F7F8F7] px-4 py-2 text-xs font-semibold text-[#171A18] hover:bg-[#EEF1EF]"
        >
          Edit
        </Link>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-[#E5E9E6] bg-white divide-y divide-[#EEF1EF]">
        {SETTINGS_ROWS.map((row) => (
          <Link
            key={row.href}
            href={row.href}
            className="flex items-center justify-between gap-4 p-5 transition-colors hover:bg-[#F7F8F7]"
          >
            <div>
              <p className="text-sm font-semibold text-[#171A18]">{row.label}</p>
              <p className="mt-0.5 text-xs text-[#747C76]">{row.desc}</p>
            </div>
            <ArrowRightIcon className="h-4 w-4 shrink-0 text-[#747C76]" />
          </Link>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          className="rounded-full border border-[#D95757]/30 bg-white px-6 py-2.5 text-sm font-semibold text-[#D95757] hover:bg-[#D95757]/10 disabled:opacity-60"
        >
          {signingOut ? "Signing Out..." : "Sign Out"}
        </button>
      </div>
    </div>
  );
}
