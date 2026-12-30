"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { rafterApi } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

export default function NotificationSettingsPage() {
  const { showToast } = useToast();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    rafterApi.profiles
      .getMe()
      .then((res) => {
        if (!active) return;
        setEmailNotifications(res.data.settings.emailNotifications);
        setPushNotifications(res.data.settings.pushNotifications);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateSetting = async (patch: {
    emailNotifications?: boolean;
    pushNotifications?: boolean;
  }) => {
    setSaving(true);
    try {
      const res = await rafterApi.profiles.updateSettings(patch);
      setEmailNotifications(res.data.emailNotifications);
      setPushNotifications(res.data.pushNotifications);
      showToast("Notification settings saved", "success");
    } catch {
      showToast("Could not update settings", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link href="/settings" className="text-[13px] text-[#58605A] hover:text-[#171A18] hover:underline">
        ← Back to Settings
      </Link>
      <h1 className="mt-3 text-[22px] font-semibold text-[#171A18]">Notifications</h1>

      <div className="mt-5 divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-[14px] font-semibold text-[#171A18]">Email notifications</p>
            <p className="mt-0.5 text-[12px] text-[#58605A]">
              Receive summaries for connection requests, messages, and job updates.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void updateSetting({ emailNotifications: !emailNotifications })
            }
            className={`shrink-0 rounded-none border px-4 py-1.5 text-[12px] transition-colors duration-150 ${
              emailNotifications
                ? "border-[#171A18] bg-[#B7F34A] text-[#141715]"
                : "border-[#DCE2DE] bg-white text-[#58605A]"
            }`}
          >
            {emailNotifications ? "On" : "Off"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-[14px] font-semibold text-[#171A18]">Push notifications</p>
            <p className="mt-0.5 text-[12px] text-[#58605A]">
              Get real-time alerts for comments, reactions, and direct messages.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void updateSetting({ pushNotifications: !pushNotifications })
            }
            className={`shrink-0 rounded-none border px-4 py-1.5 text-[12px] transition-colors duration-150 ${
              pushNotifications
                ? "border-[#171A18] bg-[#B7F34A] text-[#141715]"
                : "border-[#DCE2DE] bg-white text-[#58605A]"
            }`}
          >
            {pushNotifications ? "On" : "Off"}
          </button>
        </div>
      </div>
    </div>
  );
}
