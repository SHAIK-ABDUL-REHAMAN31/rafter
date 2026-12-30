export function SkeletonBlock({ className = "h-4 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-none bg-[#EEF1EF] ${className}`}
    />
  );
}

export function FeedSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-[#E5E9E6]" role="status" aria-label="Loading feed">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="py-5 px-4 sm:px-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-full bg-[#EEF1EF]" />
            <div className="space-y-1.5 flex-1">
              <SkeletonBlock className="h-3.5 w-36" />
              <SkeletonBlock className="h-3 w-24" />
            </div>
          </div>
          <SkeletonBlock className="h-3.5 w-full" />
          <SkeletonBlock className="h-3.5 w-4/5" />
          <SkeletonBlock className="h-52 w-full" />
        </div>
      ))}
    </div>
  );
}

export function ListSkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white" role="status" aria-label="Loading list">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="p-4 space-y-2">
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}
