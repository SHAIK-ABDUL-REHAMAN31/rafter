interface UserAvatarProps {
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  tone?: "ink" | "lime" | "purple" | "blue" | "soft";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "h-7 w-7 text-xs",
  sm: "h-9 w-9 text-sm",
  md: "h-11 w-11 text-base",
  lg: "h-16 w-16 text-2xl",
  xl: "h-24 w-24 text-4xl",
};

const TONE_CLASSES: Record<NonNullable<UserAvatarProps["tone"]>, string> = {
  ink: "bg-[#171A18] text-[#B7F34A] border border-[#252A27]",
  lime: "bg-[#B7F34A] text-[#171A18] border border-[#A5E83A]",
  purple: "bg-[#EFEFFA] text-[#5B4CE0] border border-[#E1E0F5]",
  blue: "bg-[#EEF3FA] text-[#2F66C8] border border-[#DFE7F2]",
  soft: "bg-[#EEF1EF] text-[#171A18] border border-[#E5E9E6]",
};

/**
 * Displays a crisp first-letter initial avatar for any user or creator name.
 */
export function UserAvatar({
  name,
  size = "sm",
  tone = "ink",
  className = "",
}: UserAvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || "R";

  return (
    <span
      aria-label={`${name} avatar`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      {initial}
    </span>
  );
}
