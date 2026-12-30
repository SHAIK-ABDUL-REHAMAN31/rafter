"use client";

import Link from "next/link";
import { useState } from "react";
import { SearchIcon, ShoppingCartIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_MARKETPLACE_ITEMS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const MARKETPLACE_FILTERS = ["All", "Services", "Products", "Projects"] as const;

export default function MarketplacePage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof MARKETPLACE_FILTERS)[number]>("All");
  const { cartIds, toggleCart } = useRafterDemo();

  const filtered = DEMO_MARKETPLACE_ITEMS.filter((item) => {
    const matchesFilter = filter === "All" || item.category === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q || item.title.toLowerCase().includes(q) || item.sellerName.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">
            Marketplace
          </h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Services, starter kits, and templates from builders on RAFTER.
          </p>
        </div>

        <span className="inline-flex h-9 items-center gap-2 border border-[#DCE2DE] bg-white px-3.5 text-[13px] font-normal text-[#171A18] tabular-nums">
          <ShoppingCartIcon className="h-4 w-4" />
          <span>Cart ({cartIds.length})</span>
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative max-w-lg">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or services..."
            aria-label="Search marketplace"
            className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white pl-10 pr-4 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {MARKETPLACE_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`h-8 shrink-0 rounded-none border px-3.5 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                filter === f
                  ? "border-[#171A18] bg-[#171A18] text-white"
                  : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid border-l border-t border-[#E5E9E6] bg-white sm:grid-cols-2">
        {filtered.map((item) => {
          const inCart = cartIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="flex items-center justify-between gap-4 border-b border-r border-[#E5E9E6] p-5 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
            >
              <Link href={`/marketplace/${item.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <UserAvatar name={item.sellerName} size="md" tone={item.badgeTone} />
                <div className="min-w-0">
                  <span className="border border-[#E5E9E6] bg-[#F7F8F7] px-2 py-0.5 text-[12px] font-normal text-[#58605A]">
                    {item.category}
                  </span>
                  <h2 className="mt-1.5 truncate text-[16px] font-semibold text-[#171A18]">
                    {item.title}
                  </h2>
                  <p className="truncate text-[13px] font-normal text-[#747C76]">
                    by {item.sellerName}
                  </p>
                  <p className="mt-1 text-[14px] font-normal text-[#171A18] tabular-nums">
                    ${item.price}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => toggleCart(item.id)}
                aria-label={inCart ? `Remove ${item.title} from cart` : `Add ${item.title} to cart`}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none border transition-[background-color,border-color,color] duration-150 ${
                  inCart
                    ? "border-[#A5E83A] bg-[#B7F34A] text-[#171A18]"
                    : "border-[#DCE2DE] bg-white text-[#171A18] hover:bg-[#EEF1EF]"
                }`}
              >
                <ShoppingCartIcon className="h-4 w-4" />
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
