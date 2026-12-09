import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AtSign, Bell, CheckCheck, Heart, MessageCircle, Repeat2, UserPlus, type LucideIcon } from "lucide-react";
import { plainText } from "../../lib/mentions";
import { Axios } from "../../lib/api";
import { IResponse } from "../../types";
import { mediaUrl } from "../../lib/helpers/image";
import { refreshCounters } from "./layout";
import { Avatar, EmptyState, Loader, PageHeader, timeAgo } from "../../components/ui";

type NotificationKind = "like" | "comment" | "follow" | "repost" | "mention";
type Filter = "all" | "unread";

interface INotification {
  id: number;
  type: NotificationKind;
  read: number | boolean;
  createdAt: number | string;
  /** Older responses carried the ids flat; the nested objects are preferred. */
  fromUserId?: number;
  postId?: number | null;
  fromUser?: { id: number; name: string; surname: string; picture?: string | null } | null;
  post?: { id: number | string; picture?: string | null; title?: string | null } | null;
}

const KIND: Record<NotificationKind, { icon: LucideIcon; className: string; text: string }> = {
  like: { icon: Heart, className: "bg-like text-white", text: "liked your post" },
  comment: { icon: MessageCircle, className: "bg-brand-600 text-on-brand", text: "commented on your post" },
  follow: { icon: UserPlus, className: "bg-ink text-canvas", text: "started following you" },
  repost: { icon: Repeat2, className: "bg-success text-canvas", text: "reposted your post" },
  mention: { icon: AtSign, className: "bg-brand-600 text-on-brand", text: "mentioned you" },
};

export const Notifications = () => {
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState("");

  const fetchNotifications = () => {
    setLoading(true);
    setError("");
    Axios.get<IResponse<INotification[]>>("/notifications")
      .then((res) => {
        const payload = res.data.payload;
        setNotifications(Array.isArray(payload) ? payload : []);
      })
      .catch(() => setError("We couldn't load your notifications."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = (id: number) => {
    // Optimistic: the user is usually navigating away at the same moment
    setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, read: 1 } : item)));
    Axios.patch(`/notifications/read/${id}`)
      .then(refreshCounters)
      .catch(() => {
        setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, read: 0 } : item)));
      });
  };

  const handleMarkAllAsRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setActionError("");
    try {
      const res = await Axios.patch<IResponse>("/notifications/read-all");
      if (res.data?.status === "error") {
        setActionError(res.data.message || "We couldn't mark your notifications as read.");
        return;
      }
      setNotifications((prev) => prev.map((item) => ({ ...item, read: 1 })));
      // The sidebar badge follows straight away
      refreshCounters();
    } catch {
      setActionError("We couldn't mark your notifications as read. Please try again.");
    } finally {
      setMarkingAll(false);
    }
  };

  const targetPath = (notification: INotification) => {
    const postId = notification.post?.id ?? notification.postId;
    const fromId = notification.fromUser?.id ?? notification.fromUserId;
    if (notification.type !== "follow" && postId !== undefined && postId !== null) {
      return `/profile/comment/${postId}`;
    }
    if (fromId !== undefined && fromId !== null) return `/profile/${fromId}`;
    return "/profile/notifications";
  };

  const unreadCount = notifications.filter((item) => !item.read).length;
  const visible = filter === "unread" ? notifications.filter((item) => !item.read) : notifications;

  return (
    <div className="page">
      <PageHeader
        title="Notifications"
        subtitle={
          loading || error ? "Likes, comments, mentions and new followers" : unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"
        }
        actions={
          unreadCount > 0 ? (
            <button type="button" className="btn btn-secondary" onClick={handleMarkAllAsRead} disabled={markingAll}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              {markingAll ? "Marking…" : "Mark all as read"}
            </button>
          ) : undefined
        }
      />

      <div className="tabs mb-4" role="tablist" aria-label="Filter notifications">
        <button
          type="button"
          role="tab"
          aria-selected={filter === "all"}
          onClick={() => setFilter("all")}
          className={`tab ${filter === "all" ? "tab-active" : ""}`}
        >
          All
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "unread"}
          onClick={() => setFilter("unread")}
          className={`tab ${filter === "unread" ? "tab-active" : ""}`}
        >
          Unread
          {unreadCount > 0 && <span className="badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
        </button>
      </div>

      {actionError && (
        <p className="alert alert-error mb-4" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <Loader label="Loading notifications" />
      ) : error ? (
        <div className="alert alert-error items-center justify-between" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={fetchNotifications}>
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        filter === "unread" && notifications.length > 0 ? (
          <EmptyState
            icon={CheckCheck}
            title="No unread notifications"
            description="You have seen everything."
            action={
              <button type="button" className="btn btn-secondary" onClick={() => setFilter("all")}>
                Show all notifications
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="When someone likes, comments on or reposts your posts, mentions you or follows you, you'll see it here."
          />
        )
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {visible.map((notification) => {
            const kind = KIND[notification.type];
            const unread = !notification.read;
            const actor = notification.fromUser
              ? `${notification.fromUser.name} ${notification.fromUser.surname}`.trim()
              : "Someone";
            return (
              <li key={notification.id}>
                <Link
                  to={targetPath(notification)}
                  onClick={() => {
                    if (unread) handleMarkAsRead(notification.id);
                  }}
                  className={`list-row items-start ${unread ? "bg-brand-50/60" : ""}`}
                >
                  <span className="relative shrink-0">
                    <Avatar src={notification.fromUser?.picture} name={actor} />
                    {kind && (
                      <span
                        className={`absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-surface ${kind.className}`}
                      >
                        <kind.icon className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] break-words text-body">
                      <span className="font-semibold text-ink">{actor}</span> {kind?.text || "sent you a notification"}
                    </span>
                    {notification.post?.title && (
                      <span className="mt-0.5 line-clamp-1 block text-sm break-words text-muted">
                        {plainText(notification.post.title)}
                      </span>
                    )}
                    <span className="mt-0.5 block text-[13px] text-faint">{timeAgo(notification.createdAt)}</span>
                  </span>

                  {notification.post?.picture && (
                    <img
                      src={mediaUrl(notification.post.picture)}
                      alt={notification.post.title || "Post picture"}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded-lg border border-line bg-subtle object-cover"
                    />
                  )}

                  {unread && (
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600">
                      <span className="sr-only">Unread</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
