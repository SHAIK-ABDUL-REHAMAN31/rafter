import Link from "next/link";

interface StatePanelProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  tone?: "neutral" | "error";
}

export function StatePanel({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  tone = "neutral",
}: StatePanelProps) {
  const borderClass = tone === "error" ? "border-[#D95757]" : "border-[#E5E9E6]";
  const bgClass = tone === "error" ? "bg-[#FFEFE8]" : "bg-white";

  return (
    <div className={`rounded-none border ${borderClass} ${bgClass} px-5 py-8 text-center`}>
      <p className="text-[15px] font-semibold text-[#171A18]">{title}</p>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-[#58605A]">
          {description}
        </p>
      ) : null}
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-4 inline-flex items-center justify-center rounded-none bg-[#171A18] px-4 py-2 text-[13px] text-white transition-colors duration-150 hover:bg-[#2a2f2c]"
        >
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onAction && !actionHref ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center justify-center rounded-none bg-[#171A18] px-4 py-2 text-[13px] text-white transition-colors duration-150 hover:bg-[#2a2f2c]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
