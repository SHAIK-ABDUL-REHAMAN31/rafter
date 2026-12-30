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
  { label: "Edit profile", desc: "Update your name, bio, and skills", href: "/settings/profile" },
  { label: "Account", desc: "Email address, handle, and connected accounts", href: "/settings/account" },
  { label: "Privacy & security", desc: "Password, session activity, and visibility", href: "/settings/security" },
  { label: "Notifications", desc: "Manage alerts across jobs, communities, and events", href: "/settings/notifications" },
  { label: "Appearance & language", desc: "Theme tokens and regional preferences", href: "/settings/preferences" },
  { label: "Billing & plan", desc: "Subscription status and plan options", href: "/premium" },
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
    <div className="mx-auto flex max-w-[820px] flex-col gap-6">
      <div className="border-b border-[#E5E9E6] pb-5">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Settings</h1>
        <p className="mt-1 text-[14px] font-normal text-[#58605A]">
          Manage your account, privacy, and preferences.
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border border-[#E5E9E6] bg-white p-5">
        <div className="flex items-center gap-3.5">
          <UserAvatar name={user.name} size="md" tone="ink" />
          <div>
            <p className="text-[16px] font-semibold text-[#171A18]">{user.name}</p>
            <p className="text-[13px] font-normal text-[#747C76]">{user.handle}</p>
          </div>
        </div>
        <Link
          href="/settings/profile"
          className="inline-flex h-9 items-center rounded-none border border-[#DCE2DE] bg-white px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#EEF1EF]"
        >
          Edit
        </Link>
      </div>

      <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        {SETTINGS_ROWS.map((row) => (
          <Link
            key={row.href}
            href={row.href}
            className="flex items-center justify-between gap-4 p-5 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
          >
            <div>
              <p className="text-[15px] font-semibold text-[#171A18]">{row.label}</p>
              <p className="mt-0.5 text-[13px] font-normal text-[#747C76]">{row.desc}</p>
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
          className="h-10 rounded-none border border-[#D95757] bg-white px-5 text-[13px] font-normal text-[#D95757] transition-[background-color] duration-150 hover:bg-[#FFEFE8] disabled:opacity-50"
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );
}
