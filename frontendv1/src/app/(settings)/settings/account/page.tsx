"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { rafterApi } from "@/lib/api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";

export default function AccountSettingsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState<string>("Loading…");
  const [providers, setProviders] = useState<string[]>([]);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email ?? "No email");
        setProviders(
          (data.user.app_metadata?.providers as string[] | undefined) ?? ["email"],
        );
      }
    });
  }, []);

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      await rafterApi.moderation.deactivateMe();
      const supabase = createSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut({ scope: "global" });
      showToast("Account deactivated");
      router.push("/signin");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not deactivate account", "error");
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link href="/settings" className="text-[13px] text-[#58605A] hover:text-[#171A18] hover:underline">
        ← Back to Settings
      </Link>
      <h1 className="mt-3 text-[22px] font-semibold text-[#171A18]">Account</h1>

      <div className="mt-5 divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        <div className="p-5">
          <p className="text-[12px] uppercase tracking-wide text-[#58605A]">Email address</p>
          <p className="mt-1 text-[14px] text-[#171A18]">{email}</p>
        </div>
        <div className="p-5">
          <p className="text-[12px] uppercase tracking-wide text-[#58605A]">Connected sign-in methods</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {providers.map((provider) => (
              <span
                key={provider}
                className="rounded-none border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1 text-[12px] capitalize text-[#171A18]"
              >
                {provider}
              </span>
            ))}
          </div>
        </div>
        <div className="p-5">
          <h2 className="text-[14px] font-semibold text-[#D95757]">Deactivate account</h2>
          <p className="mt-1 text-[13px] text-[#58605A]">
            Deactivating hides your profile, posts, and messages immediately.
          </p>
          <button
            type="button"
            onClick={() => setDeactivateOpen(true)}
            className="mt-3 rounded-none border border-[#D95757] bg-[#FFEFE8] px-4 py-2 text-[13px] text-[#D95757] hover:bg-[#D95757] hover:text-white transition-colors duration-150"
          >
            Deactivate account
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deactivateOpen}
        title="Deactivate your Rafter account?"
        description="You will be signed out immediately and your profile will be hidden from other users."
        confirmLabel="Deactivate"
        destructive
        busy={busy}
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={() => void handleDeactivate()}
      />
    </div>
  );
}
