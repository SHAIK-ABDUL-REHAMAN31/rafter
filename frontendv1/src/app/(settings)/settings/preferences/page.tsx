"use client";

import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/toast";

export default function PreferencesSettingsPage() {
  const { showToast } = useToast();
  const [language, setLanguage] = useState("en");
  const [compactDensity, setCompactDensity] = useState(false);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link href="/settings" className="text-[13px] text-[#58605A] hover:text-[#171A18] hover:underline">
        ← Back to Settings
      </Link>
      <h1 className="mt-3 text-[22px] font-semibold text-[#171A18]">Preferences</h1>

      <div className="mt-5 divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <label htmlFor="pref-language" className="text-[14px] font-semibold text-[#171A18]">
              Language
            </label>
            <p className="mt-0.5 text-[12px] text-[#58605A]">
              Default display language for menus and labels.
            </p>
          </div>
          <select
            id="pref-language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              showToast("Language preference saved", "success");
            }}
            className="rounded-none border border-[#DCE2DE] bg-white px-3 py-1.5 text-[13px] text-[#171A18]"
          >
            <option value="en">English</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-[14px] font-semibold text-[#171A18]">Compact feed density</p>
            <p className="mt-0.5 text-[12px] text-[#58605A]">
              Tighter vertical spacing for scanning more posts per screen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCompactDensity((prev) => !prev);
              showToast("Display preference updated");
            }}
            className={`shrink-0 rounded-none border px-4 py-1.5 text-[12px] ${
              compactDensity
                ? "border-[#171A18] bg-[#B7F34A] text-[#141715]"
                : "border-[#DCE2DE] bg-white text-[#58605A]"
            }`}
          >
            {compactDensity ? "On" : "Off"}
          </button>
        </div>
      </div>
    </div>
  );
}
