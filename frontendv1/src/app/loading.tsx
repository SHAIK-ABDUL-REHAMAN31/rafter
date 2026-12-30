import { FeedSkeletonList } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="mx-auto w-full max-w-2xl bg-white py-4">
      <FeedSkeletonList count={3} />
    </div>
  );
}
