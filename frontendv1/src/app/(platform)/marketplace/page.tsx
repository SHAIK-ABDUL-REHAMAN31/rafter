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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Marketplace
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Hire verified creators or grab starter kits and digital templates.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E9E6] bg-white px-4 py-2 text-xs font-semibold text-[#171A18]">
          <ShoppingCartIcon className="h-4 w-4" />
          <span>Cart ({cartIds.length})</span>
        </span>
      </div>

      <div className="relative max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products or services..."
          aria-label="Search marketplace"
          className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {MARKETPLACE_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
              filter === f
                ? "bg-[#171A18] text-white"
                : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((item) => {
          const inCart = cartIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-[22px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)]"
            >
              <Link href={`/marketplace/${item.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <UserAvatar
                  name={item.sellerName}
                  size="md"
                  tone={item.badgeTone}
                  className="rounded-2xl"
                />
                <div className="min-w-0">
                  <span className="rounded-full bg-[#F7F8F7] px-2.5 py-0.5 text-[10px] font-semibold text-[#747C76]">
                    {item.category}
                  </span>
                  <h2 className="mt-1 truncate text-base font-semibold text-[#171A18]">
                    {item.title}
                  </h2>
                  <p className="truncate text-xs text-[#747C76]">by {item.sellerName}</p>
                  <p className="mt-1 text-sm font-semibold text-[#171A18]">${item.price}</p>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => toggleCart(item.id)}
                aria-label={inCart ? `Remove ${item.title} from cart` : `Add ${item.title} to cart`}
                className={`shrink-0 rounded-full border p-2.5 transition-colors ${
                  inCart
                    ? "border-[#B7F34A] bg-[#B7F34A] text-[#171A18]"
                    : "border-[#E5E9E6] bg-white text-[#171A18] hover:bg-[#EEF1EF]"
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
