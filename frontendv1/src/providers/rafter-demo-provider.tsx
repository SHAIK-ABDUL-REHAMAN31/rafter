"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { rafterApi, type NotificationDto, type PostDto } from "@/lib/api";
import { useRealtimeNotifications } from "@/hooks/data/use-realtime";
import { useToast } from "@/components/ui/toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  INITIAL_CONVERSATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_USER,
  type DemoConversation,
  type DemoNotification,
  type DemoPost,
  type DemoUser,
} from "@/lib/mock-data/rafter-data";

export type ApiConnectionStatus = "idle" | "connected" | "fallback";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function mapPostDtoToDemo(dto: PostDto): DemoPost {
  return {
    id: dto.id,
    communityId: dto.communityId ?? "rafter-feed",
    communityName: dto.author.headline || "RAFTER Community",
    authorName: dto.author.displayName,
    timeAgo: formatRelativeTime(dto.createdAt),
    title: "",
    body: dto.body,
    images: dto.media
      .filter((m): m is typeof m & { url: string } => Boolean(m.url))
      .map((m) => ({ src: m.url, alt: "Post attachment" })),
    poll: dto.poll
      ? {
          options: dto.poll.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
            votes: opt.voteCount,
          })),
          endsLabel: dto.poll.endsAt
            ? `Ends ${new Date(dto.poll.endsAt).toLocaleDateString()}`
            : "Open poll",
          viewerVoteOptionId: dto.poll.viewerVoteOptionId,
        }
      : undefined,
    likes: dto.totalReactions,
    comments: dto.commentCount,
    tag: dto.visibility === "PUBLIC" ? "Community" : "Connections",
  };
}

function mapNotificationDtoToDemo(dto: NotificationDto): DemoNotification {
  const actorName = dto.actor?.displayName ?? "RAFTER";
  const titles: Record<string, string> = {
    CONNECTION_REQUEST: "New Connection Request",
    CONNECTION_ACCEPTED: "Connection Accepted",
    POST_COMMENT: "New Comment",
    POST_REACTION: "New Reaction",
    JOB_APPLICATION_RECEIVED: "New Job Application",
    APPLICATION_STATUS_CHANGED: "Application Update",
    DIRECT_MESSAGE: "New Message",
  };

  const tab: DemoNotification["tab"] =
    dto.type === "DIRECT_MESSAGE"
      ? "Messages"
      : dto.type === "APPLICATION_STATUS_CHANGED"
        ? "System"
        : "Activity";

  return {
    id: dto.id,
    tab,
    title: titles[dto.type] ?? "Notification",
    subtitle: `${actorName} interacted with your activity on RAFTER.`,
    timeAgo: formatRelativeTime(dto.createdAt),
    unread: dto.readAt === null,
    href: dto.type === "DIRECT_MESSAGE" ? "/messages" : "/home",
    avatarName: actorName,
  };
}

interface RafterDemoContextValue {
  apiStatus: ApiConnectionStatus;
  userId: string | null;
  user: DemoUser;
  updateUser: (patch: Partial<DemoUser>) => void;
  savedIds: string[];
  toggleSaved: (id: string, entityType?: "POST" | "JOB" | "COURSE" | "EVENT" | "COMMUNITY" | "PROJECT") => void;
  joinedCommunityIds: string[];
  toggleJoinCommunity: (id: string) => void;
  registeredEventIds: string[];
  toggleRegisterEvent: (id: string) => void;
  appliedJobIds: string[];
  applyToJob: (id: string) => void;
  enrolledCourseIds: string[];
  enrollCourse: (id: string) => void;
  connectedIds: string[];
  toggleConnect: (id: string) => void;
  cartIds: string[];
  toggleCart: (id: string) => void;
  posts: DemoPost[];
  addPost: (
    communityId: string,
    communityName: string,
    title: string,
    body: string,
    extras?: Partial<Pick<DemoPost, "tag" | "kind" | "images" | "linkPreview" | "poll">> & {
      mediaUploads?: Array<{ s3Key: string; mediaType: string; sizeBytes: number }>;
    },
  ) => void;
  likedPostIds: string[];
  toggleLikePost: (id: string) => void;
  conversations: DemoConversation[];
  sendMessage: (conversationId: string, text: string) => void;
  notifications: DemoNotification[];
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
}

const RafterDemoContext = createContext<RafterDemoContextValue | null>(null);

export function RafterDemoProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>("idle");
  const [userId, setUserId] = useState<string | null>(null);
  const [user, setUser] = useState<DemoUser>(INITIAL_USER);
  const [savedIds, setSavedIds] = useState<string[]>([
    "frontend-developer-google",
    "complete-web-dev-bootcamp",
  ]);
  const [joinedCommunityIds, setJoinedCommunityIds] = useState<string[]>([
    "web-developers",
    "students-hub",
  ]);
  const [registeredEventIds, setRegisteredEventIds] = useState<string[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([
    "complete-web-dev-bootcamp",
  ]);
  const [connectedIds, setConnectedIds] = useState<string[]>(["conn-ananya"]);
  const [cartIds, setCartIds] = useState<string[]>([]);
  const [posts, setPosts] = useState<DemoPost[]>(INITIAL_POSTS);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<DemoConversation[]>(INITIAL_CONVERSATIONS);
  const [notifications, setNotifications] = useState<DemoNotification[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      const authUser = data.user;
      if (!authUser) return;
      setUserId(authUser.id);

      const fullName =
        (authUser.user_metadata?.full_name as string | undefined) ||
        (authUser.user_metadata?.name as string | undefined) ||
        authUser.email?.split("@")[0];
      if (fullName) {
        setUser((prev) => ({
          ...prev,
          name: fullName,
          handle: authUser.email ? `@${authUser.email.split("@")[0]}` : prev.handle,
        }));
      }

      try {
        const [meResult, feedResult, notificationsResult, bookmarksResult] =
          await Promise.allSettled([
            rafterApi.profiles.getMe(),
            rafterApi.feed.list({ limit: 20 }),
            rafterApi.notifications.list({ limit: 20 }),
            rafterApi.bookmarks.list({ limit: 50 }),
          ]);

        if (!active) return;

        let connected = false;

        if (meResult.status === "fulfilled") {
          connected = true;
          const profile = meResult.value.data;
          setUser((prev) => ({
            ...prev,
            name: profile.displayName || prev.name,
            handle: profile.username ? `@${profile.username}` : prev.handle,
            headline: profile.headline || prev.headline,
            bio: profile.bio || prev.bio,
            location: profile.location || prev.location,
            skills: profile.skills && profile.skills.length > 0 ? profile.skills : prev.skills,
          }));
        }

        if (feedResult.status === "fulfilled") {
          connected = true;
          const remotePosts = feedResult.value.data;
          if (remotePosts.length > 0) {
            setPosts(remotePosts.map(mapPostDtoToDemo));
            setLikedPostIds(
              remotePosts.filter((post) => post.viewerReaction !== null).map((post) => post.id),
            );
          }
        }

        if (notificationsResult.status === "fulfilled") {
          connected = true;
          const remoteNotifications = notificationsResult.value.data;
          if (remoteNotifications.length > 0) {
            setNotifications(remoteNotifications.map(mapNotificationDtoToDemo));
          }
        }

        if (bookmarksResult.status === "fulfilled") {
          const remoteIds = bookmarksResult.value.data.map((b) => b.entityId);
          if (remoteIds.length > 0) {
            setSavedIds((prev) => Array.from(new Set([...remoteIds, ...prev])));
          }
        }

        setApiStatus(connected ? "connected" : "fallback");
      } catch {
        if (active) setApiStatus("fallback");
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const handleRealtimeNotification = useCallback((row: Record<string, unknown>) => {
    const id = typeof row.id === "string" ? row.id : `rt-${Date.now()}`;
    const type = typeof row.type === "string" ? row.type : "ACTIVITY";
    const createdAt =
      typeof row.created_at === "string" ? row.created_at : new Date().toISOString();
    const mapped: DemoNotification = {
      id,
      tab: type === "DIRECT_MESSAGE" ? "Messages" : "Activity",
      title: type === "DIRECT_MESSAGE" ? "New Message" : "New Activity",
      subtitle: "You have a new update on RAFTER.",
      timeAgo: formatRelativeTime(createdAt),
      unread: true,
      href: type === "DIRECT_MESSAGE" ? "/messages" : "/notifications",
      avatarName: "RAFTER",
    };
    setNotifications((prev) => (prev.some((n) => n.id === id) ? prev : [mapped, ...prev]));
  }, []);

  useRealtimeNotifications(userId, handleRealtimeNotification);

  function toggleInList(setter: React.Dispatch<React.SetStateAction<string[]>>, id: string) {
    setter((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function toggleSaved(
    id: string,
    entityType: "POST" | "JOB" | "COURSE" | "EVENT" | "COMMUNITY" | "PROJECT" = "POST",
  ) {
    const currentlySaved = savedIds.includes(id);
    toggleInList(setSavedIds, id);
    if (apiStatus === "connected" && isUuid(id)) {
      const req = currentlySaved
        ? rafterApi.bookmarks.remove(entityType, id)
        : rafterApi.bookmarks.save(entityType, id);
      void req.catch(() => {
        toggleInList(setSavedIds, id);
        showToast("Could not update saved item", "error");
      });
    }
  }

  function updateUser(patch: Partial<DemoUser>) {
    setUser((prev) => ({ ...prev, ...patch }));

    const backendPatch = {
      ...(patch.name !== undefined ? { displayName: patch.name } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
      ...(patch.location !== undefined ? { location: patch.location } : {}),
    };

    if (apiStatus === "connected" && Object.keys(backendPatch).length > 0) {
      void rafterApi.profiles.updateMe(backendPatch).catch(() => {
        // Keep optimistic local update if backend write fails
      });
    }
  }

  function applyToJob(id: string) {
    setAppliedJobIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  function enrollCourse(id: string) {
    setEnrolledCourseIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  function addPost(
    communityId: string,
    communityName: string,
    title: string,
    body: string,
    extras?: Partial<Pick<DemoPost, "tag" | "kind" | "images" | "linkPreview" | "poll">> & {
      mediaUploads?: Array<{ s3Key: string; mediaType: string; sizeBytes: number }>;
    },
  ) {
    const tempId = `post-${Date.now()}`;
    const cleanBody = body.trim() || title.trim();
    const newPost: DemoPost = {
      id: tempId,
      communityId,
      communityName,
      authorName: user.name,
      authorHandle: user.handle,
      verified: false,
      timeAgo: "Just now",
      title: "",
      body: cleanBody,
      likes: 0,
      comments: 0,
      reposts: 0,
      views: 1,
      tag: extras?.tag ?? "Discussion",
      kind: extras?.kind ?? "post",
      images: extras?.images,
      linkPreview: extras?.linkPreview,
      poll: extras?.poll,
    };
    setPosts((prev) => [newPost, ...prev]);

    if (apiStatus === "connected") {
      const pollPayload =
        extras?.poll && extras.poll.options.length >= 2
          ? {
              options: extras.poll.options.map((o) => o.label),
            }
          : undefined;
      void rafterApi.posts
        .create({
          body: cleanBody,
          visibility: "PUBLIC",
          ...(extras?.mediaUploads && extras.mediaUploads.length > 0
            ? { media: extras.mediaUploads }
            : {}),
          ...(pollPayload ? { poll: pollPayload } : {}),
        })
        .then((response) => {
          const created = mapPostDtoToDemo(response.data);
          setPosts((prev) =>
            prev.map((post) =>
              post.id === tempId
                ? {
                    ...created,
                    images:
                      created.images && created.images.length > 0
                        ? created.images
                        : extras?.images,
                    linkPreview: extras?.linkPreview,
                    poll: created.poll ?? extras?.poll,
                  }
                : post,
            ),
          );
          showToast("Post published", "success");
        })
        .catch(() => {
          showToast("Saved locally — could not sync post to server", "error");
        });
    }
  }

  function toggleLikePost(id: string) {
    const currentlyLiked = likedPostIds.includes(id);
    toggleInList(setLikedPostIds, id);

    if (apiStatus === "connected" && isUuid(id)) {
      const request = currentlyLiked
        ? rafterApi.posts.removeReaction(id)
        : rafterApi.posts.react(id, "LIKE");
      void request.catch(() => {
        // Revert optimistic reaction toggle if server rejects
        toggleInList(setLikedPostIds, id);
      });
    }
  }

  function sendMessage(conversationId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              unread: 0,
              messages: [
                ...conv.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: "me",
                  text: trimmed,
                  time: "Just now",
                },
              ],
            }
          : conv,
      ),
    );

    if (apiStatus === "connected" && isUuid(conversationId)) {
      void rafterApi.messaging.sendMessage(conversationId, trimmed).catch(() => {
        // Keep optimistic message locally
      });
    }
  }

  function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (apiStatus === "connected") {
      void rafterApi.notifications.markAllRead().catch(() => {
        // Keep optimistic read state
      });
    }
  }

  function markNotificationRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    if (apiStatus === "connected" && isUuid(id)) {
      void rafterApi.notifications.markRead(id).catch(() => {
        // Keep optimistic read state
      });
    }
  }

  return (
    <RafterDemoContext.Provider
      value={{
        apiStatus,
        userId,
        user,
        updateUser,
        savedIds,
        toggleSaved,
        joinedCommunityIds,
        toggleJoinCommunity: (id) => toggleInList(setJoinedCommunityIds, id),
        registeredEventIds,
        toggleRegisterEvent: (id) => toggleInList(setRegisteredEventIds, id),
        appliedJobIds,
        applyToJob,
        enrolledCourseIds,
        enrollCourse,
        connectedIds,
        toggleConnect: (id) => toggleInList(setConnectedIds, id),
        cartIds,
        toggleCart: (id) => toggleInList(setCartIds, id),
        posts,
        addPost,
        likedPostIds,
        toggleLikePost,
        conversations,
        sendMessage,
        notifications,
        markAllNotificationsRead,
        markNotificationRead,
      }}
    >
      {children}
    </RafterDemoContext.Provider>
  );
}

export function useRafterDemo() {
  const context = useContext(RafterDemoContext);
  if (!context) {
    throw new Error("useRafterDemo must be used inside RafterDemoProvider");
  }
  return context;
}
