"use client";

import { FeedPost } from "@/components/social/feed-post";
import { PostComposer } from "@/components/social/post-composer";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

export default function HomePage() {
  const { posts } = useRafterDemo();

  return (
    <div className="flex flex-col">
      <PostComposer />

      {posts.length === 0 ? (
        <div className="px-4 py-12 text-center">
          <h2 className="text-[16px] font-semibold text-[#171A18]">No posts yet</h2>
          <p className="mt-1 text-[14px] font-normal text-[#747C76]">
            Share your first update above to start the feed.
          </p>
        </div>
      ) : (
        <div aria-label="Social feed">
          {posts.map((post) => (
            <FeedPost key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
