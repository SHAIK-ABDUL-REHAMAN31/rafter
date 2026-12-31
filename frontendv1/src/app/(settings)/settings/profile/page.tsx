"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { rafterApi } from "@/lib/api";
import { useS3Upload } from "@/hooks/data/use-s3-upload";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { useToast } from "@/components/ui/toast";

async function cropSquareAvatar(file: File, size = 400): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const sx = Math.max(0, Math.floor((img.width - side) / 2));
      const sy = Math.max(0, Math.floor((img.height - side) / 2));
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], "avatar.webp", { type: "image/webp" }));
        },
        "image/webp",
        0.86,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function ProfileSettingsPage() {
  const { user, updateUser } = useRafterDemo();
  const { showToast } = useToast();
  const avatarUpload = useS3Upload("AVATAR");
  const coverUpload = useS3Upload("COVER");

  const [displayName, setDisplayName] = useState(user.name);
  const [username, setUsername] = useState(user.handle);
  const [headline, setHeadline] = useState(user.headline);
  const [bio, setBio] = useState(user.bio);
  const [location, setLocation] = useState(user.location);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [skillsText, setSkillsText] = useState((user.skills ?? []).join(", "));
  const [avatarKey, setAvatarKey] = useState<string | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "ok" | "taken">("idle");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    rafterApi.profiles
      .getMe()
      .then((res) => {
        if (!active) return;
        const p = res.data;
        setDisplayName(p.displayName);
        setUsername(p.username);
        setHeadline(p.headline);
        setBio(p.bio);
        setLocation(p.location ?? "");
        setWebsiteUrl(p.websiteUrl ?? "");
        setSkillsText((p.skills ?? []).join(", "));
        if (p.avatarUrl) setAvatarPreviewUrl(p.avatarUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCheckUsername = async (value: string) => {
    const cleaned = value.trim().toLowerCase();
    if (cleaned.length < 3) {
      setUsernameStatus("idle");
      return;
    }
    setUsernameStatus("checking");
    try {
      const res = await rafterApi.profiles.checkUsername(cleaned);
      setUsernameStatus(res.data.available ? "ok" : "taken");
    } catch {
      setUsernameStatus("idle");
    }
  };

  const handleFileUpload = async (
    file: File | undefined,
    kind: "avatar" | "cover",
  ) => {
    if (!file) return;
    try {
      const prepared = kind === "avatar" ? await cropSquareAvatar(file, 400) : file;
      const uploaded =
        kind === "avatar"
          ? await avatarUpload.upload(prepared)
          : await coverUpload.upload(prepared);
      if (kind === "avatar") {
        setAvatarKey(uploaded.s3Key);
        if (uploaded.previewUrl) setAvatarPreviewUrl(uploaded.previewUrl);
      } else {
        setCoverKey(uploaded.s3Key);
      }
      showToast(`${kind === "avatar" ? "Avatar cropped & uploaded" : "Cover uploaded"}. Click Save to apply.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed", "error");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    try {
      await rafterApi.profiles.updateMe({
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        headline: headline.trim(),
        bio: bio.trim(),
        location: location.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        skills,
        ...(avatarKey ? { avatarKey } : {}),
        ...(coverKey ? { coverKey } : {}),
      });
      updateUser({
        name: displayName.trim(),
        handle: username.trim().toLowerCase(),
        headline: headline.trim(),
        bio: bio.trim(),
        location: location.trim(),
        skills,
      });
      showToast("Profile saved", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save profile", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link href="/settings" className="text-[13px] text-[#58605A] hover:text-[#171A18] hover:underline">
        ← Back to Settings
      </Link>
      <h1 className="mt-3 text-[22px] font-semibold text-[#171A18]">Edit profile</h1>
      <p className="mt-1 text-[13px] text-[#58605A]">
        Update your public identity, avatar, cover image, and skills.
      </p>

      <form onSubmit={handleSave} className="mt-5 space-y-4 border border-[#E5E9E6] bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="avatar-upload" className="block text-[13px] text-[#171A18]">
              Profile photo (auto-cropped 1:1)
            </label>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DCE2DE] bg-[#171A18] text-[14px] font-semibold text-white">
                {avatarPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPreviewUrl}
                    alt="Avatar preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (displayName || "R").charAt(0).toUpperCase()
                )}
              </div>
              <input
                id="avatar-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileUpload(e.target.files?.[0], "avatar")}
                className="block min-w-0 flex-1 rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-2.5 py-2 text-[12px]"
              />
            </div>
            {avatarUpload.uploading ? (
              <p className="mt-1 text-[12px] text-[#58605A] tabular-nums">
                Uploading {avatarUpload.progress}%
              </p>
            ) : null}
          </div>
          <div>
            <label htmlFor="cover-upload" className="block text-[13px] text-[#171A18]">
              Cover banner
            </label>
            <input
              id="cover-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileUpload(e.target.files?.[0], "cover")}
              className="mt-1.5 block w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-2.5 py-2 text-[12px]"
            />
            {coverUpload.uploading ? (
              <p className="mt-1 text-[12px] text-[#58605A] tabular-nums">
                Uploading {coverUpload.progress}%
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="displayName" className="block text-[13px] text-[#171A18]">
            Display name
          </label>
          <input
            id="displayName"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
          />
        </div>

        <div>
          <label htmlFor="username" className="block text-[13px] text-[#171A18]">
            Username
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setUsernameStatus("idle");
              }}
              onBlur={(e) => void handleCheckUsername(e.target.value)}
              required
              className="min-w-0 flex-1 rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
            />
            <button
              type="button"
              onClick={() => void handleCheckUsername(username)}
              className="rounded-none border border-[#DCE2DE] px-3 py-2 text-[12px] text-[#171A18] hover:bg-[#F7F8F7]"
            >
              Check
            </button>
          </div>
          {usernameStatus === "ok" ? (
            <p className="mt-1 text-[12px] text-[#279A54]">Username is available.</p>
          ) : usernameStatus === "taken" ? (
            <p className="mt-1 text-[12px] text-[#D95757]">Username is already taken.</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="headline" className="block text-[13px] text-[#171A18]">
            Headline
          </label>
          <input
            id="headline"
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
          />
        </div>

        <div>
          <label htmlFor="bio" className="block text-[13px] text-[#171A18]">
            Bio
          </label>
          <textarea
            id="bio"
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="location" className="block text-[13px] text-[#171A18]">
              Location
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
            />
          </div>
          <div>
            <label htmlFor="website" className="block text-[13px] text-[#171A18]">
              Website
            </label>
            <input
              id="website"
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://"
              className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="skills" className="block text-[13px] text-[#171A18]">
            Skills (comma-separated)
          </label>
          <input
            id="skills"
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="React, TypeScript, Product Design"
            className="mt-1.5 w-full rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px] text-[#171A18]"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving || avatarUpload.uploading || coverUpload.uploading}
            className="rounded-none bg-[#B7F34A] px-5 py-2.5 text-[13px] text-[#141715] transition-colors duration-150 hover:bg-[#A5E83A] disabled:bg-[#EEF1EF] disabled:text-[#58605A]"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
