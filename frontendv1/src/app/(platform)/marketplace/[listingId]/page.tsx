"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { DEMO_MARKETPLACE_ITEMS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { useToast } from "@/components/ui/toast";
import { StatePanel } from "@/components/ui/state-panel";

export default function MarketplaceListingDetailPage() {
  const { listingId } = useParams<{ listingId: string }>();
  const { cartIds, toggleCart, savedIds, toggleSaved } = useRafterDemo();
  const { showToast } = useToast();

  const item = DEMO_MARKETPLACE_ITEMS.find((entry) => entry.id === listingId) ?? null;

  if (!item) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Listing not found"
          description="This marketplace item may have been removed."
          actionLabel="Back to Marketplace"
          actionHref="/marketplace"
        />
      </div>
    );
  }

  const inCart = cartIds.includes(item.id);
  const saved = savedIds.includes(item.id);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Link
        href="/marketplace"
        className="text-[13px] text-[#58605A] underline-offset-2 hover:text-[#171A18] hover:underline"
      >
        ← Back to Marketplace
      </Link>

      <article className="mt-4 rounded-none border border-[#E5E9E6] bg-white">
        <div className="border-b border-[#E5E9E6] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] text-[#58605A]">
                {item.category} · Sold by {item.sellerName}
              </p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#171A18]">
                {item.title}
              </h1>
              <p className="mt-2 text-[18px] font-semibold text-[#171A18] tabular-nums">
                ₹{item.price.toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSaved(item.id)}
                className="rounded-none border border-[#DCE2DE] px-4 py-2 text-[13px] text-[#171A18]"
              >
                {saved ? "Saved" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleCart(item.id);
                  showToast(inCart ? "Removed from bag" : "Added to bag", "success");
                }}
                className="rounded-none bg-[#B7F34A] px-5 py-2 text-[13px] text-[#141715] hover:bg-[#A5E83A]"
              >
                {inCart ? "In bag" : "Add to bag"}
              </button>
            </div>
          </div>
        </div>
        <div className="p-5 space-y-3">
          <h2 className="text-[14px] font-semibold text-[#171A18]">Details</h2>
          <p className="text-[14px] leading-relaxed text-[#171A18]">
            Verified creator asset ready for instant handoff after checkout. Contact the
            seller via Messages for custom licensing or questions.
          </p>
          <p className="text-[12px] text-[#58605A] tabular-nums">
            Rating: {item.rating} / 5 · Delivery: {item.deliveryTime}
          </p>
        </div>
      </article>
    </div>
  );
}
