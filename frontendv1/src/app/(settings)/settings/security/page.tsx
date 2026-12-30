"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { rafterApi, type BlockDto, type ProfileVisibility } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

const VISIBILITY_OPTIONS: Array<{ value: ProfileVisibility; label: string; desc: string }> = [
  { value: "PUBLIC", label: "Public", desc: "Anyone on Rafter can view your profile." },
  { value: "CONNECTIONS", label: "Connections only", desc: "Only accepted connections can see your profile." },
  { value: "PRIVATE", label: "Private", desc: "Only you can view your profile details." },
];

export default function SecuritySettingsPage() {
  const { showToast } = useToast();
  const [visibility, setVisibility] = useState<ProfileVisibility>("PUBLIC");
  const [blocks, setBlocks] = useState<BlockDto[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    rafterApi.profiles
      .getMe()
      .then((res) => {
        if (active) setVisibility(res.data.profileVisibility);
      })
      .catch(() => {});
    rafterApi.moderation
      .listBlocks()
      .then((res) => {
        if (active) setBlocks(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSaveVisibility = async (next: ProfileVisibility) => {
    setVisibility(next);
    setSaving(true);
    try {
      await rafterApi.profiles.updateMe({ profileVisibility: next });
      showToast("Privacy setting updated", "success");
    } catch {
      showToast("Could not update privacy setting", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (userId: string) => {
    try {
      await rafterApi.moderation.unblockUser(userId);
      setBlocks((prev) => prev.filter((item) => item.blockedId !== userId));
      showToast("User unblocked");
    } catch {
      showToast("Could not unblock user", "error");
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link href="/settings" className="text-[13px] text-[#58605A] hover:text-[#171A18] hover:underline">
        ← Back to Settings
      </Link>
      <h1 className="mt-3 text-[22px] font-semibold text-[#171A18]">Security & Privacy</h1>

      <section className="mt-5 border border-[#E5E9E6] bg-white p-5">
        <h2 className="text-[14px] font-semibold text-[#171A18]">Profile visibility</h2>
        <div className="mt-3 space-y-2">
          {VISIBILITY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={saving}
              onClick={() => void handleSaveVisibility(option.value)}
              className={`flex w-full items-start justify-between rounded-none border px-3.5 py-3 text-left transition-colors duration-150 ${
                visibility === option.value
                  ? "border-[#171A18] bg-[#F0FBD9]"
                  : "border-[#E5E9E6] bg-white hover:bg-[#F7F8F7]"
              }`}
            >
              <div>
                <p className="text-[13px] font-semibold text-[#171A18]">{option.label}</p>
                <p className="mt-0.5 text-[12px] text-[#58605A]">{option.desc}</p>
              </div>
              <span className="text-[12px] text-[#171A18]">
                {visibility === option.value ? "Active" : "Select"}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-5 border border-[#E5E9E6] bg-white p-5">
        <h2 className="text-[14px] font-semibold text-[#171A18]">Blocked users</h2>
        {blocks.length === 0 ? (
          <p className="mt-2 text-[13px] text-[#58605A]">You have not blocked anyone.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E5E9E6] border border-[#E5E9E6]">
            {blocks.map((block) => (
              <li key={block.blockedId} className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-[13px] text-[#171A18]">
                  {block.blocked?.displayName ?? block.blockedId}
                </span>
                <button
                  type="button"
                  onClick={() => void handleUnblock(block.blockedId)}
                  className="rounded-none border border-[#DCE2DE] px-3 py-1 text-[12px] text-[#171A18] hover:bg-[#F7F8F7]"
                >
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
